// 서버 통합 테스트: 가입/로그인 · 덱 검사 · 매칭 · 행동 중계 · 재접속 · 결과/레이팅/보상
const { spawn } = require('child_process');
const assert = require('assert');
const path = require('path'), fs = require('fs'), os = require('os'), vm = require('vm');
const WebSocket = require('ws');

const PORT = 3200 + Math.floor(Math.random() * 500);
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'hj-'));
const base = `http://127.0.0.1:${PORT}`;

const ctx = { module: { exports: {} }, console }; vm.createContext(ctx);
for (const f of ['cards.js', 'engine.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../public', f), 'utf8'), ctx);
const E = ctx.module.exports;

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function http(method, p, body, token) {
  const r = await fetch(base + p, { method, headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
}
class Client {
  constructor(token) { this.token = token; this.msgs = []; this.waiters = []; }
  connect() {
    return new Promise((res, rej) => {
      this.ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws?token=${this.token}`);
      this.ws.on('message', raw => { const m = JSON.parse(raw); const w = this.waiters.findIndex(x => x.t === m.t); if (w >= 0) this.waiters.splice(w, 1)[0].res(m); else this.msgs.push(m); });
      this.ws.on('open', () => res(this)); this.ws.on('error', rej);
    });
  }
  send(o) { this.ws.send(JSON.stringify(o)); }
  wait(t, ms = 4000) {
    const i = this.msgs.findIndex(m => m.t === t);
    if (i >= 0) return Promise.resolve(this.msgs.splice(i, 1)[0]);
    return new Promise((res, rej) => { const w = { t, res }; this.waiters.push(w); setTimeout(() => rej(new Error('timeout waiting ' + t)), ms); });
  }
  close() { this.ws.close(); }
}

(async () => {
  const srv = spawn('node', ['server.js'], { cwd: path.join(__dirname, '..'), env: Object.assign({}, process.env, { PORT, DATA_DIR: DATA }), stdio: 'pipe' });
  let log = ''; srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d);
  try {
    for (let i = 0; i < 50 && !log.includes('켜졌어요'); i++) await sleep(100);
    assert(log.includes('켜졌어요'), '서버가 안 켜짐: ' + log);

    // 가입 / 로그인 / 검증
    E.seedRng(5); const own = JSON.parse(JSON.stringify(E.randomStarter())); E.seedRng(null);
    const deck = JSON.parse(JSON.stringify(E.autoDeck(own)));
    const save = { own, tickets: 3, myth: 0, wins: 0, losses: 0, itemUses: 0, decks: [{ name: '덱 1', cards: null }], active: 0, rewards: [] };
    assert.strictEqual((await http('POST', '/api/register', { id: 'a', pw: '123456' })).status, 400, '짧은 아이디 거부');
    assert.strictEqual((await http('POST', '/api/register', { id: 'alice', pw: '123' })).status, 400, '짧은 비밀번호 거부');
    const ra = await http('POST', '/api/register', { id: 'Alice', pw: 'secret1', save });
    assert.strictEqual(ra.status, 200); assert.deepStrictEqual(ra.body.save.own, own, '가입 시 기기 데이터가 계정에 저장됨');
    assert.strictEqual((await http('POST', '/api/register', { id: 'alice', pw: 'secret1' })).status, 409, '아이디 중복(대소문자 무시)');
    const rb = await http('POST', '/api/register', { id: '밥이', pw: 'secret2', save });
    assert.strictEqual((await http('POST', '/api/login', { id: 'alice', pw: 'wrong!!' })).status, 401, '틀린 비번 거부');
    const la = await http('POST', '/api/login', { id: 'ALICE', pw: 'secret1' });
    assert.strictEqual(la.status, 200); assert.strictEqual(la.body.name, 'Alice');
    assert.strictEqual((await http('GET', '/api/me')).status, 401, '토큰 없으면 거부');
    const me = await http('GET', '/api/me', null, la.body.token); assert.strictEqual(me.body.save.tickets, 3);
    // 저장 동기화
    const s2 = JSON.parse(JSON.stringify(save)); s2.tickets = 77; s2.own[9999] = 5;
    assert.strictEqual((await http('PUT', '/api/save', { save: s2 }, la.body.token)).status, 200);
    const me2 = await http('GET', '/api/me', null, la.body.token);
    assert.strictEqual(me2.body.save.tickets, 77); assert(!me2.body.save.own[9999], '없는 카드 번호는 걸러짐');
    assert.strictEqual((await http('PUT', '/api/save', { save: { nope: 1 } }, la.body.token)).status, 400);
    await http('PUT', '/api/save', { save }, la.body.token);
    // 정적 파일 + 경로 탈출
    assert.strictEqual((await fetch(base + '/')).status, 200);
    assert.strictEqual((await fetch(base + '/ui.js')).status, 200);
    assert([403, 404].includes((await fetch(base + '/%2e%2e/server.js')).status), '경로 탈출 차단');
    assert([403, 404].includes((await fetch(base + '/..%2fdata%2fdb.json')).status), '경로 탈출 차단');

    // 매칭
    let A = await new Client(la.body.token).connect(), B = await new Client(rb.body.token).connect();
    await A.wait('hello'); await B.wait('hello');
    A.send({ t: 'queue', deck: [1, 1, 1] }); const bad = await A.wait('err'); assert(bad.msg.includes('20~35'), '짧은 덱 거부: ' + bad.msg);
    A.send({ t: 'queue', deck: [...deck, 57, 57, 57, 57] }); const bad2 = await A.wait('err'); assert(bad2.msg, '가지지 않은 카드/초과 거부');
    A.send({ t: 'queue', deck }); await A.wait('queued');
    B.send({ t: 'queue', deck });
    const mA = await A.wait('match'), mB = await B.wait('match');
    assert.strictEqual(mA.mid, mB.mid); assert.strictEqual(mA.seed, mB.seed); assert.notStrictEqual(mA.seat, mB.seat);
    assert.deepStrictEqual(mA.decks, mB.decks); assert.strictEqual(mA.opp, '밥이'); assert.strictEqual(mB.opp, 'Alice');

    // 행동 중계 (순서 보장 + 중복 무시)
    const first = mA.seat === 0 ? A : B, second = first === A ? B : A;
    for (let i = 0; i < 8; i++) first.send({ t: 'm', i, d: { k: 'act', a: { t: 'en' }, h: i } });
    first.send({ t: 'm', i: 3, d: { k: 'act', a: { t: 'dup' }, h: 99 } }); // 중복은 무시
    const got = []; for (let i = 0; i < 8; i++) got.push(await second.wait('m'));
    assert.deepStrictEqual(got.map(m => m.i), [0, 1, 2, 3, 4, 5, 6, 7]); assert.deepStrictEqual(got.map(m => m.d.h), [0, 1, 2, 3, 4, 5, 6, 7]);
    await sleep(100); assert(!second.msgs.some(m => m.t === 'm'), '중복 메시지가 전달됨');

    // 재접속: 끊긴 사이 온 메시지를 다시 받는다
    second.close(); await sleep(150);
    first.send({ t: 'm', i: 8, d: { k: 'ans', v: 2 } }); first.send({ t: 'm', i: 9, d: { k: 'act', a: { t: 'en' }, h: 5 } });
    const opp = await first.wait('opp'); assert.strictEqual(opp.online, false);
    const s2c = await new Client(second.token).connect();
    const hello = await s2c.wait('hello'); assert(hello.inMatch, '진행 중인 대전이 있다고 알려줌');
    s2c.send({ t: 'rejoin', mid: mA.mid, got: 8 });
    const r1 = await s2c.wait('m'), r2 = await s2c.wait('m'); assert.deepStrictEqual([r1.i, r2.i], [8, 9]); assert.strictEqual(r1.d.v, 2);
    const rj = await s2c.wait('rejoined'); assert.strictEqual(rj.rx, 0);
    assert.strictEqual((await first.wait('opp')).online, true);
    if (second === A) A = s2c; else B = s2c; // 이후에는 새 연결을 사용

    // 결과: 양쪽 보고가 일치 → 레이팅/전적/보상
    const winner = first, loser = s2c; const winSeat = first === A ? mA.seat : mB.seat;
    first.send({ t: 'over', win: winSeat, why: 'test' }); loser.send({ t: 'over', win: winSeat, why: 'test' });
    const resW = await winner.wait('result'), resL = await loser.wait('result');
    assert(resW.valid && resL.valid); assert.strictEqual(resW.win, winSeat);
    assert.strictEqual(resW.delta, 16); assert.strictEqual(resL.delta, -16); assert.strictEqual(resW.rating, 1016);
    assert.strictEqual(resW.reward.tickets, 3); assert.strictEqual(resL.reward.tickets, 1);
    const rk = await http('GET', '/api/ranking'); assert.strictEqual(rk.body.rows[0].rating, 1016);
    // 받은 보상은 pending에 남아 있다가 저장 동기화되면 정리됨
    const pend = await http('GET', '/api/me', null, la.body.token); assert.strictEqual(pend.body.pending.length, 1);
    const sv = JSON.parse(JSON.stringify(save)); sv.rewards = [pend.body.pending[0].id];
    await http('PUT', '/api/save', { save: sv }, la.body.token);
    assert.strictEqual((await http('GET', '/api/me', null, la.body.token)).body.pending.length, 0);

    // 결과 불일치 → 무효 (레이팅 변화 없음)
    A.send({ t: 'queue', deck }); B.send({ t: 'queue', deck: deck });
    const [n1, n2] = [await A.wait('match'), await B.wait('match')];
    for (let i = 0; i < 7; i++) A.send({ t: 'm', i, d: { k: 'act', a: { t: 'en' }, h: 0 } });
    A.send({ t: 'over', win: 0 }); B.send({ t: 'over', win: 1 });
    const v1 = await A.wait('result'); await B.wait('result'); assert.strictEqual(v1.valid, false);
    assert.strictEqual((await http('GET', '/api/ranking')).body.rows[0].rating, 1016);

    // 항복 / 방 코드 / 연결 끊김 몰수
    A.send({ t: 'room', deck }); const room = await A.wait('room'); assert.strictEqual(room.code.length, 4);
    B.send({ t: 'join', code: 'ZZZZ', deck }); assert((await B.wait('err')).msg);
    B.send({ t: 'join', code: room.code.toLowerCase(), deck });
    const [q1] = [await A.wait('match'), await B.wait('match')];
    for (let i = 0; i < 7; i++) A.send({ t: 'm', i, d: { k: 'act', a: { t: 'en' }, h: 0 } });
    B.send({ t: 'resign' });
    const rr = await A.wait('result'); await B.wait('result');
    assert.strictEqual(rr.valid, true); assert.strictEqual(rr.win, q1.seat === 0 ? (A === A && q1.seat) : q1.seat); // A가 이김
    assert(rr.why.includes('항복'));
    assert.strictEqual((await http('GET', '/api/me', null, la.body.token)).body.pvp.wins >= 1, true);

    // 로그아웃하면 토큰 무효
    await http('POST', '/api/logout', null, rb.body.token);
    assert.strictEqual((await http('GET', '/api/me', null, rb.body.token)).status, 401);
    console.log('OK: 서버 통합 테스트 전부 통과');
    [A, B, s2c].forEach(c => { try { c.close(); } catch (e) {} });
  } catch (e) { console.error('FAIL:', e.message); console.error(log); process.exitCode = 1; }
  srv.kill('SIGINT'); await sleep(300); fs.rmSync(DATA, { recursive: true, force: true });
  process.exit(process.exitCode || 0);
})();
