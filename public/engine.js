// 허접몬스터 규칙 엔진 (화면과 분리: io를 통해 선택/기록)
const DB = {};
for (const [id, name, t, atk, hp, lv, text] of CARD_DATA) DB[id] = { id, name, t, atk, hp, lv, text, item: t === 'I' };

const FUSION = { 5: [65, 4], 36: [45, 40], 53: [51, 49, 54], 70: [75, 63, 62], 71: [142, 113], 75: [145, 63], 92: [95, 126, 127], 124: [135, 145], 135: [133, 132, 131] };
const MEGA = { 28: 8, 24: 22, 2: 35, 44: 43, 49: 50, 54: 52, 51: 56, 63: 62, 65: 64, 79: 83, 80: 83, 89: 90, 81: 108, 82: 108, 116: 144, 41: 47, 161: 150, 151: 118 };
const EVOLVE = { 1: 19, 24: 23, 3: 16, 7: 6, 25: 21, 32: 31 };
const LINKS = [[66, 67, 68], [110, 111, 112], [128, 129, 130]];
const EXTRA = new Set([...Object.keys(FUSION).map(Number), ...Object.values(MEGA)]);
const TROPHY = new Set([37, 91]);
const BIG4 = [57, 58, 59, 60];
const REACTIVE = new Set([175, 182, 189, 192, 203, 205]);

const NO_BATTLE = [3, 15, 19, 22, 23, 31, 32, 71, 91, 92, 95, 105, 126, 127, 144, 146, 147, 148];
const NO_ITEM_KILL = [33, 70, 114, 120, 124, 135, 146, 147, 148];
const ITEM_IMMUNE = [140, 149, 163];
const ALL_IMMUNE = [15, 34];
const SAMAK = [95, 126, 127], SAMHWAN = [140, 149, 163];

const copyLimit = c => c.item ? 3 : c.lv === 0 ? 3 : c.lv <= 2 ? 2 : 1;
// 온라인 대전: 두 브라우저가 같은 시드로 같은 주사위를 굴려야 하므로 시드 가능한 난수를 쓴다 (시드를 안 주면 Math.random)
let RNG = null;
function seedRng(s) {
  if (s == null) { RNG = null; return; }
  let a = s >>> 0;
  RNG = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rand = n => Math.floor((RNG ? RNG() : Math.random()) * n);
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

let UID = 0;
function makeCard(id) {
  const d = DB[id];
  return { uid: ++UID, id, name: d.name, t: d.t, lv: d.lv, item: d.item, atk: d.atk, hp: d.hp, max: d.hp, fx: [id], token: false };
}
// 필드의 몬스터를 아예 다른 카드로 바꿈 (그림·이름·종족·레벨·효과). 필드를 떠나면 원래 카드로
function transform(c, id) {
  const d = DB[id];
  c.orig = c.orig ?? c.id;
  Object.assign(c, { id, name: d.name, t: d.t, lv: d.lv, atk: d.atk, hp: d.hp, max: d.hp, fx: [id] });
  for (const k of ['dodge', 'lives', 'invul', 'uses', 'sealed', 'extraAtk', 'turnAtk', 'rage', 'negLeft', 'freeCost', 'linked', 'doom', 'raged', 'bleed']) delete c[k];
}
function resetCard(c) {
  if (c.orig !== undefined) { c.id = c.orig; delete c.orig; }
  const d = DB[c.id];
  Object.assign(c, { name: d.name, t: d.t, lv: d.lv, atk: d.atk, hp: d.hp, max: d.hp, fx: [c.id] });
  for (const k of ['pos', 'para', 'bind', 'stone', 'bleed', 'age', 'used', 'moved', 'equips', 'dodge', 'lives', 'invul', 'uses', 'sealed', 'extraAtk', 'owner0', 'turnAtk', 'rage', 'negLeft', 'freeCost', 'linked', 'doom', 'raged']) delete c[k];
}
const has = (c, ...ids) => c.fx.some(f => ids.includes(f));

class Game {
  constructor(decks, io) {
    this.io = io; this.turn = 0; this.cur = 0; this.over = null; this.depth = 0;
    this.pl = decks.map((d, i) => {
      const main = [], extra = [];
      for (const id of d) (EXTRA.has(id) ? extra : main).push(makeCard(id));
      return { i, life: 8000, deck: shuffle(main), extra, hand: [], mon: Array(7).fill(null), items: Array(5).fill(null), grave: [], banish: [], zones: 5, summoned: false, skip: 0, banNames: [], deadZone: 0, later: [], stoneTribe: null };
    });
  }
  log(s) { this.io.log(s); }
  fx(name, data) { return this.io.fx ? this.io.fx(name, data) : undefined; }
  mons(p) { return this.pl[p].mon.filter(Boolean); }
  ownerOf(c) { for (const p of this.pl) if (p.mon.includes(c)) return p.i; return -1; }
  zonesOf(p) {
    const P = this.pl[p]; let z = 5;
    if (this.mons(p).some(c => has(c, 33, 144))) z = 7;
    z -= P.deadZone; if (this.mons(1 - p).some(c => has(c, 144))) z -= 1;
    return Math.max(1, z);
  }
  freeSlot(p) {
    const P = this.pl[p];
    if (this.mons(p).length >= this.zonesOf(p)) return -1;
    return P.mon.findIndex(x => !x);
  }
  async pick(p, list, prompt, opt = {}) {
    if (!list.length || this.over) return null;
    if (list.length === 1 && !opt.optional) return list[0];
    return await this.io.pick(p, list, prompt, opt);
  }
  async ask(p, q) { return await this.io.confirm(p, q); }
  async choose(p, labels, q) { return await this.io.choose(p, labels, q); }

  // ───── 카드 이동 ─────
  draw(p, n = 1) {
    const P = this.pl[p];
    if (this.mons(1 - p).some(c => has(c, 31) && !c.stone)) { this.log('건몬 때문에 드로우할 수 없다'); return []; }
    const got = [];
    for (; n > 0 && P.deck.length; n--) { const c = P.deck.pop(); P.hand.push(c); got.push(c); }
    this.check();
    // 뽑아야 하는데 덱이 모자라면 그 자리에서 패배 (4Big 승리가 먼저)
    if (n > 0 && !this.over) { this.over = { win: 1 - p, why: `${p + 1}P의 덱이 바닥났다` }; this.log('덱이 없어서 드로우 불가!'); }
    return got;
  }
  // 뽑기 전에 화면 연출(덱 터치)을 보여주고 뽑음. 시작 패는 draw를 거치지 않음
  async drawShow(p, n = 1) {
    const P = this.pl[p], blocked = this.mons(1 - p).some(c => has(c, 31) && !c.stone);
    if (!blocked && P.deck.length && !this.over) await this.fx('draw', { p, cards: P.deck.slice(-n).reverse() });
    return this.draw(p, n);
  }
  pull(arr, c) { const i = arr.indexOf(c); if (i >= 0) arr.splice(i, 1); return i >= 0; }
  detach(c) {
    for (const P of this.pl) {
      let i = P.mon.indexOf(c); if (i >= 0) { P.mon[i] = null; return P.i; }
      i = P.items.indexOf(c); if (i >= 0) { P.items[i] = null; return P.i; }
      for (const z of [P.hand, P.deck, P.grave, P.banish, P.extra]) if (this.pull(z, c)) return P.i;
    }
    return -1;
  }
  toGrave(c, p, banish = false) {
    const from = this.detach(c); if (p === undefined) p = from;
    for (const e of c.equips || []) this.toGrave(e, e.by);
    if (c.token) return;
    resetCard(c);
    const P = this.pl[p];
    if (this.pl.some(q => this.mons(q.i).some(m => has(m, 19)))) banish = true;
    if (EXTRA.has(c.id) && !banish) { P.extra.push(c); return; }
    (banish ? P.banish : P.grave).push(c);
  }
  discard(c, p) { this.log(`${c.name} 카드가 묘지로`); this.toGrave(c, p); }

  // ───── 소환 ─────
  banned(p, c) { return this.pl[p].banNames.includes(c.name); }
  // 놓을 칸 고르기. -1 = 취소, null = 알아서
  async askSlot(p, c, cancel) {
    if (!this.io.slot) return null;
    const P = this.pl[p], n = Math.max(5, this.zonesOf(p)), free = [...Array(n).keys()].filter(i => !P.mon[i]);
    return free.length > 1 ? await this.io.slot(p, free, { card: c, cancel }) : null;
  }
  async summon(p, c, { pos = 'atk', trigger = true, how = 'special', slot = null, choose = false } = {}) {
    if (this.over) return false;
    if (c.id === 19 && how === 'special') return false;
    let s = this.freeSlot(p);
    if (s < 0 || this.banned(p, c)) return false;
    if (choose) slot = await this.askSlot(p, c, false);
    if (slot != null && slot >= 0 && !this.pl[p].mon[slot]) s = slot;
    this.detach(c);
    const P = this.pl[p];
    P.mon[s] = c; c.pos = pos; c.age = 0; c.used = 0; c.moved = false; c.equips = c.equips || [];
    if (has(c, 17)) c.dodge = 5;
    if (has(c, 87)) c.lives = 1;
    if (has(c, 154)) c.lives = 2;
    this.log(`${p + 1}P ▶ ${c.name} 소환`);
    if (this.pl[1 - p].stoneTribe === c.t) { c.stone = true; this.log(`${c.name} 석화!`); }
    await this.fx('summon', { p, c });
    if (trigger && !c.stone) await this.onSummon(p, c);
    this.linkCheck(p); this.check();
    return true;
  }
  token(p, id, name, atk, hp) {
    const c = makeCard(id); Object.assign(c, { name, atk, hp, max: hp, lv: 0, fx: id === 100 || id === 15 || id === 34 ? [id] : [], token: true });
    return this.summon(p, c, { trigger: false });
  }
  linkCheck(p) {
    for (const set of LINKS) {
      const found = set.map(id => this.mons(p).find(c => c.id === id));
      if (found.every(Boolean)) {
        const core = found[1];
        if (!core.linked) {
          core.linked = true; core.atk = 5000; this.log(`연결 완성! ${core.name} 공격력 5000`);
          if (core.id === 111) {
            for (const m of this.mons(1 - p)) this.toGrave(m, 1 - p, true);
            for (const it of this.pl[1 - p].items.filter(Boolean)) this.toGrave(it, 1 - p, true);
          }
        }
      }
    }
  }
  canPay(p, c) { return this.tributable(p).length >= this.cost(c) && (this.cost(c) > 0 || this.freeSlot(p) >= 0); }
  cost(c) { return has(c, 33, 120) ? 3 : c.freeCost ? 0 : c.lv; }
  tributable(p) { return this.mons(p).filter(m => !m.token && !m.bind && !m.stone); }
  cannotNormal(p, c) {
    const P = this.pl[p], hand = n => P.hand.some(x => x !== c && x.id === n);
    if (has(c, 11)) return '일반소환 불가 (패에 인형이 있으면 특수소환)';
    if (has(c, 146, 147, 148)) return '통상소환 불가';
    if (has(c, 16) && !(hand(146) || hand(147) || hand(148))) return '패에 Dark몬이 있어야 함';
    return null;
  }
  specialCond(p, c) {
    const P = this.pl[p], inHand = ids => P.hand.some(x => x !== c && ids.includes(x.id));
    if (this.freeSlot(p) < 0) return false;
    if (c.id === 1) return inHand([188]);
    if (c.id === 11) return inHand([34]);
    if (c.id === 21) return inHand([25]);
    if (c.id === 122) return this.mons(p).length === 0;
    if (c.id === 146 || c.id === 147 || c.id === 148) return true;
    if (c.id === 153) return true;
    return false;
  }
  async special(p, c) {
    const P = this.pl[p];
    const free = this.freeSlot(p) >= 0 && c.id !== 153 && !has(c, 146, 147, 148);
    const slot = free ? await this.askSlot(p, c, true) : null; // 필드를 비우는 카드는 비운 뒤에 고름
    if (slot === -1) return;
    if (has(c, 146, 147, 148)) {
      if (!await this.ask(p, '덱을 전부 묘지로 보내고 특수소환할까?')) return;
      for (const x of [...P.deck]) this.toGrave(x, p);
    }
    if (c.id === 153) { for (const m of this.mons(p)) this.toGrave(m, p); for (const it of P.items.filter(Boolean)) this.toGrave(it, p); }
    await this.summon(p, c, free ? { slot } : { choose: true });
  }
  async normalSummon(p, c, pos) {
    const P = this.pl[p];
    let need = this.cost(c);
    // 제물이 없으면 칸부터 고르고(취소 가능), 있으면 제물을 바친 뒤에 고름
    const slot = need ? null : await this.askSlot(p, c, true);
    if (slot === -1) return false;
    for (let k = 0; k < need; k++) {
      const m = await this.pick(p, this.tributable(p), `제물을 골라 (${k + 1}/${need})`, { own: true });
      if (!m) return false;
      this.log(`${m.name} 제물`); this.toGrave(m, p);
    }
    P.summoned = true;
    return await this.summon(p, c, { pos, how: 'normal', slot, choose: !!need });
  }
  fusionOptions(p) {
    const P = this.pl[p];
    return P.extra.filter(c => FUSION[c.id] && this.materials(p, c) && !this.banned(p, c));
  }
  materials(p, c) {
    const pool = [...this.mons(p).filter(m => !m.token), ...this.pl[p].hand], used = [];
    for (const id of FUSION[c.id]) {
      const m = pool.find(x => x.id === id && !used.includes(x)); if (!m) return null; used.push(m);
    }
    if (this.freeSlot(p) < 0 && !used.some(x => this.pl[p].mon.includes(x))) return null;
    return used;
  }
  async fuse(p, c) {
    const used = this.materials(p, c); if (!used) return;
    for (const m of used) this.toGrave(m, p);
    this.log(`융합! ${c.name}`); await this.summon(p, c, { choose: true });
  }
  megaTarget(p, m) { const id = MEGA[m.id]; return id ? this.pl[p].extra.find(c => c.id === id) : null; }
  async megaEvolve(p, m) {
    const up = this.megaTarget(p, m); if (!up) return false;
    const slot = this.pl[p].mon.indexOf(m), pos = m.pos, eq = m.equips || [];
    m.equips = []; this.detach(m); if (!m.token) { resetCard(m); this.pl[p].grave.push(m); }
    this.detach(up); this.pl[p].mon[slot] = up;
    Object.assign(up, { pos, age: 0, used: 0, equips: eq });
    this.log(`메가진화! ${up.name}`);
    await this.fx('summon', { p, c: up, mega: true });
    await this.onSummon(p, up);
    if (has(up, 90)) { const t = await this.pick(p, this.targets(p, 'effect'), '파괴할 상대 몬스터'); if (t) await this.destroy(t, { by: 'effect', p }); }
    if (has(up, 118)) { const P = this.pl[p]; const x = [...P.deck, ...P.grave].find(y => y.id === 181); if (x) { this.detach(x); P.hand.push(x); this.log('운석을 패로'); } }
    return true;
  }
  devolve(p, m) {
    const P = this.pl[p], slot = P.mon.indexOf(m), pos = m.pos;
    for (const e of m.equips || []) this.toGrave(e, e.by);
    m.equips = []; this.detach(m); if (!m.token) { resetCard(m); P.extra.push(m); }
    let base = P.grave.find(x => x.id === 28);
    if (base) this.detach(base); else { base = makeCard(28); base.token = true; }
    P.mon[slot] = base; Object.assign(base, { pos, age: 0, used: 0, moved: false, equips: [] });
    this.log('메가진화가 풀려 찐따몬으로 돌아왔다');
  }
  async evolve(p, m) {
    const id = EVOLVE[m.id]; if (!id) return false;
    const P = this.pl[p], up = [...P.hand, ...P.deck].find(c => c.id === id); if (!up) return false;
    const pos = m.pos; this.toGrave(m, p); this.log('진화!');
    return await this.summon(p, up, { pos, how: 'evolve' });
  }

  // ───── 효과 대상/무효 ─────
  affectable(c, kind) {
    if (has(c, ...ALL_IMMUNE)) return false;
    if (kind === 'item' && has(c, ...ITEM_IMMUNE)) return false;
    return true;
  }
  targets(p, kind) { return this.mons(1 - p).filter(c => this.affectable(c, kind)); }
  // 덮어 둔 카드 + 가면당근이 있으면 패의 덮어 두기 카드도
  traps(o) {
    const O = this.pl[o], set = O.items.filter(x => x && REACTIVE.has(x.id));
    return this.mons(o).some(m => has(m, 42) && !m.stone) ? [...set, ...O.hand.filter(x => REACTIVE.has(x.id))] : set;
  }
  async negated(p, what) {
    const o = 1 - p, O = this.pl[o];
    const g = this.mons(o).find(c => !c.stone && has(c, 70, 75) && (c.negLeft ?? (has(c, 70) ? 3 : 2)) > 0);
    if (g && await this.ask(o, `${g.name}: 상대의 「${what}」 효과를 무효로 할까?`)) {
      g.negLeft = (g.negLeft ?? (has(g, 70) ? 3 : 2)) - 1; this.log(`${what} 효과 무효!`); return true;
    }
    const b = this.mons(o).find(c => !c.stone && has(c, 105));
    if (b && O.hand.length && await this.ask(o, `바바: 패 1장을 버리고 「${what}」 무효?`)) {
      const d = await this.pick(o, O.hand, '버릴 카드', { own: true }); if (d) { this.discard(d, o); this.log('무효!'); return true; }
    }
    const it = this.traps(o).find(x => x.id === 205);
    if (it && await this.ask(o, `「무효」로 「${what}」을(를) 막을까?`)) { this.toGrave(it, o); this.log('무효 카드 발동!'); return true; }
    return false;
  }

  // ───── 파괴/대미지 ─────
  async destroy(c, cause = {}) {
    const p = this.ownerOf(c); if (p < 0) return false;
    if (has(c, 8) && c.pos === 'def' && c.age < 5 && cause.by && !cause.pierce) return false;
    if (cause.by === 'battle' && !cause.pierce && (has(c, ...NO_BATTLE) || c.invul > 0 || (c.equips || []).some(e => e.id === 169))) return false;
    if (cause.by === 'effect' || cause.by === 'item') {
      if (!this.affectable(c, cause.by) && !cause.force) return false;
      if (cause.by === 'item' && has(c, ...NO_ITEM_KILL)) return false;
      if (has(c, 146, 147, 148)) return false;
      if (c.invul > 0 && !cause.force) return false;
    }
    if (c.lives > 0) { c.lives--; c.hp = c.max; this.log(`${c.name} 되살아났다!`); return false; }
    this.log(`${c.name} 파괴`);
    await this.fx('destroy', { c, p });
    const id = c.id, tok = c.token;
    if (has(c, 144)) { this.toGrave(c, p, true); const x = makeCard(184); this.pl[p].hand.push(x); this.log('패에 메가큐브 추가'); }
    else if (has(c, 126) && !tok) { this.detach(c); resetCard(c); this.pl[p].hand.push(c); }
    else {
      const revive = has(c, 108, 149) && !tok;
      this.toGrave(c, p);
      if (revive) this.pl[p].later.push({ n: 3, card: c, what: 'revive' });
    }
    return id || true;
  }
  async hurt(c, n, cause) {
    c.hp -= n;
    await this.fx('hit', { c, n });
    if (c.hp <= 0) {
      const r = await this.destroy(c, cause);
      if (!r && this.ownerOf(c) >= 0 && c.hp <= 0) c.hp = Math.max(c.hp, 1);
      return !!r;
    }
    return false;
  }
  life(p, n) { this.pl[p].life -= n; this.log(`${p + 1}P 라이프 -${n}`); this.fx('life', { p, n }); this.check(); }
  check() {
    if (this.over) return;
    for (const P of this.pl) if (BIG4.every(id => P.hand.some(c => c.id === id))) { this.over = { win: P.i, why: '4Big을 전부 모았다!' }; return; }
    const dead = this.pl.filter(P => P.life <= 0);
    if (dead.length) this.over = { win: dead.length === 2 ? -1 : 1 - dead[0].i, why: '라이프 0' };
  }

  // ───── 공격 ─────
  attackCount(p, c) {
    let n = 1;
    if (has(c, 22, 35)) n = 4; if (has(c, 31, 121, 164)) n = 5; if (has(c, 32)) n = Math.max(n, 2); if (has(c, 70)) n = 4;
    if (has(c, 5)) n = 2;
    if (has(c, 4) && [...this.mons(p), ...this.pl[p].grave].some(x => x.t === 'D')) n += 1;
    if (has(c, 105)) n += this.mons(p).filter(x => x.t === 'A').length;
    return n + (c.extraAtk || 0);
  }
  canAttack(p, c) {
    return this.turn > 1 && p === this.cur && c.pos === 'atk' && !c.para && !c.bind && !c.stone && !has(c, 20) && c.used < this.attackCount(p, c);
  }
  directOk(p) { const o = 1 - p; return this.mons(o).length === 0; }
  async attack(p, a, t) {
    const o = 1 - p, O = this.pl[o];
    if (!this.canAttack(p, a)) return;
    a.used++;
    this.log(`${a.name} → ${t ? t.name : '직접 공격'}`);
    // 세트한 아이템 반응
    for (const it of this.traps(o).filter(x => x.id !== 205)) {
      if (!await this.ask(o, `${a.name}의 공격! 「${it.name}」 발동?`)) continue;
      if (it.id === 192 || it.id === 203) { this.toGrave(it, o); this.log('공격을 막았다'); return; }
      if (it.id === 175) { it.uses = (it.uses ?? 3) - 1; if (!it.uses) this.toGrave(it, o); this.log('울트라 쉴드!'); return; }
      if (it.id === 189) { this.toGrave(it, o); this.log('공격 반사!'); await this.hurt(a, a.atk, { by: 'item', p: o }); return; }
      if (it.id === 182) {
        const m = await this.pick(o, this.mons(o), '먼저 때릴 내 몬스터', { own: true });
        this.toGrave(it, o); if (m) await this.hurt(a, m.atk, { by: 'battle', p: o });
        if (this.ownerOf(a) < 0) return;
      }
      break;
    }
    await this.fx('attack', { p, a, t });
    if (!t) {
      if (this.mons(p).length && this.pl[o].mon.some(m => m && m.name === '양 토큰')) return;
      this.life(o, a.atk); return;
    }
    if (this.ownerOf(t) !== o) return;
    if (t.dodge > 0) { t.dodge--; this.log(`${t.name} 회피!`); return; }
    if (has(a, 94)) {
      if (rand(2)) { this.log('동전: 앞면! 내려찍기'); await this.destroy(t, { by: 'effect', p }); } else this.log('동전: 뒷면, 빗나감');
      return;
    }
    const pos = t.pos, tAtk = t.atk, tHp = t.hp, aHp = a.hp;
    let power = a.atk;
    if (has(a, 108)) power = Math.max(power, tAtk * 2);
    const oneShot = has(a, 25) && t.t === 'J' || has(a, 41) && t.t === 'C' || has(a, 46) && t.t === 'C' || has(a, 114) && t.t === 'J' || has(a, 115, 91) || has(a, 145) && t.hp <= power * 2;
    if (oneShot) power = Math.max(power, t.hp);
    if (has(t, 115) && power >= 5000) { t.uses = (t.uses ?? 10) - 1; if (t.uses > 0) power = 0; }
    if (has(t, 123)) { t.uses = (t.uses ?? 3) - 1; if (t.uses > 0) power = Math.min(power, t.hp - 1); }
    // 위대한 파괴자: 무적을 깨고, 전투로 안 죽는 하몬도 죽인다
    const breaker = has(a, 153) && (t.invul > 0 || t.id === 126);
    if (has(a, 153)) t.invul = 0;
    // 삼환신·삼악신 카운터: 무적·전투 내성을 무시하고 한 방
    const pierce = breaker || has(a, 95, 92) && SAMHWAN.includes(t.id) || has(a, 163) && [...SAMAK, 92].includes(t.id);
    if (pierce && !breaker) power = Math.max(power, t.hp);
    const dead = await this.hurt(t, power, { by: 'battle', p, pierce });
    if (dead && pos === 'atk' && power > tHp) this.life(o, Math.min(power - tHp, 8000));
    if (!dead && has(a, 102, 125, 54) && this.ownerOf(t) === o) { t.bleed = 3; this.log(`${t.name} 출혈`); }
    if (has(a, 52)) for (const m of [...this.mons(0), ...this.mons(1)]) if (m !== a) m.bleed = 3;
    if (has(a, 53) && !a.doom) { a.doom = true; this.pl[p].later.push({ n: 2, what: 'doom' }); }
    // 반격
    if (pos === 'atk' && tAtk > 0 && this.ownerOf(a) === p) {
      const d = await this.hurt(a, tAtk, { by: 'battle', p: o });
      if (d && tAtk > aHp) this.life(p, tAtk - aHp);
    }
    if (has(t, 109) && dead && this.ownerOf(a) === p) await this.destroy(a, { by: 'effect', p: o });
    if (dead && this.ownerOf(a) === p && has(a, 124, 135)) a.extraAtk = (a.extraAtk || 0) + (has(a, 124) ? 2 : 1);
  }

  // ───── 소환 효과 ─────
  async onSummon(p, c) {
    const o = 1 - p, P = this.pl[p], O = this.pl[o];
    const E = c.fx[0] === c.id ? c.id : c.fx[0];
    const quiet = ![2, 3, 5, 6, 11, 18, 21, 26, 27, 31, 32, 33, 35, 38, 39, 43, 44, 47, 48, 49, 50, 51, 56, 69, 70, 75, 76, 78, 79, 80, 81, 82, 83, 92, 93, 95, 96, 97, 98, 103, 104, 114, 121, 122, 144, 164, 167, 16, 46, 71, 106, 107, 116, 117, 120, 124, 135, 127, 138, 140, 146, 147, 148, 149, 150, 152, 158, 159, 160, 161, 162, 163, 165, 166].includes(E);
    if (!quiet && await this.negated(p, c.name)) return;
    for (const f of [...c.fx]) await this.effect(p, c, f);
  }
  async para(p, n, what = '마비') {
    for (let k = 0; k < n; k++) {
      const list = this.targets(p, 'effect').filter(m => what === '마비' ? !m.para : what === '속박' ? !m.bind : !m.stone);
      const t = await this.pick(p, list, `${what}시킬 상대 몬스터`); if (!t) return;
      if (what === '마비') t.para = 1; else if (what === '속박') t.bind = true; else t.stone = true;
      this.log(`${t.name} ${what}`);
    }
  }
  async fromZones(p, zones, filter, n = 1, optionalPrompt = '소환할 몬스터') {
    for (let k = 0; k < n; k++) {
      if (this.freeSlot(p) < 0) return;
      const list = zones.flatMap(z => this.pl[p][z]).filter(c => !c.item && c.id !== 19 && filter(c));
      const t = await this.pick(p, list, optionalPrompt, { own: true }); if (!t) return;
      await this.summon(p, t);
    }
  }
  async destroyPick(p, n, { banish = false, force = false } = {}) {
    for (let k = 0; k < n; k++) {
      const t = await this.pick(p, this.targets(p, 'effect'), '대상 상대 몬스터'); if (!t) return;
      if (banish) { this.log(`${t.name} 제외`); this.toGrave(t, 1 - p, true); } else await this.destroy(t, { by: 'effect', p, force });
    }
  }
  async effect(p, c, f) {
    if (this.over || this.depth > 6) return;
    this.depth++;
    try { await this._effect(p, c, f); } finally { this.depth--; }
  }
  async _effect(p, c, f) {
    const o = 1 - p, P = this.pl[p], O = this.pl[o];
    switch (f) {
      case 2: case 166: await this.drawShow(p, 1); break;
      case 3: await this.fromZones(p, ['hand', 'deck'], x => x.lv <= 1 && !EXTRA.has(x.id)); break;
      case 5: if (this.mons(o).length) await this.destroyPick(p, 2); else { this.life(o, c.atk); this.life(o, c.atk); } break;
      case 6: for (const m of [...this.mons(0), ...this.mons(1)]) if (m !== c) await this.destroy(m, { by: 'effect', p }); break;
      case 11: await this.token(p, 34, '인형 토큰', 500, 500); break;
      case 18: {
        const r = rand(3);
        if (r === 0) { this.log('가위바위보 승리!'); for (const m of this.targets(p, 'effect')) this.toGrave(m, o, true); for (const h of O.hand.filter(x => !x.item)) this.toGrave(h, o, true); }
        else if (r === 1) { this.log('가위바위보 패배…'); await this.drawShow(o, 3); } else this.log('가위바위보 비김');
        break;
      }
      case 21: for (const m of this.targets(p, 'effect').filter(x => x.t === 'J')) await this.destroy(m, { by: 'effect', p }); break;
      case 22: for (const m of this.targets(p, 'effect')) m.para = 3; break;
      case 23: c.atk = 100; break;
      case 26: for (let k = 0; k < 2; k++) await this.token(p, 26, '병사 토큰', 500, 500); break;
      case 27: await this.fromZones(p, ['hand', 'deck'], x => [61, 131, 132, 133].includes(x.id)); break;
      case 31: case 32: await this.fromZones(p, ['hand'], x => x.t === 'J' && !EXTRA.has(x.id), f === 31 ? 5 : 1); break;
      case 33: {
        await this.fromZones(p, ['grave'], () => true);
        const t = await this.pick(p, this.targets(p, 'effect'), '효과를 봉인할 상대 몬스터'); if (t) { t.fx = []; this.log(`${t.name} 효과 봉인`); }
        break;
      }
      case 35: {
        c.atk = Math.max(c.atk, 5000);
        const got = await this.drawShow(p, 3);
        if (got.length === 3) for (let k = 0; k < 4 && O.hand.length; k++) this.discard(O.hand[rand(O.hand.length)], o);
        break;
      }
      case 38: case 43: {
        if (f === 38) {
          const d = this.mons(p).find(m => m.id === 44);
          if (d) await this.megaEvolve(p, d); else await this.fromZones(p, ['deck'], x => x.id === 44);
        } else await this.fromZones(p, ['deck'], x => x.t === 'C');
        break;
      }
      case 39: if ((P.parasite || 0) < 2) { P.parasite = (P.parasite || 0) + 1; await this.destroyPick(p, 1); } break;
      case 44: {
        const t = await this.pick(p, this.targets(p, 'effect'), '바꿀 상대 몬스터'); if (!t) break;
        const list = [...P.deck, ...P.hand].filter(x => !x.item);
        const n = await this.pick(p, list, '무슨 카드로 바꿀까', { own: true }); if (!n) break;
        const slot = O.mon.indexOf(t); this.toGrave(t, o); const copy = makeCard(n.id); copy.token = true; copy.pos = 'atk'; copy.age = 0; copy.used = 0; copy.equips = []; O.mon[slot] = copy;
        this.log(`상대 몬스터가 ${copy.name}(으)로 바뀌었다`); break;
      }
      case 47: for (const m of this.targets(p, 'effect').filter(x => x.t === 'C')) this.toGrave(m, o, true); for (const h of O.hand.filter(x => x.t === 'C')) this.toGrave(h, o, true); break;
      case 48: case 69: case 160: {
        const pool = [...this.mons(0), ...this.mons(1), ...this.pl[0].grave, ...this.pl[1].grave].filter(x => !x.item && x !== c && ![48, 69, 160].includes(x.id) && (f !== 69 || x.t === 'D'));
        const t = await this.pick(p, pool, '효과를 가져올 몬스터'); if (!t) break;
        c.fx.push(t.id); this.log(`${t.name}의 효과를 얻었다`); await this.effect(p, c, t.id); break;
      }
      case 49: await this.token(p, 49, '분신 토큰', 1000, 1000); break;
      case 50: for (let k = 0; k < 3; k++) await this.token(p, 50, '분신 토큰', 5000, 100); break;
      case 51: case 104: case 158: case 165: await this.para(p, 1); break;
      case 52: {
        c.atk = 5000;
        const a = [...P.hand, ...P.deck, ...P.grave], m = a.find(x => x.id === 49), k = a.find(x => x.id === 51), s = P.extra.find(x => x.id === 53);
        if (m && k && s && await this.ask(p, '합체해서 공룡몬(A)를 소환할까?')) { this.toGrave(m, p); this.toGrave(k, p); this.toGrave(c, p); await this.summon(p, s); }
        break;
      }
      case 54: {
        const a = P.hand.find(x => x.id === 49), k = P.hand.find(x => x.id === 51), s = P.extra.find(x => x.id === 53);
        if (a && k && s && await this.ask(p, '합체해서 공룡몬(A)를 소환할까?')) { this.toGrave(a, p); this.toGrave(k, p); this.toGrave(c, p); await this.summon(p, s); }
        break;
      }
      case 56: await this.para(p, 3); break;
      case 53: { const t = await this.pick(p, this.targets(p, 'effect'), '영구 마비시킬 몬스터'); if (t) t.para = 999; break; }
      case 70: break;
      case 71: break;
      case 75: await this.fromZones(p, ['grave', 'extra'], x => x.id === 63); break;
      case 76: await this.destroyPick(p, 2, { banish: true }); break;
      case 78: { const t = await this.pick(p, this.targets(p, 'effect'), '함께 묘지로 갈 상대 카드'); if (t) { this.toGrave(t, o); this.toGrave(c, p); } break; }
      case 79: case 80: if (O.hand.length) await this.io.show(p, [O.hand[rand(O.hand.length)]], '초음파로 본 카드'); break;
      case 81: case 82: case 167: {
        const t = await this.pick(p, this.targets(p, 'effect'), '공·체를 복사할 몬스터');
        if (t) { c.atk = t.atk; c.hp = t.hp; c.max = t.max; if (f === 167) { c.name = t.name; c.fx = [...t.fx]; } } else { await this.destroy(c, {}); }
        break;
      }
      case 83: await this.io.show(p, O.hand, '상대 패'); for (const m of this.targets(p, 'effect').filter(x => FUSION[x.id])) this.toGrave(m, o, true); break;
      case 92: {
        let n = 0; for (const m of this.mons(o)) if (await this.destroy(m, { by: 'effect', p, force: true })) n++;
        if (n) this.life(o, n * 1000);
        await this.fromZones(p, ['deck'], () => true, 2);
        P.life += P.life; this.log('내 라이프 두 배');
        { const x = [...P.deck, ...P.grave].find(y => y.id === 184); if (x) { this.detach(x); P.hand.push(x); } }
        P.later.push({ n: 3, what: 'invul', card: c });
        await this.fromZones(p, ['hand', 'deck'], x => x.t === 'D', 3);
        if (this.tributable(p).filter(m => m !== c).length >= 2 && await this.ask(p, '제물 2개로 삼악신 1장을 특수소환?')) {
          for (let k = 0; k < 2; k++) { const m = await this.pick(p, this.tributable(p).filter(x => x !== c), '제물', { own: true }); if (m) this.toGrave(m, p); }
          await this.fromZones(p, ['hand', 'deck', 'grave'], x => SAMAK.includes(x.id));
        }
        break;
      }
      case 93: { const t = await this.pick(p, this.targets(p, 'effect'), '900 대미지 대상'); if (t) await this.hurt(t, 900, { by: 'effect', p }); break; }
      case 95: {
        P.life += P.life; this.log('내 라이프 두 배');
        if (this.tributable(p).filter(m => m !== c).length >= 2 && await this.ask(p, '제물 2개로 삼악신 1장을 특수소환?')) {
          for (let k = 0; k < 2; k++) { const m = await this.pick(p, this.tributable(p).filter(x => x !== c), '제물', { own: true }); if (m) this.toGrave(m, p); }
          await this.fromZones(p, ['hand', 'deck', 'grave'], x => SAMAK.includes(x.id) && x !== c);
        }
        break;
      }
      case 96: await this.para(p, 1, '속박'); break;
      case 97: {
        const g = await this.choose(p, ['몬스터', '아이템'], '뽑을 카드의 종류는?'); const got = await this.drawShow(p, 1);
        if (got.length && !!got[0].item === (g === 1)) { this.log('맞혔다! 3장 드로우'); await this.drawShow(p, 3); }
        break;
      }
      case 98: await this.token(p, 15, '데좀 토큰', 800, 1); break;
      case 106: {
        const names = shuffle([...new Set([...O.hand, ...O.deck].map(x => x.name))]).slice(0, 4);
        if (!names.length) break;
        const k = await this.choose(p, names, '상대 패에 이 카드가 있을까? 있다고 생각하는 카드');
        await this.io.show(p, O.hand, '상대 패');
        if (!O.hand.some(x => x.name === names[k])) await this.para(p, 2, '석화'); else this.log('진짜 있었다. 효과 없음');
        break;
      }
      case 107: {
        const keys = Object.keys(TRIBES).filter(k => k !== 'I');
        const k = await this.choose(p, keys.map(x => TRIBES[x]), '석화시킬 종족'); P.stoneTribe = keys[k];
        for (const m of this.targets(p, 'effect').filter(x => x.t === keys[k])) m.stone = true;
        break;
      }
      case 116: if ((P.choke || 0) < 3) { P.choke = (P.choke || 0) + 1; await this.para(p, 1, '속박'); } break;
      case 117: {
        const h = await this.pick(p, P.hand.filter(x => !x.item), '융합할 패의 몬스터', { own: true, optional: true });
        if (h) { this.toGrave(h, p); c.fx.push(h.id); await this.effect(p, c, h.id); }
        break;
      }
      case 120: {
        for (let k = 0; k < 2; k++) {
          const t = await this.pick(p, this.targets(p, 'effect'), '파괴할 몬스터 (그 칸은 사용 불가)'); if (!t) break;
          if (await this.destroy(t, { by: 'effect', p, force: true })) O.deadZone++;
        }
        const it = O.items.find(Boolean); if (it) this.toGrave(it, o);
        break;
      }
      case 135: c.atk = 5000; break;
      case 124: c.atk = 5000; await this.fromZones(p, ['grave'], () => true, 3); break;
      case 127: {
        for (let k = 0; k < 2 && P.hand.length; k++) { const d = await this.pick(p, P.hand, '버릴 카드', { own: true }); if (d) this.discard(d, p); }
        const keep = await this.pick(o, this.mons(o), '남길 몬스터 1마리', { own: true });
        for (const m of this.mons(o)) if (m !== keep) await this.destroy(m, { by: 'effect', p });
        await this.fromZones(p, ['hand', 'deck'], x => x.t === 'D', 3); break;
      }
      case 138: for (let k = 0; k < 4; k++) await this.token(p, 138, '양 토큰', 1, 1); break;
      case 140: await this.destroyPick(p, 1); await this.drawShow(p, 3); await this.fromZones(p, ['hand', 'deck'], x => x.t === 'D', 3); break;
      case 16: case 146: case 147: case 148: {
        for (const m of this.mons(o)) this.toGrave(m, o);
        for (const it of O.items.filter(Boolean)) this.toGrave(it, o);
        this.log('상대 필드를 전부 흡수했다'); break;
      }
      case 126: c.atk = 4500; P.later.push({ n: 3, what: 'invul', card: c }, { n: 10, what: 'die', card: c }); { const x = [...P.deck, ...P.grave].find(y => y.id === 184); if (x) { this.detach(x); P.hand.push(x); } } break;
      case 149: c.atk = 4500; c.invul = 5; P.later.push({ n: 5, what: 'die', card: c }); { const x = [...P.deck, ...P.grave].find(y => y.id === 180); if (x) { this.detach(x); P.hand.push(x); } } break;
      case 46: for (const m of [...this.mons(o), ...this.mons(p)].filter(x => x.t === 'C' && x !== c)) await this.destroy(m, { by: 'effect', p }); break;
      case 71: { const x = [...P.hand, ...P.deck].find(y => y.id === 28); if (x) { this.toGrave(x, p); P.later.push({ n: 3, what: 'revive', card: x }); this.log('3턴 뒤 찐따몬이 나온다'); } break; }
      case 103: if (await this.ask(p, '문어몬을 묘지로 보내고 동물족 2장을 가져올까?')) { this.toGrave(c, p); for (const x of P.deck.filter(y => y.t === 'N').slice(0, 2)) { this.detach(x); P.hand.push(x); } } break;
      case 114: await this.io.show(p, O.hand, '상대 패'); break;
      case 121: case 164: if (P.hand.length >= 7) for (const m of this.targets(p, 'effect')) await this.destroy(m, { by: 'effect', p }); break;
      case 122: { const x = [...P.hand, ...P.deck].find(y => y.id === 121 || y.id === 164); if (x && await this.ask(p, '이 카드를 묘지로 보내고 키메라를 소환할까?')) { this.toGrave(c, p); await this.summon(p, x); } break; }
      case 144: for (const m of this.targets(p, 'effect')) await this.destroy(m, { by: 'effect', p }); break;
      case 150: if (!P.meteorUsed) { P.meteorUsed = true; for (const m of this.targets(p, 'effect')) await this.destroy(m, { by: 'effect', p }); } break;
      case 152: {
        const list = [...this.mons(o), ...O.items.filter(Boolean)];
        const t = await this.pick(p, list, '묘지로 보낼 상대 카드'); if (t && (t.item || this.affectable(t, 'effect'))) this.toGrave(t, o); break;
      }
      case 159: { const t = await this.pick(p, this.targets(p, 'effect'), '500 대미지 대상'); if (t) await this.hurt(t, 500, { by: 'effect', p }); break; }
      case 161: {
        const k = await this.choose(p, ['얼리기 (상대 1마리 마비)', '녹이기 (마비·석화 풀기)'], '반태반달');
        if (k === 0) await this.para(p, 1); else for (const m of this.mons(p)) { m.para = 0; m.stone = false; m.bind = false; }
        break;
      }
      case 162: {
        const dark = [...P.hand, ...P.deck, ...P.grave].find(x => [146, 147, 148].includes(x.id));
        if (dark && await this.ask(p, '내 몬스터 전부를 제물로 Dark몬을 소환할까?')) { for (const m of this.mons(p)) this.toGrave(m, p); await this.summon(p, dark); }
        break;
      }
      case 163: {
        const half = Math.floor(O.life / 2); this.life(o, half);
        if (this.tributable(p).filter(m => m !== c).length >= 2 && await this.ask(p, '제물 2개로 패·필드·묘지를 전부 파괴?')) {
          for (let k = 0; k < 2; k++) { const m = await this.pick(p, this.tributable(p).filter(x => x !== c), '제물', { own: true }); if (m) this.toGrave(m, p); }
          for (const x of [...this.mons(o), ...O.items.filter(Boolean), ...O.hand, ...O.grave]) this.toGrave(x, o, true);
        }
        break;
      }
    }
  }

  // ───── 아이템 ─────
  itemUsable(p, it) {
    const P = this.pl[p], own = this.mons(p).length, opp = this.mons(1 - p).length, id = it.id;
    if (REACTIVE.has(id)) return false;
    if ([168].includes(id)) return opp > 0;
    if ([169, 171, 174, 176, 188, 200].includes(id)) return own > 0;
    if (id === 172) return P.hand.some(x => !x.item);
    if ([179, 185, 190, 202].includes(id)) return own + opp > 0;
    if (id === 178) return this.mons(p).some(m => EVOLVE[m.id] && [...P.hand, ...P.deck].some(c => c.id === EVOLVE[m.id]));
    if (id === 184) return this.mons(p).some(m => this.megaTarget(p, m));
    if (id === 180) return P.grave.length > 0;
    if (id === 206) return this.freeSlot(p) >= 0 && P.grave.some(x => !x.item);
    if (id === 186) return this.mons(1 - p).some(m => m.t === 'N') && this.freeSlot(p) >= 0;
    if (id === 197) return opp > 0 && this.freeSlot(p) >= 0;
    if (id === 199) return this.mons(p).some(m => m.id === 84);
    if (id === 201) return this.mons(1 - p).some(m => [95, 126, 127, 92].includes(m.id)) || P.grave.some(x => x.id === 95);
    if (id === 193) return P.hand.length + own > 1;
    if (id === 194) return opp > 0 && P.hand.length >= 3;
    if (id === 204) return P.hand.length > 1 && this.pl[1 - p].hand.length > 0;
    if (id === 183 || id === 187 || id === 191) return this.pl[1 - p].hand.length > 0;
    return true;
  }
  setItem(p, it, slot) {
    const items = this.pl[p].items, s = slot !== undefined && !items[slot] ? slot : items.findIndex(x => !x); if (s < 0) return false;
    this.detach(it); this.pl[p].items[s] = it; it.set = true; it.by = p; this.log(`${p + 1}P 카드 1장 세트`); return true;
  }
  async useItem(p, it) {
    if (this.mons(1 - p).some(m => has(m, 71) && !m.stone)) { this.log('빙검룡 때문에 아이템을 쓸 수 없다'); return; }
    const o = 1 - p, P = this.pl[p], O = this.pl[o], id = it.id;
    this.detach(it); it.by = p;
    this.log(`${p + 1}P ▶ 아이템 「${it.name}」`);
    await this.fx('item', { p, it });
    let keep = false;
    const done = () => { if (!keep) this.toGrave(it, p); };
    if (await this.negated(p, it.name)) { done(); return; }
    const mirror = this.traps(o).find(x => x.id === 189);
    if (mirror && [181, 194].includes(id) && await this.ask(o, `세트한 「거울」로 「${it.name}」 반사?`)) {
      this.toGrave(mirror, o); this.log('효과 반사!');
      for (const m of this.mons(p)) await this.destroy(m, { by: 'item', p: o });
      done(); return;
    }
    const own = (q, l) => this.pick(p, l, q, { own: true });
    const equip = async (list, q) => {
      const t = await this.pick(p, list.filter(m => this.affectable(m, 'item')), q); if (!t) return null;
      t.equips.push(it); keep = true; this.log(`${t.name}에게 장착`); return t;
    };
    const both = () => [...this.mons(p), ...this.mons(o)];
    switch (id) {
      case 168: { const t = await equip(this.mons(o), '효과를 지울 몬스터'); if (t) t.fx = []; break; }
      case 169: await equip(this.mons(p), '장착할 몬스터'); break;
      case 170: {
        for (const q of [p, o]) { const x = [...this.pl[q].hand, ...this.pl[q].deck].find(c => c.t === 'D' && c.lv <= 1 && !EXTRA.has(c.id)); if (x) await this.summon(q, x); }
        for (const m of this.mons(p).filter(x => x.t === 'D')) if (m.age > 0 && this.megaTarget(p, m)) await this.megaEvolve(p, m);
        break;
      }
      case 171: { const t = await equip(this.mons(p), '장착할 몬스터'); if (t) t.atk = t.id === 4 ? 5000 : t.atk + 2000; break; }
      case 172: {
        for (let k = 0; k < 2; k++) {
          if (this.freeSlot(p) < 0) break;
          const t = await this.pick(p, P.hand.filter(x => !x.item && x.id !== 19 && !this.cannotNormal(p, x)), '제물 없이 소환', { own: true, optional: true });
          if (!t) break; await this.summon(p, t);
        }
        break;
      }
      case 173: {
        for (const q of [p, o]) for (const n of [1, 24]) {
          const there = this.mons(q).find(m => m.id === n);
          if (there) { if (!await this.megaEvolve(q, there)) await this.evolve(q, there); }
          else { const x = [...this.pl[q].hand, ...this.pl[q].deck].find(c => c.id === n); if (x) await this.summon(q, x); }
        }
        break;
      }
      case 174: { const a = await own('전부 공격할 내 몬스터', this.mons(p)); if (a) for (const m of this.targets(p, 'item')) await this.hurt(m, a.atk, { by: 'item', p }); break; }
      case 176: { const a = await own('공격력 5000이 될 몬스터', this.mons(p)); if (a) { a.turnAtk = a.turnAtk ?? a.atk; a.atk = 5000; } break; }
      case 177: O.skip++; break;
      case 178: { const m = await own('진화할 몬스터', this.mons(p).filter(x => EVOLVE[x.id])); if (m) await this.evolve(p, m); break; }
      case 179: { const t = await this.pick(p, both().filter(m => this.affectable(m, 'item')), '신관으로 바꿀 몬스터'); if (t) transform(t, 99); break; }
      case 180: { const x = await own('묘지에서 가져올 카드', P.grave.filter(y => y !== it)); if (x) { this.detach(x); P.hand.push(x); } break; }
      case 181: for (const m of both()) await this.destroy(m, { by: 'item', p }); break;
      case 183: { const x = await this.pick(p, O.hand, '가져올 카드'); if (x) { this.detach(x); P.hand.push(x); } break; }
      case 184: { const m = await own('메가진화할 몬스터', this.mons(p).filter(x => this.megaTarget(p, x))); if (m) await this.megaEvolve(p, m); break; }
      case 185: { const t = await this.pick(p, both().filter(m => this.affectable(m, 'item')), '감염시킬 몬스터'); if (t) { transform(t, 15); t.age = 0; } break; }
      case 186: case 197: {
        const t = await this.pick(p, this.targets(p, 'item').filter(m => id === 197 || m.t === 'N'), '가져올 몬스터');
        const s = this.freeSlot(p);
        if (t && s >= 0) { O.mon[O.mon.indexOf(t)] = null; P.mon[s] = t; this.log(`${t.name}을(를) 가져왔다`); }
        break;
      }
      case 187: this.discard(O.hand[rand(O.hand.length)], o); break;
      case 188: { const t = await equip(this.mons(p), '장착할 몬스터'); if (t) t.atk += 799; break; }
      case 190: { const t = await this.pick(p, this.mons(o).concat(this.mons(p)).filter(m => this.affectable(m, 'item')), '가면을 씌울 몬스터'); if (t) await this.destroy(t, { by: 'item', p }); break; }
      case 191: { const x = O.hand[rand(O.hand.length)]; this.detach(x); P.hand.push(x); break; }
      case 193: { const x = await own('묘지로 보낼 카드', [...P.hand, ...this.mons(p)]); if (x) this.discard(x, p); break; }
      case 194: {
        for (let k = 0; k < 2; k++) { const d = await own('버릴 카드', P.hand); if (d) this.discard(d, p); }
        for (const m of this.mons(o)) await this.destroy(m, { by: 'item', p }); break;
      }
      case 195: { const x = await own('LV 0으로 만들 몬스터', P.hand.filter(y => !y.item)); if (x) x.freeCost = true; break; }
      case 196: {
        const g = await this.choose(p, ['몬스터', '아이템'], '덱 맨 위 카드는?'); const top = P.deck[P.deck.length - 1];
        if (top && !!top.item === (g === 1)) { [P.mon, O.mon] = [O.mon, P.mon]; this.log('대역전! 필드 교환'); }
        else { P.life = 1; this.log('틀렸다… 라이프 1'); }
        break;
      }
      case 198: {
        const names = [...new Set([...this.mons(o), ...O.hand, ...O.deck].filter(x => !x.item).map(x => x.name))].slice(0, 12);
        if (names.length) { const k = await this.choose(p, names, '금지할 몬스터'); O.banNames.push(names[k]); for (const m of this.mons(o).filter(x => x.name === names[k])) { m.stone = true; } keep = true; const s = P.items.findIndex(x => !x); if (s >= 0) P.items[s] = it; else keep = false; }
        break;
      }
      case 199: {
        const b = this.mons(p).find(m => m.id === 84); this.toGrave(b, p);
        for (let k = 0; k < 3; k++) { const l = [...this.mons(o), ...O.hand]; if (l.length) this.toGrave(l[rand(l.length)], o); }
        break;
      }
      case 200: { const t = await this.pick(p, this.mons(p), '체력을 채울 몬스터', { own: true }); if (t) t.hp = t.max; break; }
      case 201: {
        for (const m of this.mons(o).filter(x => [95, 126, 127, 92].includes(x.id))) this.toGrave(m, o, true);
        const r = P.grave.find(x => x.id === 95); if (r) await this.summon(p, r, { pos: 'def' }); break;
      }
      case 202: { const t = await this.pick(p, both().filter(m => this.affectable(m, 'item')), '르미엘로 바꿀 몬스터'); if (t) transform(t, 88); break; }
      case 206: { const x = await own('되살릴 내 몬스터', P.grave.filter(y => !y.item)); if (x) await this.summon(p, x); break; }
      case 204: { const a = await own('넘길 내 카드', P.hand); if (a) { const b = O.hand[rand(O.hand.length)]; this.detach(a); this.detach(b); P.hand.push(b); O.hand.push(a); } break; }
    }
    done(); this.check();
  }

  // ───── 턴 ─────
  start() { for (const P of this.pl) { for (let k = 0; k < 5 && P.deck.length; k++) P.hand.push(P.deck.pop()); } this.check(); return this.beginTurn(); }
  async beginTurn() {
    if (this.over) return;
    this.turn++;
    const p = this.cur, P = this.pl[p];
    P.summoned = false;
    this.log(`── ${this.turn}턴 : ${p + 1}P ──`);
    await this.fx('turn', { p });
    await this.drawShow(p, 1);
    if (this.over) return;
    for (const j of [...P.later]) {
      if (--j.n > 0) continue;
      this.pull(P.later, j);
      if (j.what === 'revive' && (P.grave.includes(j.card) || P.extra.includes(j.card))) await this.summon(p, j.card);
      if (j.what === 'invul' && this.ownerOf(j.card) === p) j.card.invul = 999;
      if (j.what === 'die' && this.ownerOf(j.card) === p) { j.card.invul = 0; await this.destroy(j.card, {}); }
      if (j.what === 'doom') for (const m of this.mons(1 - p)) await this.destroy(m, { by: 'effect', p, force: true });
    }
    for (const c of this.mons(p)) {
      if (this.ownerOf(c) !== p || this.over) continue;
      c.used = 0; c.moved = false; c.extraAtk = 0; delete c.negLeft; c.age++;
      if (c.invul > 0 && c.invul < 900) c.invul--;
      if (c.stone) continue;
      if (has(c, 1)) { c.atk += 400; c.hp += 400; c.max += 400; }
      if (has(c, 3)) c.atk = Math.max(c.atk, Math.min(5000, c.atk + 200));
      if (has(c, 24)) { c.atk += 500; c.hp += 500; c.max += 500; if (c.age >= 5) { c.atk = c.hp = c.max = 5000; } }
      if (has(c, 23) && c.age === 1) { c.atk = c.hp = c.max = 5000; }
      if (has(c, 53) && c.age === 2) { c.atk = c.hp = c.max = 5000; }
      if (has(c, 62, 64)) { c.hp = Math.min(5000, c.hp + 1000); c.max = Math.max(c.max, c.hp); }
      if (c.id === 8 && c.raged && !c.invul) { this.devolve(p, c); continue; }
      if (has(c, 8) && c.age === 5) { c.raged = true; c.invul = 3; this.log('메가 찐따몬 폭력모드!'); }
      if (has(c, 28) && c.age === 3) { c.atk = c.hp = c.max = 5000; this.log('힘찐순 각성!'); }
      if (has(c, 14) && c.pos === 'def' && c.age >= 10) { c.invul = 999; this.log('완전생물 무적!'); }
      if ((has(c, 15) && c.age >= 3) || (has(c, 48) && c.age >= 1)) { this.log(`${c.name} 수명이 다했다`); this.toGrave(c, p); continue; }
      if (has(c, 24) && c.hp >= 5000 && this.megaTarget(p, c)) { await this.megaEvolve(p, c); continue; }
      if (has(c, 9)) await this.io.show(p, this.pl[1 - p].hand, '미라이: 상대 패');
      if (has(c, 12)) { let n = this.mons(p).filter(m => m.name === '해골 토큰').length; if (n < 2) await this.token(p, 13, '해골 토큰', 100, 100); }
      if (has(c, 98) && c.age % 2 === 0) await this.token(p, 15, '데좀 토큰', 800, 1);
      if (has(c, 40, 45, 100)) { const x = makeCard(c.id); Object.assign(x, { name: c.name, token: true }); if (this.freeSlot(p) >= 0) await this.summon(p, x, { trigger: false }); }
      if (has(c, 157)) await this.token(p, 100, '쫄뱀 토큰', 100, 100);
    }
    for (const c of this.mons(p)) if (c.bleed > 0) { c.bleed--; await this.hurt(c, 500, {}); }
    this.check();
  }
  async endTurn() {
    if (this.over) return;
    for (const c of this.mons(this.cur)) {
      if (c.para > 0) c.para--;
      if (c.turnAtk !== undefined) { c.atk = c.turnAtk; delete c.turnAtk; }
    }
    const o = 1 - this.cur;
    if (this.pl[o].skip > 0) { this.pl[o].skip--; this.log(`${o + 1}P 턴을 건너뛴다`); }
    else this.cur = o;
    await this.beginTurn();
  }
  async directBarrage(p, c) {
    if (!this.canAttack(p, c)) return;
    c.used = this.attackCount(p, c); this.life(1 - p, 1000); this.log('애로우몬 화살 10발!');
  }
}

// ───── 덱 만들기 ─────
const POOL = Object.values(DB).filter(c => !TROPHY.has(c.id));
function randomStarter() {
  const own = {};
  const take = (list, n) => { const bag = shuffle(list.filter(c => !BIG4.includes(c.id) && ![194, 197, 181, 180, 174].includes(c.id)).flatMap(c => Array(copyLimit(c)).fill(c.id))); for (const id of bag.slice(0, n)) own[id] = (own[id] || 0) + 1; };
  take(POOL.filter(c => !c.item && c.lv === 0 && !EXTRA.has(c.id)), 25);
  take(POOL.filter(c => c.item), 10);
  return own;
}
const EXTRA_MAX = 7;
// 엑스트라 후보 중 이 덱에서 실제로 낼 수 있는 것을 강한 순서로 최대 7장
function pickExtra(main, cands, tribe) {
  const have = new Set(main), ok = [];
  for (let again = true; again;) {
    again = false;
    for (const id of cands) {
      if (ok.includes(id)) continue;
      if ((FUSION[id] && FUSION[id].every(m => have.has(m))) || Object.entries(MEGA).some(([b, up]) => up === id && have.has(+b))) { ok.push(id); have.add(id); again = true; }
    }
  }
  const score = id => (DB[id].t === tribe ? 1e6 : 0) + DB[id].lv * 1e4 + DB[id].atk;
  return ok.sort((a, b) => score(b) - score(a)).slice(0, EXTRA_MAX);
}
function trimExtra(deck) {
  const main = deck.filter(id => !EXTRA.has(id)), ex = deck.filter(id => EXTRA.has(id));
  if (ex.length <= EXTRA_MAX) return deck;
  const best = pickExtra(main, ex);
  return [...main, ...best, ...ex.filter(id => !best.includes(id))].slice(0, main.length + EXTRA_MAX);
}
// tribe를 주면 그 종족 몬스터와 전용 아이템부터 채우고, 모자란 자리만 다른 카드로
function autoDeck(own, tribe) {
  const bag = [], extra = [];
  for (const [id, n] of Object.entries(own)) {
    const c = DB[id]; if (!c || TROPHY.has(c.id) || !n) continue;
    if (EXTRA.has(c.id)) { extra.push(c.id); continue; }
    for (let k = 0; k < Math.min(n, copyLimit(c)); k++) bag.push(c);
  }
  shuffle(bag);
  const power = c => c.atk + c.hp / 2 + (c.text.includes('“') ? 0 : 600);
  const special = new Set(tribe && typeof ITEMS_BY !== 'undefined' ? ITEMS_BY[tribe] || [] : []);
  const kin = tribe ? bag.filter(c => !c.item && c.t === tribe).length : 0; // 가진 그 종족 몬스터 장수
  const items = bag.filter(c => c.item).sort((a, b) => special.has(b.id) - special.has(a.id)).slice(0, kin && kin <= 30 ? Math.min(10, 35 - kin) : 10);
  const mons = bag.filter(c => !c.item).sort((a, b) => power(b) - power(a));
  // 레벨 균형: 제물 필요한 카드는 제한
  const pick = [], used = new Set(), cap = { 0: 99, 1: 8, 2: 4, 3: 2, 4: 1, 5: 1 }, cnt = {};
  const fill = (match, limit) => mons.forEach((c, i) => {
    if (used.has(i) || pick.length >= 35 - items.length || !match(c) || (limit && (cnt[c.lv] || 0) >= cap[c.lv])) return;
    used.add(i); pick.push(c); cnt[c.lv] = (cnt[c.lv] || 0) + 1;
  });
  // 종족을 골랐으면 그 종족은 레벨과 상관없이 전부. 30장이 넘으면 다 못 넣으니 레벨을 맞춰 고름
  if (tribe) { if (kin > 30) fill(c => c.t === tribe, true); fill(c => c.t === tribe, false); }
  fill(() => true, true);
  fill(() => true, false);
  const main = [...pick, ...items].map(c => c.id);
  return main.concat(pickExtra(main, extra, tribe));
}
function randomDeck(maxLv) {
  const own = {};
  for (const c of POOL) if (EXTRA.has(c.id) ? c.lv <= maxLv : c.item || c.lv <= maxLv) own[c.id] = copyLimit(c);
  const bag = shuffle(Object.entries(own).flatMap(([id, n]) => Array(n).fill(+id)));
  const sub = {};
  const lvCap = maxLv === 0 ? { 0: 25 } : { 0: 13, 1: 8, 2: 3, 3: 1 };
  const cnt = {}; let items = 0;
  for (const id of bag) {
    const c = DB[id]; if (EXTRA.has(id)) continue;
    if (c.item) { if (items < 10) { items++; sub[id] = (sub[id] || 0) + 1; } }
    else if ((cnt[c.lv] || 0) < (lvCap[c.lv] || 0)) { cnt[c.lv] = (cnt[c.lv] || 0) + 1; sub[id] = (sub[id] || 0) + 1; }
  }
  // 덱에 재료가 있는 융합/메가만 엑스트라로
  const d = autoDeck(sub).filter(id => !EXTRA.has(id));
  const cands = [...new Set([...Object.keys(own).map(Number).filter(id => EXTRA.has(id)), ...(maxLv > 0 ? Object.values(MEGA) : [])])];
  return d.concat(pickExtra(d, cands));
}

// ───── 컴퓨터 ─────
function aiPick(g, me, list, opt) {
  const val = c => (c.item ? 1500 : c.atk + c.hp);
  const mine = list.every(c => g.pl[me].mon.includes(c) || g.pl[me].hand.includes(c));
  const sorted = [...list].sort((a, b) => val(a) - val(b));
  const giving = opt.give;
  return mine && giving ? sorted[0] : sorted[sorted.length - 1];
}
async function aiTurn(g, p, pause) {
  const o = 1 - p, P = g.pl[p];
  const val = c => c.atk + c.hp;
  const step = async () => { await pause(); return !g.over && g.cur === p; };
  for (const f of g.fusionOptions(p)) { if (g.materials(p, f)) { await g.fuse(p, f); if (!await step()) return; } }
  // 특수소환
  for (const c of [...P.hand]) if (!c.item && P.hand.includes(c) && g.specialCond(p, c) && ![146, 147, 148, 153].includes(c.id)) { await g.special(p, c); if (!await step()) return; }
  // 일반소환
  if (!P.summoned) {
    const cands = P.hand.filter(c => !c.item && !g.cannotNormal(p, c) && g.canPay(p, c) && !g.banned(p, c)).sort((a, b) => val(b) - val(a));
    for (const c of cands) {
      const n = g.cost(c);
      const lowest = g.tributable(p).sort((a, b) => val(a) - val(b)).slice(0, n);
      if (n && lowest.reduce((s, x) => s + val(x), 0) >= val(c) * 1.2) continue;
      const strongest = Math.max(0, ...g.mons(o).map(m => m.atk));
      await g.normalSummon(p, c, c.atk >= strongest || c.atk > c.hp ? 'atk' : 'def');
      if (!await step()) return; break;
    }
  }
  // 아이템
  for (const it of [...P.hand].filter(c => c.item)) {
    if (!P.hand.includes(it)) continue;
    if (REACTIVE.has(it.id)) { g.setItem(p, it); continue; }
    if (P.items.includes(it)) continue;
    if ([193, 196, 204].includes(it.id) || !g.itemUsable(p, it)) continue;
    if (it.id === 181 && g.mons(p).length >= g.mons(o).length) continue;
    if (it.id === 190 && !g.mons(o).length) continue;
    if ([179, 185, 202].includes(it.id) && !g.mons(o).some(m => val(m) > 3000)) continue;
    await g.useItem(p, it); if (!await step()) return;
  }
  // 표시 바꾸기
  for (const m of g.mons(p)) if (m.pos === 'def' && m.age > 0 && m.atk >= Math.max(0, ...g.mons(o).map(x => x.atk))) m.pos = 'atk';
  // 공격
  for (const m of g.mons(p)) {
    while (g.pl[p].mon.includes(m) && g.canAttack(p, m)) {
      const enemies = g.mons(o);
      if (!enemies.length) await g.attack(p, m, null);
      else {
        const good = enemies.filter(t => m.atk >= t.hp && (t.pos === 'def' || t.atk < m.hp)).sort((a, b) => val(b) - val(a))[0]
          || enemies.filter(t => m.atk >= t.hp).sort((a, b) => val(b) - val(a))[0]
          || enemies.filter(t => t.pos === 'def' || t.atk < m.hp).sort((a, b) => a.hp - b.hp)[0];
        if (!good) break;
        await g.attack(p, m, good);
      }
      if (!await step()) return;
    }
  }
}
if (typeof module !== 'undefined') module.exports = { DB, Game, randomStarter, autoDeck, randomDeck, aiPick, aiTurn, EXTRA, TROPHY, EXTRA_MAX, copyLimit, seedRng, makeCard, resetUid: () => { UID = 0; } };
