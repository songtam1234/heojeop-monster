// 허접몬스터 온라인: 계정(로그인/회원가입) · 진행 데이터 서버 저장 · 실시간 대전
// ui.js보다 먼저 불러오고, ui.js의 함수(el, modal, btn, menu, save ...)는 실제로 호출될 때 쓴다.
const Online = (() => {
  const TOKEN_KEY = 'heojeop-token', NAME_KEY = 'heojeop-name';
  const offline = location.protocol === 'file:'; // 파일로 직접 열면 서버가 없으므로 온라인 기능 없음
  let token = null, user = null;            // user = { name, pvp }
  let ws = null, wantWs = false, wsTries = 0, wsTimer = null;
  let match = null;                          // 진행 중인 온라인 대전
  let inbox = [], waiter = null;             // 상대가 보낸 메시지 대기열
  let waitUi = null;                         // "상대를 찾는 중" 창
  let dirty = false, inflight = null, saveTimer = null;

  // ───────────── 서버 통신 ─────────────
  async function api(method, path, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    let r;
    try { r = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }); }
    catch (e) { throw Object.assign(new Error('서버에 연결할 수 없어요. 서버가 켜져 있는지 확인해 줘'), { network: true }); }
    let data = {}; try { data = await r.json(); } catch (e) {}
    if (!r.ok) throw Object.assign(new Error(data.error || '서버 오류가 났어요'), { status: r.status });
    return data;
  }

  // ───────────── 진행 데이터 저장 ─────────────
  function queueSave() {
    if (!token) return;
    dirty = true; clearTimeout(saveTimer); saveTimer = setTimeout(flushSave, 1500);
  }
  function flushSave() {
    clearTimeout(saveTimer); saveTimer = null;
    if (!token || !dirty) return Promise.resolve();
    if (inflight) return inflight.then(flushSave);
    dirty = false;
    inflight = api('PUT', '/api/save', { save }).catch(e => {
      dirty = true;
      if (e.status === 401) sessionLost(); else saveTimer = setTimeout(flushSave, 8000);
    }).finally(() => { inflight = null; });
    return inflight;
  }
  addEventListener('pagehide', () => {
    if (token && dirty) try { fetch('/api/save', { method: 'PUT', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ save }) }); } catch (e) {}
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushSave(); });

  // 대전 보상 반영 (같은 보상을 두 번 받지 않도록 id를 저장 데이터에 기록)
  function applyRewards(list) {
    let t = 0, m = 0;
    for (const r of list || []) {
      if (save.rewards.includes(r.id)) continue;
      save.tickets += r.tickets || 0; save.myth += r.myth || 0; t += r.tickets || 0; m += r.myth || 0;
      save.rewards.push(r.id);
    }
    if (t || m) { save.rewards = save.rewards.slice(-40); store(); }
    return { t, m };
  }
  const rewardText = ({ t, m }) => [t ? `뽑기권 +${t}` : '', m ? `★ 신화 뽑기권 +${m} ★` : ''].filter(Boolean).join(' · ');

  // ───────────── 로그인 흐름 ─────────────
  async function adopt(me) {
    user = { name: me.name, pvp: me.pvp };
    try { localStorage.setItem(NAME_KEY, me.name); } catch (e) {}
    if (me.save) { save = me.save; fixSave(); try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
    else { dirty = true; } // 새 계정: 이 기기의 진행 상황을 서버에 올린다
    const got = applyRewards(me.pending);
    flushSave();
    connectWs();
    return got;
  }
  async function enter() {
    if (offline) return menu();
    try { token = localStorage.getItem(TOKEN_KEY); } catch (e) { token = null; }
    if (token) {
      try {
        const me = await api('GET', '/api/me');
        const got = await adopt(me);
        menu(); if (got.t || got.m) setTimeout(() => toast('온라인 대전 보상! ' + rewardText(got)), 600);
        return;
      } catch (e) {
        if (e.status === 401) { token = null; try { localStorage.removeItem(TOKEN_KEY); } catch (e2) {} }
        else if (e.network) { // 서버에 못 닿으면 이 기기에 저장된 걸로 계속 (나중에 다시 동기화)
          user = { name: (localStorage.getItem(NAME_KEY) || '듀얼리스트'), pvp: { rating: 1000, wins: 0, losses: 0, draws: 0 } };
          dirty = true; menu(); setTimeout(() => toast('서버에 연결할 수 없어서 오프라인으로 시작했어'), 600); return;
        }
      }
    }
    menu(); authBox();
  }
  function sessionLost() {
    token = null; try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
    wantWs = false; if (ws) ws.close();
    alertBox('로그인이 풀렸어. 다시 로그인해 줘').then(() => authBox());
  }
  async function logout() {
    await flushSave();
    try { await api('POST', '/api/logout'); } catch (e) {}
    wantWs = false; if (ws) ws.close();
    try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(NAME_KEY); localStorage.removeItem(KEY); } catch (e) {}
    location.reload(); // 이 기기에 남은 데이터를 지우고 처음 상태로
  }

  // ───────────── 화면: 로그인 / 회원가입 ─────────────
  const field = (type, ph, extra = {}) => el('input', Object.assign({ class: 'field', type, placeholder: ph, autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off', maxlength: 20 }, extra));
  function authBox(startTab = 'login') {
    return modal((b, done) => {
      b.classList.add('wide');
      let tab = startTab, working = false;
      const id = field('text', '아이디', { autocomplete: 'username' }), pw = field('password', '비밀번호', { autocomplete: 'current-password', maxlength: 64 }), pw2 = field('password', '비밀번호 확인', { autocomplete: 'new-password', maxlength: 64 });
      const msg = el('p', { class: 'sub', style: 'color:#ff9bb0;min-height:16px' });
      const hint = el('p', { class: 'sub' });
      const tabLogin = btn('로그인', () => { tab = 'login'; paint(); }), tabReg = btn('회원가입', () => { tab = 'register'; paint(); });
      const go = btn('', () => submit(), 'main');
      const paint = () => {
        tabLogin.classList.toggle('main', tab === 'login'); tabReg.classList.toggle('main', tab === 'register');
        pw2.hidden = tab === 'login';
        go.textContent = tab === 'login' ? '로그인' : '가입하고 시작';
        hint.textContent = tab === 'login' ? '로그인하면 이 계정에 저장된 진행 상황으로 바뀌어.' : '아이디 2~14자(한글·영문·숫자·_), 비밀번호 6자 이상. 지금 이 기기의 진행 상황이 새 계정으로 옮겨져.';
        msg.textContent = '';
      };
      const submit = async () => {
        if (working) return;
        msg.textContent = '';
        if (tab === 'register' && pw.value !== pw2.value) { msg.textContent = '비밀번호 확인이 달라요'; return; }
        working = true; go.disabled = true; go.textContent = '확인 중…';
        try {
          token = null;
          const me = await api('POST', tab === 'login' ? '/api/login' : '/api/register', Object.assign({ id: id.value.trim(), pw: pw.value }, tab === 'register' ? { save } : {}));
          token = me.token; try { localStorage.setItem(TOKEN_KEY, token); } catch (e) {}
          const got = await adopt(me);
          done(); menu();
          if (got.t || got.m) setTimeout(() => toast('온라인 대전 보상! ' + rewardText(got)), 600);
          else setTimeout(() => toast(`${user.name}님 환영해! 진행 상황은 자동으로 저장돼`), 400);
        } catch (e) { token = null; msg.textContent = e.message; working = false; go.disabled = false; paint(); msg.textContent = e.message; }
      };
      for (const f of [id, pw, pw2]) f.onkeydown = e => { if (e.key === 'Enter') submit(); };
      b.append(el('h3', {}, '허접몬스터 계정'), el('div', { class: 'bar' }, tabLogin, tabReg), el('div', { class: 'bar' }, id, pw), el('div', { class: 'bar' }, pw2), msg, hint,
        el('div', { class: 'bar' }, go, btn('게스트로 플레이 (이 기기에만 저장)', () => done())));
      paint();
    });
  }
  const needLogin = () => modal((b, done) => b.append(el('h3', {}, '온라인 대전은 로그인이 필요해요'), el('p', { class: 'sub' }, '계정을 만들면 진행 상황이 서버에 저장되고, 다른 기기에서도 이어서 할 수 있어.'),
    el('div', { class: 'bar' }, btn('닫기', () => done()), btn('로그인 / 회원가입', () => { done(); authBox(); }, 'main'))));

  function accountRow(done) {
    if (offline) return el('p', { class: 'sub' }, '파일로 직접 열어서 온라인 기능은 꺼져 있어. 서버 주소로 접속해 줘');
    if (!token) return btn('로그인 / 회원가입', () => { done(); authBox(); }, 'green');
    return el('div', { class: 'bar wrap' }, el('span', { class: 'sub' }, `계정: ${user ? user.name : ''}`),
      btn('로그아웃', async () => { if (await confirmBox('로그아웃할까? 이 기기에 남은 진행 데이터는 지워져 (서버에는 저장돼 있어).', '로그아웃', '취소')) logout(); }, 'red'));
  }
  const name = () => (user ? user.name : null);
  const profileLine = () => `전적 ${save.wins}승 ${save.losses}패` + (user && token ? ` · 온라인 ${user.pvp.rating}점` : '');
  const oppName = () => (match ? match.opp : '상대');

  // ───────────── WebSocket ─────────────
  function connectWs() {
    if (offline || !token || (ws && ws.readyState <= 1)) return;
    wantWs = true;
    const sock = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?token=${encodeURIComponent(token)}`);
    sock.onopen = () => { wsTries = 0; };
    sock.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } onWs(m); };
    sock.onclose = ev => {
      if (ws === sock) ws = null;
      if (!wantWs || ev.code === 4000) return;
      if (match && !match.result) toast('연결이 끊겼어. 다시 연결하는 중…');
      clearTimeout(wsTimer); wsTimer = setTimeout(connectWs, Math.min(8000, 800 * 2 ** wsTries++));
    };
  }
  const wsOpen = () => ws && ws.readyState === 1;
  const wsSend = o => { if (wsOpen()) { ws.send(JSON.stringify(o)); return true; } return false; };

  function onWs(m) {
    switch (m.t) {
      case 'hello':
        if (user) user.pvp = m.pvp;
        if (match && !match.result) { // 대전 중에 끊겼다가 다시 연결됨 → 놓친 메시지를 받고, 못 보낸 것을 다시 보낸다
          wsSend({ t: 'rejoin', mid: match.mid, got: match.got });
          if (match.reported) wsSend({ t: 'over', win: match.win, why: match.why });
          if (match.resigning) wsSend({ t: 'resign' });
        } else if (m.inMatch && !match) wsSend({ t: 'resign' }); // 새로고침 등으로 화면을 잃은 대전은 포기 처리
        break;
      case 'queued': break;
      case 'room': if (waitUi) waitUi.setCode(m.code); break;
      case 'room_closed': closeWait(); alertBox('방이 닫혔어 (10분 지남)'); break;
      case 'canceled': break;
      case 'match': startMatch(m); break;
      case 'm': {
        if (!match || match.result) break;
        if (m.i < match.got) break;                   // 이미 받은 것
        if (m.i > match.got) { if (ws) ws.close(); break; } // 빠진 게 있으면 다시 연결해서 받는다
        match.got++; inbox.push(m.d); pump(); break;
      }
      case 'rejoined': if (match) for (let i = m.rx; i < match.out.length; i++) wsSend({ t: 'm', i, d: match.out[i] }); break;
      case 'opp': if (match && !match.result) toast(m.online ? '상대가 다시 연결됐어' : '상대 연결이 끊겼어. 잠시 기다릴게…'); break;
      case 'result': onResult(m); break;
      case 'gone': if (match && !match.result) onResult({ valid: false, win: null, why: '대전 정보를 찾을 수 없어 무효 처리됐어요', seat: match.seat }); break;
      case 'err': closeWait(); alertBox(m.msg).then(() => lobby()); break;
      case 'kicked': wantWs = false; alertBox('다른 곳에서 로그인해서 이 접속은 종료됐어'); break;
    }
  }

  // ───────────── 대전 중 메시지 주고받기 ─────────────
  function digest() { // 두 화면이 같은 상태인지 확인하는 지문
    const str = JSON.stringify(G.pl.map(P => [P.life, P.hand.map(c => c.uid), P.deck.length, P.grave.length, P.mon.map(c => c ? c.uid : 0), P.items.map(c => c ? c.uid : 0)])) + G.cur + ':' + G.turn;
    let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return h;
  }
  function send(d) {
    if (!match) return;
    match.out.push(d);
    wsSend({ t: 'm', i: match.out.length - 1, d }); // 연결이 끊겨 있으면 다시 연결될 때 보낸다
  }
  const sendAct = a => send({ k: 'act', a, h: digest() });
  const sendAns = v => send({ k: 'ans', v });
  function pump() { if (waiter && inbox.length) { const w = waiter; waiter = null; w(inbox.shift()); } }
  const next = () => new Promise(res => { waiter = res; pump(); });
  const never = () => new Promise(() => {});
  function answer() { // 상대가 고르는 중 → 상대의 선택이 올 때까지 기다림
    if (!inbox.length) toast('상대가 고르는 중…');
    return next().then(m => { if (m.k !== 'ans') { desync('ans 기대'); return never(); } return m.v; });
  }
  function kick() { // 상대 차례면 상대의 다음 행동을 기다렸다가 내 화면에서 똑같이 실행
    if (!match || match.result || match.broken || mode !== 'net' || !G || G.over || busy || G.cur === viewer || waiter) return;
    const gn = gameNo;
    next().then(m => {
      if (gn !== gameNo || !match || match.result) return;
      if (m.k !== 'act') return desync('act 기대');
      if (m.h !== digest()) return desync('상태 불일치 (' + m.a.t + ')');
      act(async () => { try { await netReplay(m.a); } catch (e) { if (/^desync/.test(e.message)) desync(e.message); else throw e; } });
    });
  }
  function desync(why) {
    console.error('온라인 동기화 오류:', why);
    if (!match || match.broken) return;
    match.broken = true;
    wsSend({ t: 'over', desync: true });
    toast('두 화면의 진행이 어긋났어. 대전을 종료해…');
  }

  // ───────────── 대전 시작 / 종료 ─────────────
  function startMatch(m) {
    closeWait();
    match = { mid: m.mid, seat: m.seat, opp: m.opp, oppRating: m.oppRating, out: [], got: 0, result: null, reported: false, win: null, why: '', shown: false };
    inbox = []; waiter = null;
    beginNet(m);
  }
  function gameOver(w, why) { // 엔진이 승패를 냈을 때 (ui.js render에서 호출)
    if (!match) return;
    match.win = w; match.why = why;
    if (!match.result && !match.reported) { match.reported = true; wsSend({ t: 'over', win: w, why }); }
    setTimeout(showResult, 900);
  }
  function resign() {
    if (!match || match.result) return;
    match.resigning = true;
    if (!wsSend({ t: 'resign' })) toast('연결이 끊겨 있어서, 다시 연결되면 항복 처리할게');
  }
  function onResult(r) {
    if (!match || match.result) return;
    match.result = r;
    if (r.pvp && user) user.pvp = r.pvp;
    if (r.reward) match.got_reward = applyRewards([r.reward]);
    if (mode === 'net' && G && !G.over) { G.over = { win: r.win, why: r.why }; busy = true; render(); } // 항복·연결 끊김 등 서버가 끝낸 판
    if (match.shown && match.paint) { match.paint(); sfxResult(); }
    else if (G && G.over) setTimeout(showResult, 900);
    else showResult();
  }
  const sfxResult = () => { const r = match.result; SFX.music(false); SFX.play(r && r.valid && r.win === match.seat ? 'win' : r && r.valid && r.win === -1 ? 'win' : 'lose'); };
  function showResult() {
    if (!match || match.shown) return;
    match.shown = true;
    modal((b, done) => {
      match.paint = () => {
        const r = match.result;
        let title = '대전 종료', sub = '결과를 확인하는 중…';
        const lines = [];
        if (r) {
          sub = r.why || '';
          if (!r.valid) title = '무효 대전';
          else {
            title = r.win === -1 ? '무승부' : r.win === match.seat ? '승리!' : '패배…';
            lines.push(el('p', {}, `온라인 점수 ${r.rating} (${r.delta >= 0 ? '+' : ''}${r.delta})`));
            lines.push(el('p', { style: 'color:#ffd36b' }, r.reward ? rewardText({ t: r.reward.tickets, m: r.reward.myth }) : r.capped ? '오늘 온라인 대전 보상은 모두 받았어' : '너무 일찍 끝난 대전은 보상이 없어'));
          }
        }
        b.replaceChildren(el('h1', {}, title), el('p', {}, sub), ...lines,
          el('div', { class: 'bar' }, btn('메뉴로', () => { done(); menu(); }), btn('한 판 더', () => { done(); lobby(); }, 'main')));
      };
      match.paint();
      if (match.result) sfxResult();
    });
  }

  // ───────────── 화면: 로비 / 매칭 / 방 코드 / 랭킹 ─────────────
  function lobby() {
    if (offline) return alertBox('서버 주소(예: http://내컴퓨터:3000)로 접속해야 온라인 대전을 할 수 있어');
    if (!token) return needLogin();
    connectWs();
    modal((b, done) => {
      const p = user.pvp;
      b.append(el('h3', {}, '온라인 대전'),
        el('p', { class: 'sub' }, `${user.name} · ${p.rating}점 · ${p.wins}승 ${p.losses}패`),
        el('p', { class: 'sub' }, `내 덱: ${save.decks[save.active].name} (덱 화면에서 바꿀 수 있어)`),
        btn('빠른 대전', () => { done(); search('queue'); }, 'main'),
        btn('친구와 대전 (방 만들기)', () => { done(); search('room'); }, 'green'),
        btn('코드로 입장', () => { done(); joinBox(); }),
        btn('랭킹', () => { done(); ranking(); }),
        btn('닫기', () => done()));
    });
  }
  async function search(kind) {
    await flushSave(); // 서버가 내 최신 카드·덱을 알고 있어야 덱 검사를 통과한다
    if (!wsOpen()) { connectWs(); await new Promise(r => setTimeout(r, 1200)); }
    if (!wsOpen()) return alertBox('서버에 연결하지 못했어. 잠시 뒤 다시 해 줘').then(() => lobby());
    wsSend({ t: kind, deck: myDeck() });
    modal((b, done) => {
      const code = el('h1', { style: 'letter-spacing:.2em' }, '');
      code.hidden = true;
      const text = el('p', { class: 'sub' }, kind === 'queue' ? '같은 방식으로 상대를 찾고 있는 사람과 연결해 줄게' : '방 코드를 만드는 중…');
      waitUi = {
        close: done,
        setCode: c => { code.textContent = c; code.hidden = false; text.textContent = '친구에게 이 코드를 알려 줘. 친구가 「코드로 입장」에 넣으면 바로 시작해!'; },
      };
      b.append(el('h3', {}, kind === 'queue' ? '상대를 찾는 중…' : '친구를 기다리는 중…'), code, text,
        btn('취소', () => { wsSend({ t: 'cancel' }); waitUi = null; done(); lobby(); }));
    });
  }
  function closeWait() { if (waitUi) { const w = waitUi; waitUi = null; w.close(); } }
  function joinBox() {
    modal((b, done) => {
      const code = field('text', '방 코드', { maxlength: 4, style: 'text-align:center;font-size:24px;letter-spacing:.3em;text-transform:uppercase' });
      const go = async () => {
        const c = code.value.trim().toUpperCase(); if (c.length !== 4) return;
        done(); await flushSave();
        if (!wsOpen()) { connectWs(); await new Promise(r => setTimeout(r, 1200)); }
        if (!wsSend({ t: 'join', code: c, deck: myDeck() })) alertBox('서버에 연결하지 못했어').then(() => lobby());
      };
      code.onkeydown = e => { if (e.key === 'Enter') go(); };
      b.append(el('h3', {}, '방 코드 입력'), code, el('div', { class: 'bar' }, btn('취소', () => { done(); lobby(); }), btn('입장', go, 'main')));
    });
  }
  async function ranking() {
    let rows = [];
    try { rows = (await api('GET', '/api/ranking')).rows; } catch (e) { return alertBox(e.message).then(() => lobby()); }
    modal((b, done) => {
      b.classList.add('wide');
      b.append(el('h3', {}, '온라인 랭킹'),
        rows.length ? el('div', { class: 'desc tall' }, rows.map((r, i) => `${String(i + 1).padStart(2)}위  ${r.name}${user && r.name === user.name ? ' (나)' : ''}  ${r.rating}점  ${r.wins}승 ${r.losses}패`).join('\n')) : el('p', { class: 'sub' }, '아직 대전 기록이 없어. 첫 번째가 되어 봐!'),
        el('div', { class: 'bar' }, btn('돌아가기', () => { done(); lobby(); }, 'main')));
    });
  }

  const _drop = () => { if (ws) ws.close(); }; // 테스트용: 연결을 일부러 끊어 본다
  return { enter, queueSave, accountRow, name, profileLine, oppName, lobby, sendAct, sendAns, answer, kick, gameOver, resign, _drop };
})();
