'use strict';
/**
 * 허접몬스터 온라인 서버
 *  - 정적 파일(public/) 제공
 *  - 회원가입 / 로그인 / 로그아웃 / 진행 데이터 저장 (REST)
 *  - 실시간 대전: 매칭(빠른 대전 / 방 코드) + 행동 중계 + 결과 검증 + 전적·랭킹 (WebSocket)
 *
 * 게임 규칙은 브라우저의 엔진이 돌리고, 서버는 "같은 시드·같은 덱·같은 행동"을 양쪽에 전달해서
 * 두 화면이 항상 똑같이 진행되게 한다. 서버는 덱이 계정 소유 카드로 짜였는지, 결과가 양쪽에서 일치하는지 검사한다.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const vm = require('vm');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = +process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const PUBLIC = path.join(__dirname, 'public');
const TRUST_PROXY = process.env.TRUST_PROXY === '1';

const RECONNECT_GRACE_MS = 60 * 1000;   // 대전 중 연결이 끊겨도 기다려 주는 시간
const OVER_REPORT_MS = 15 * 1000;       // 한쪽만 결과를 보고했을 때 상대를 기다리는 시간
const MIN_ACTS_FOR_REWARD = 6;          // 이 횟수보다 적게 두고 끝난 판은 보상 없음 (어뷰징 방지)
const DAILY_REWARD_MATCHES = 10;        // 하루에 보상을 받는 온라인 대전 수
const TOKEN_TTL = 90 * 24 * 3600 * 1000;

// ───────────────────────── 게임 엔진 불러오기 (덱 검증용) ─────────────────────────
const E = (() => {
  const ctx = { module: { exports: {} }, console };
  vm.createContext(ctx);
  for (const f of ['cards.js', 'engine.js']) vm.runInContext(fs.readFileSync(path.join(PUBLIC, f), 'utf8'), ctx, { filename: f });
  return ctx.module.exports;
})();

// ───────────────────────── 저장소 (JSON 파일) ─────────────────────────
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_FILE = path.join(DATA_DIR, 'db.json');
let db = { users: {}, tokens: {} };
try { db = Object.assign(db, JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))); } catch (e) { if (e.code !== 'ENOENT') console.error('db.json을 읽지 못했어요:', e.message); }
let persistTimer = null;
function flush() {
  clearTimeout(persistTimer); persistTimer = null;
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, DB_FILE);
}
function persist() { if (!persistTimer) persistTimer = setTimeout(() => { try { flush(); } catch (e) { console.error('저장 실패', e); } }, 500); }
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { try { flush(); } catch (e) {} process.exit(0); });

const newPvp = () => ({ rating: 1000, wins: 0, losses: 0, draws: 0, day: '', dayCount: 0 });

// ───────────────────────── 유틸 ─────────────────────────
const rid = (n = 16) => crypto.randomBytes(n).toString('hex');
const today = () => new Date().toISOString().slice(0, 10);
const scrypt = (pw, salt) => new Promise((res, rej) => crypto.scrypt(pw, salt, 32, (e, k) => e ? rej(e) : res(k)));
const ID_RE = /^[A-Za-z0-9가-힣_]{2,14}$/;

function cleanSave(s) {
  if (!s || typeof s !== 'object' || !s.own || typeof s.own !== 'object') return null;
  const num = (v, max = 1e6) => Number.isFinite(+v) ? Math.max(0, Math.min(max, Math.floor(+v))) : 0;
  const own = {};
  for (const [k, v] of Object.entries(s.own)) { const id = +k; if (!E.DB[id]) continue; const n = num(v, 99); if (n) own[id] = n; }
  const decks = (Array.isArray(s.decks) ? s.decks : []).slice(0, 8).map(d => ({
    name: String((d && d.name) || '덱').slice(0, 20),
    cards: Array.isArray(d && d.cards) ? d.cards.map(Number).filter(id => E.DB[id]).slice(0, 60) : null,
  }));
  if (!decks.length) decks.push({ name: '덱 1', cards: null });
  return {
    own, tickets: num(s.tickets), myth: num(s.myth), wins: num(s.wins), losses: num(s.losses), itemUses: num(s.itemUses, 10),
    decks, active: Math.min(num(s.active, 7), decks.length - 1),
    rewards: (Array.isArray(s.rewards) ? s.rewards : []).map(String).slice(-40),
  };
}

function validDeck(deck, own) {
  if (!Array.isArray(deck) || deck.length > 60) return '덱 형식이 올바르지 않아요';
  const cnt = {}; let main = 0, extra = 0;
  for (const raw of deck) {
    const id = +raw;
    if (!E.DB[id] || E.TROPHY.has(id)) return '사용할 수 없는 카드가 들어 있어요';
    cnt[id] = (cnt[id] || 0) + 1;
    if (E.EXTRA.has(id)) extra++; else main++;
  }
  if (main < 20 || main > 35) return `덱은 20~35장이어야 해요 (지금 ${main}장)`;
  if (extra > E.EXTRA_MAX) return `융합·메가 카드는 최대 ${E.EXTRA_MAX}장이에요`;
  for (const [id, n] of Object.entries(cnt)) {
    const have = own[id] || 0, c = E.DB[id];
    if (!have) return `가지고 있지 않은 카드예요: 「${c.name}」`;
    const lim = E.EXTRA.has(+id) ? 1 : Math.min(have, E.copyLimit(c));
    if (n > lim) return `「${c.name}」을(를) ${lim}장까지만 넣을 수 있어요`;
  }
  return null;
}

// ───────────────────────── 인증 ─────────────────────────
const attempts = new Map(); // ip → [시각...]
function limited(ip, max = 20, windowMs = 10 * 60 * 1000) {
  const now = Date.now(), list = (attempts.get(ip) || []).filter(t => now - t < windowMs);
  list.push(now); attempts.set(ip, list);
  return list.length > max;
}
setInterval(() => { const now = Date.now(); for (const [ip, l] of attempts) if (!l.some(t => now - t < 10 * 60 * 1000)) attempts.delete(ip); }, 60 * 1000).unref();

const userByToken = token => {
  const t = token && db.tokens[token];
  if (!t) return null;
  if (t.exp < Date.now()) { delete db.tokens[token]; persist(); return null; }
  return db.users[t.u] ? t.u : null;
};
function issueToken(key) {
  const token = rid(24);
  db.tokens[token] = { u: key, exp: Date.now() + TOKEN_TTL };
  // 오래된 토큰 정리 (계정당 최대 8개)
  const mine = Object.entries(db.tokens).filter(([, v]) => v.u === key).sort((a, b) => a[1].exp - b[1].exp);
  while (mine.length > 8) delete db.tokens[mine.shift()[0]];
  persist();
  return token;
}
const profile = u => ({ name: u.display, save: u.save, pvp: pub(u.pvp), pending: u.pending });
const pub = p => ({ rating: p.rating, wins: p.wins, losses: p.losses, draws: p.draws });

// ───────────────────────── HTTP ─────────────────────────
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2' };

function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(body);
}
const readBody = (req, limit = 256 * 1024) => new Promise((resolve, reject) => {
  let size = 0; const chunks = [];
  req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
  req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch (e) { reject(new Error('bad json')); } });
  req.on('error', reject);
});
const ipOf = req => (TRUST_PROXY && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || '?';
const bearer = req => { const m = /^Bearer (\S+)$/.exec(req.headers.authorization || ''); return m ? m[1] : null; };

async function api(req, res, pathname) {
  const method = req.method;
  try {
    if (method === 'POST' && (pathname === '/api/register' || pathname === '/api/login')) {
      if (limited(ipOf(req))) return json(res, 429, { error: '시도가 너무 많아요. 잠시 뒤에 다시 해 주세요' });
      const b = await readBody(req);
      const id = String(b.id || '').trim(), pw = String(b.pw || '');
      if (pathname === '/api/register') {
        if (!ID_RE.test(id)) return json(res, 400, { error: '아이디는 2~14자, 한글·영문·숫자·_ 만 쓸 수 있어요' });
        if (pw.length < 6 || pw.length > 64) return json(res, 400, { error: '비밀번호는 6자 이상이어야 해요' });
        const key = id.toLowerCase();
        if (db.users[key]) return json(res, 409, { error: '이미 있는 아이디예요' });
        const salt = rid(16);
        const u = db.users[key] = { display: id, salt, hash: (await scrypt(pw, salt)).toString('hex'), created: Date.now(), save: cleanSave(b.save), pvp: newPvp(), pending: [] };
        persist();
        return json(res, 200, Object.assign({ token: issueToken(key) }, profile(u)));
      }
      const key = id.toLowerCase(), u = db.users[key];
      // 계정이 없어도 같은 시간이 걸리게 해서 아이디 존재 여부를 숨김
      const salt = u ? u.salt : 'x'.repeat(32), h = await scrypt(pw, salt);
      if (!u || !crypto.timingSafeEqual(h, Buffer.from(u.hash, 'hex'))) return json(res, 401, { error: '아이디나 비밀번호가 맞지 않아요' });
      return json(res, 200, Object.assign({ token: issueToken(key) }, profile(u)));
    }

    if (pathname === '/api/ranking' && method === 'GET') {
      const rows = Object.values(db.users).filter(u => u.pvp.wins + u.pvp.losses + u.pvp.draws > 0)
        .sort((a, b) => b.pvp.rating - a.pvp.rating).slice(0, 30).map(u => ({ name: u.display, rating: u.pvp.rating, wins: u.pvp.wins, losses: u.pvp.losses }));
      return json(res, 200, { rows });
    }

    // 여기부터는 로그인 필요
    const token = bearer(req), key = userByToken(token);
    if (!key) return json(res, 401, { error: '로그인이 필요해요' });
    const u = db.users[key];

    if (pathname === '/api/me' && method === 'GET') return json(res, 200, profile(u));
    if (pathname === '/api/logout' && method === 'POST') { delete db.tokens[token]; persist(); return json(res, 200, { ok: true }); }
    if (pathname === '/api/save' && method === 'PUT') {
      const b = await readBody(req);
      const s = cleanSave(b.save);
      if (!s) return json(res, 400, { error: '저장 데이터가 올바르지 않아요' });
      u.save = s;
      u.pending = u.pending.filter(r => !s.rewards.includes(r.id)); // 클라이언트가 이미 받아 간 보상은 정리
      persist();
      return json(res, 200, { ok: true });
    }
    return json(res, 404, { error: 'not found' });
  } catch (e) {
    return json(res, e.message === 'too large' ? 413 : 400, { error: '요청을 처리하지 못했어요' });
  }
}

function serveStatic(req, res, pathname) {
  let p;
  try { p = decodeURIComponent(pathname); } catch (e) { res.writeHead(400); return res.end(); }
  if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(PUBLIC, p));
  if (file !== PUBLIC && !file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('찾을 수 없어요'); }
    const ext = path.extname(file).toLowerCase();
    const etag = `"${st.size}-${Math.floor(st.mtimeMs)}"`;
    const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream', ETag: etag, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': ext === '.html' || ext === '.js' ? 'no-cache' : 'public, max-age=86400' };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, headers); return res.end(); }
    headers['Content-Length'] = st.size;
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://x').pathname;
  if (pathname.startsWith('/api/')) return api(req, res, pathname);
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  serveStatic(req, res, pathname);
});

// ───────────────────────── 실시간 대전 ─────────────────────────
const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
const conns = new Map();      // 계정 → ws
const userMatch = new Map();  // 계정 → 진행 중인 대전
const matches = new Map();    // 대전 id → 대전
let queue = [];               // [{ key, deck }]
const rooms = new Map();      // 코드 → { key, deck, at }

server.on('upgrade', (req, socket, head) => {
  const url = new URL(req.url, 'http://x');
  const key = url.pathname === '/ws' ? userByToken(url.searchParams.get('token')) : null;
  if (!key) { socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n'); return socket.destroy(); }
  wss.handleUpgrade(req, socket, head, ws => { ws.user = key; wss.emit('connection', ws, req); });
});

const send = (ws, obj) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); };
const sendUser = (key, obj) => send(conns.get(key), obj);

wss.on('connection', ws => {
  const key = ws.user;
  const old = conns.get(key);
  if (old && old !== ws) { send(old, { t: 'kicked' }); old.close(4000, 'other login'); }
  conns.set(key, ws);
  ws.alive = true; ws.burst = []; 
  ws.on('pong', () => { ws.alive = true; });
  const u = db.users[key];
  send(ws, { t: 'hello', name: u.display, pvp: pub(u.pvp), inMatch: userMatch.has(key) ? userMatch.get(key).id : null });

  ws.on('message', raw => {
    const now = Date.now(); ws.burst = ws.burst.filter(t => now - t < 10000); ws.burst.push(now);
    if (ws.burst.length > 400) return ws.close(4008, 'too fast');
    let msg; try { msg = JSON.parse(raw); } catch (e) { return; }
    if (msg && typeof msg === 'object') handle(ws, key, msg);
  });
  ws.on('close', () => {
    if (conns.get(key) !== ws) return; // 다른 곳에서 다시 로그인해서 밀려난 연결
    conns.delete(key);
    leaveWaiting(key);
    const m = userMatch.get(key);
    if (m && !m.result) {
      const s = m.seats.indexOf(key);
      m.dc[s] = Date.now();
      sendUser(m.seats[1 - s], { t: 'opp', online: false });
      m.timers['dc' + s] = setTimeout(() => finalize(m, 1 - s, `${u.display}님의 연결이 끊어졌어요`), RECONNECT_GRACE_MS);
    }
  });
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 25 * 1000).unref();

function leaveWaiting(key) {
  queue = queue.filter(q => q.key !== key);
  for (const [code, r] of rooms) if (r.key === key) rooms.delete(code);
}
setInterval(() => { const now = Date.now(); for (const [code, r] of rooms) if (now - r.at > 10 * 60 * 1000) { rooms.delete(code); sendUser(r.key, { t: 'room_closed' }); } }, 30 * 1000).unref();

function checkDeck(ws, key, deck) {
  const u = db.users[key];
  if (userMatch.has(key) && !userMatch.get(key).result) { send(ws, { t: 'err', msg: '이미 진행 중인 대전이 있어요' }); return false; }
  if (!u.save) { send(ws, { t: 'err', msg: '저장 데이터를 먼저 동기화하는 중이에요. 잠시 뒤에 다시 해 주세요' }); return false; }
  const bad = validDeck(deck, u.save.own);
  if (bad) { send(ws, { t: 'err', msg: bad }); return false; }
  return true;
}

function handle(ws, key, msg) {
  const u = db.users[key];
  switch (msg.t) {
    case 'queue': {
      if (!checkDeck(ws, key, msg.deck)) return;
      leaveWaiting(key);
      const foe = queue.find(q => q.key !== key && conns.has(q.key));
      if (foe) { queue = queue.filter(q => q !== foe); return createMatch({ key, deck: msg.deck.map(Number) }, foe); }
      queue.push({ key, deck: msg.deck.map(Number) });
      return send(ws, { t: 'queued' });
    }
    case 'room': {
      if (!checkDeck(ws, key, msg.deck)) return;
      leaveWaiting(key);
      const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
      let code; do { code = Array.from({ length: 4 }, () => A[crypto.randomInt(A.length)]).join(''); } while (rooms.has(code));
      rooms.set(code, { key, deck: msg.deck.map(Number), at: Date.now() });
      return send(ws, { t: 'room', code });
    }
    case 'join': {
      const code = String(msg.code || '').trim().toUpperCase();
      const r = rooms.get(code);
      if (!r || !conns.has(r.key)) return send(ws, { t: 'err', msg: '그런 방이 없어요. 코드를 다시 확인해 줘' });
      if (r.key === key) return send(ws, { t: 'err', msg: '내가 만든 방에는 들어갈 수 없어요' });
      if (!checkDeck(ws, key, msg.deck)) return;
      rooms.delete(code);
      return createMatch({ key, deck: msg.deck.map(Number) }, r);
    }
    case 'cancel': leaveWaiting(key); return send(ws, { t: 'canceled' });

    case 'rejoin': {
      const m = matches.get(String(msg.mid));
      const s = m ? m.seats.indexOf(key) : -1;
      if (s < 0) return send(ws, { t: 'gone' });
      clearTimeout(m.timers['dc' + s]); m.dc[s] = null;
      sendUser(m.seats[1 - s], { t: 'opp', online: true });
      if (m.result) return send(ws, m.results[s]);
      const got = Math.max(0, Math.min(m.log[s].length, +msg.got || 0));
      for (let i = got; i < m.log[s].length; i++) send(ws, { t: 'm', i, d: m.log[s][i] });
      return send(ws, { t: 'rejoined', rx: m.rx[s] });
    }
    case 'm': { // 행동/선택 중계
      const m = userMatch.get(key);
      if (!m || m.result) return;
      const s = m.seats.indexOf(key);
      if (msg.i !== m.rx[s]) return; // 이미 받은 것(재전송)이거나 순서가 어긋난 것
      if (!msg.d || typeof msg.d !== 'object' || JSON.stringify(msg.d).length > 2000) return;
      m.rx[s]++;
      if (msg.d.k === 'act') m.acts++;
      m.log[1 - s].push(msg.d);
      sendUser(m.seats[1 - s], { t: 'm', i: m.log[1 - s].length - 1, d: msg.d });
      return;
    }
    case 'over': { // 게임이 끝났다는 보고
      const m = userMatch.get(key);
      if (!m || m.result) return;
      const s = m.seats.indexOf(key);
      if (msg.desync) return finalize(m, null, '두 화면의 진행이 어긋나서 이 대전은 무효 처리됐어요');
      if (![0, 1, -1].includes(msg.win)) return;
      m.reports[s] = msg.win;
      const [r0, r1] = m.reports;
      if (r0 !== null && r1 !== null) return r0 === r1 ? finalize(m, r0, msg.why) : finalize(m, null, '두 쪽의 결과가 달라서 무효 처리됐어요');
      if (!m.timers.over) m.timers.over = setTimeout(() => {
        if (m.result) return;
        const other = m.reports[0] === null ? 0 : 1;
        if (conns.has(m.seats[other])) finalize(m, null, '상대의 결과 확인이 없어서 무효 처리됐어요');
        else finalize(m, m.reports[1 - other], '상대의 연결이 끊겨 결과가 확정됐어요');
      }, OVER_REPORT_MS);
      return;
    }
    case 'resign': {
      const m = userMatch.get(key);
      if (!m || m.result) return;
      const s = m.seats.indexOf(key);
      return finalize(m, 1 - s, `${u.display}님이 항복했어요`);
    }
  }
}

function createMatch(a, b) {
  const seats = Math.random() < 0.5 ? [a, b] : [b, a];
  const m = {
    id: rid(8), seats: seats.map(x => x.key), decks: seats.map(x => x.deck), seed: crypto.randomInt(1, 2 ** 31 - 1),
    rx: [0, 0], log: [[], []], reports: [null, null], dc: [null, null], timers: {}, acts: 0, result: null, results: [null, null], at: Date.now(),
  };
  matches.set(m.id, m);
  m.seats.forEach(k => userMatch.set(k, m));
  m.seats.forEach((k, s) => {
    const foe = db.users[m.seats[1 - s]];
    sendUser(k, { t: 'match', mid: m.id, seat: s, seed: m.seed, decks: m.decks, opp: foe.display, oppRating: foe.pvp.rating });
  });
}

const expected = (a, b) => 1 / (1 + Math.pow(10, (b - a) / 400));

function finalize(m, win, why) {
  if (m.result) return;
  why = String(why || '').slice(0, 100);
  m.result = { win, why };
  Object.values(m.timers).forEach(clearTimeout);
  const us = m.seats.map(k => db.users[k]);
  const valid = win === 0 || win === 1 || win === -1;
  const delta = [0, 0];
  if (valid) {
    const score0 = win === 0 ? 1 : win === 1 ? 0 : 0.5;
    delta[0] = Math.round(32 * (score0 - expected(us[0].pvp.rating, us[1].pvp.rating)));
    delta[1] = -delta[0];
  }
  m.seats.forEach((k, s) => {
    const u = us[s];
    let reward = null, capped = false;
    if (valid) {
      const p = u.pvp, won = win === s;
      p.rating = Math.max(0, p.rating + delta[s]);
      if (win === -1) p.draws++; else if (won) p.wins++; else p.losses++;
      if (m.acts >= MIN_ACTS_FOR_REWARD) {
        if (p.day !== today()) { p.day = today(); p.dayCount = 0; }
        if (p.dayCount < DAILY_REWARD_MATCHES) {
          p.dayCount++;
          reward = { id: `${m.id}:${s}`, tickets: won ? 3 : 1, myth: won && Math.random() < 1 / 7 ? 1 : 0 };
          u.pending.push(reward);
        } else capped = true;
      }
    }
    m.results[s] = { t: 'result', valid, win, why, seat: s, rating: u.pvp.rating, delta: delta[s], pvp: pub(u.pvp), reward, capped };
    sendUser(k, m.results[s]);
    if (userMatch.get(k) === m) userMatch.delete(k);
  });
  persist();
  setTimeout(() => matches.delete(m.id), 10 * 60 * 1000).unref();
}

// ───────────────────────── 시작 ─────────────────────────
server.listen(PORT, () => {
  console.log(`\n허접몬스터 온라인 서버가 켜졌어요  (포트 ${PORT})`);
  console.log(`  이 컴퓨터에서:  http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces())) for (const n of list || []) if (n.family === 'IPv4' && !n.internal) console.log(`  같은 와이파이 친구:  http://${n.address}:${PORT}`);
  console.log(`  데이터 위치:  ${DB_FILE}\n`);
});
module.exports = { server, validDeck, cleanSave };
