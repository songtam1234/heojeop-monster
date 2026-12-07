// 같은 시드 + 같은 행동 → 두 엔진이 항상 같은 상태가 되는지 확인 (온라인 동기화의 전제)
const vm = require('vm'), fs = require('fs'), path = require('path');
const load = () => {
  const ctx = { module: { exports: {} }, console, setTimeout };
  vm.createContext(ctx);
  for (const f of ['cards.js', 'engine.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../public', f), 'utf8'), ctx, { filename: f });
  return ctx.module.exports;
};
const digest = g => JSON.stringify(g.pl.map(P => [P.life, P.hand.map(c => c.uid), P.deck.length, P.grave.length, P.mon.map(c => c ? c.uid + ':' + c.atk + ':' + c.hp : 0), P.items.map(c => c ? c.uid : 0)])) + g.cur + ':' + g.turn;

async function play(E, seed, decks, maxTurns) {
  E.resetUid(); E.seedRng(seed);
  const trace = [];
  const io = {
    log: () => {},
    pick: async (p, list, q, opt) => E.aiPick(g, p, list, { give: /제물|버릴|넘길|보낼/.test(q) }),
    confirm: async () => true, choose: async () => 0, slot: async () => null, show: async () => {}, fx: async () => {},
  };
  const g = new E.Game(decks, io);
  await g.start();
  let n = 0;
  while (!g.over && n++ < maxTurns) {
    await E.aiTurn(g, g.cur, async () => {});
    trace.push(digest(g));
    if (g.over) break;
    await g.endTurn();
    trace.push(digest(g));
  }
  return { trace, over: g.over, turns: n };
}
(async () => {
  let games = 0, turns = 0;
  for (let s = 1; s <= 40; s++) {
    // 매 판 새 모듈(= 새 UID 카운터/전역 상태)을 써서, 서로 다른 브라우저를 흉내냄
    const A = load(), B = load();
    A.seedRng(s * 7919); const d0 = A.randomDeck(3), d1 = A.randomDeck(3); A.seedRng(null);
    const ra = await play(A, s * 31337, [d0, d1], 60);
    // 두 번째 쪽은 UID 카운터를 일부러 어긋나게 만들어 놓고 시작 (resetUid로 맞춰지는지)
    for (let i = 0; i < s; i++) B.makeCard(d0[0]);
    const rb = await play(B, s * 31337, [d0, d1], 60);
    if (JSON.stringify(ra.trace) !== JSON.stringify(rb.trace)) { console.log('DESYNC seed', s); process.exit(1); }
    games++; turns += ra.turns;
  }
  console.log(`OK: ${games}판, 총 ${turns}턴 동안 두 엔진 상태가 항상 일치`);
})().catch(e => { console.error(e); process.exit(1); });
