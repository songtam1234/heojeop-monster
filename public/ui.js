const app = document.getElementById('app');
const stage = document.getElementById('stage');
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) e[k] = v; else if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter(k => k !== null && k !== false && k !== undefined));
  return e;
};
const SPOT = {"0":[0,0,0],"1":[0,1,0],"2":[0,2,0],"3":[0,3,0],"4":[0,4,0],"5":[0,5,0],"6":[0,6,0],"7":[0,0,1],"8":[0,1,1],"9":[0,2,1],"10":[0,3,1],"11":[0,4,1],"12":[0,5,1],"13":[0,6,1],"14":[0,0,2],"15":[0,1,2],"16":[0,2,2],"17":[0,3,2],"18":[0,4,2],"19":[0,5,2],"20":[0,6,2],"21":[0,0,3],"22":[0,1,3],"23":[0,2,3],"24":[0,3,3],"25":[0,4,3],"26":[0,5,3],"27":[0,6,3],"28":[0,0,4],"29":[0,1,4],"30":[0,2,4],"31":[0,3,4],"32":[0,4,4],"33":[0,5,4],"34":[0,6,4],"35":[1,0,0],"36":[1,1,0],"37":[1,2,0],"38":[1,3,0],"39":[1,4,0],"40":[1,5,0],"41":[1,6,0],"42":[1,0,1],"43":[1,1,1],"44":[1,2,1],"45":[1,3,1],"46":[1,4,1],"47":[1,5,1],"48":[1,6,1],"49":[1,0,2],"50":[1,1,2],"51":[1,2,2],"52":[1,3,2],"53":[1,4,2],"54":[1,5,2],"56":[1,6,2],"57":[1,0,3],"58":[1,1,3],"59":[1,2,3],"60":[1,3,3],"61":[1,4,3],"62":[1,5,3],"63":[1,6,3],"64":[1,0,4],"65":[1,1,4],"66":[1,2,4],"67":[1,3,4],"68":[1,4,4],"69":[1,5,4],"70":[1,6,4],"71":[2,0,0],"72":[2,1,0],"73":[2,2,0],"74":[2,3,0],"75":[2,4,0],"76":[2,5,0],"77":[2,6,0],"78":[2,0,1],"79":[2,1,1],"80":[2,2,1],"81":[2,3,1],"82":[2,4,1],"83":[2,5,1],"84":[2,6,1],"85":[2,0,2],"86":[2,1,2],"87":[2,2,2],"88":[2,3,2],"89":[2,4,2],"90":[2,5,2],"91":[2,6,2],"92":[2,0,3],"93":[2,1,3],"94":[2,2,3],"95":[2,3,3],"96":[2,4,3],"97":[2,5,3],"98":[2,6,3],"99":[2,0,4],"100":[2,1,4],"101":[2,2,4],"102":[2,3,4],"103":[2,4,4],"104":[2,5,4],"105":[2,6,4],"106":[3,0,0],"107":[3,1,0],"108":[3,2,0],"109":[3,3,0],"110":[3,4,0],"111":[3,5,0],"112":[3,6,0],"113":[3,0,1],"114":[3,1,1],"115":[3,2,1],"116":[3,3,1],"117":[3,4,1],"118":[3,5,1],"119":[3,6,1],"120":[3,0,2],"121":[3,1,2],"122":[3,2,2],"123":[3,3,2],"124":[3,4,2],"125":[3,5,2],"126":[3,6,2],"127":[3,0,3],"128":[3,1,3],"129":[3,2,3],"130":[3,3,3],"131":[3,4,3],"132":[3,5,3],"133":[3,6,3],"134":[3,0,4],"135":[3,1,4],"136":[3,2,4],"137":[3,3,4],"138":[3,4,4],"139":[3,5,4],"140":[3,6,4],"141":[4,0,0],"142":[4,1,0],"143":[4,2,0],"144":[4,3,0],"145":[4,4,0],"146":[4,5,0],"147":[4,6,0],"148":[4,0,1],"149":[4,1,1],"150":[4,2,1],"151":[4,3,1],"152":[4,4,1],"153":[4,5,1],"154":[4,6,1],"155":[4,0,2],"156":[4,1,2],"157":[4,2,2],"158":[4,3,2],"159":[4,4,2],"160":[4,5,2],"161":[4,6,2],"162":[4,0,3],"163":[4,1,3],"164":[4,2,3],"165":[4,3,3],"166":[4,4,3],"167":[4,5,3],"168":[4,6,3],"169":[4,0,4],"170":[4,1,4],"171":[4,2,4],"172":[4,3,4],"173":[4,4,4],"174":[4,5,4],"175":[4,6,4],"176":[5,0,0],"177":[5,1,0],"178":[5,2,0],"179":[5,3,0],"180":[5,4,0],"181":[5,5,0],"182":[5,6,0],"183":[5,0,1],"184":[5,1,1],"185":[5,2,1],"186":[5,3,1],"187":[5,4,1],"188":[5,5,1],"189":[5,6,1],"190":[5,0,2],"191":[5,1,2],"192":[5,2,2],"193":[5,3,2],"194":[5,4,2],"195":[5,5,2],"196":[5,6,2],"197":[5,0,3],"198":[5,1,3],"199":[5,2,3],"200":[5,3,3],"201":[5,4,3],"202":[5,5,3],"203":[5,6,3],"204":[5,0,4],"205":[5,1,4],"206":[5,2,4]};
const img = (id, cls) => {
  const [s, x, y] = SPOT[id] || SPOT[0];
  return el('div', { class: 'c' + (cls ? ' ' + cls : ''), role: 'img', 'aria-label': DB[id] ? DB[id].name : '카드 뒷면', style: `background-image:url(sheet${s}.jpg);background-position:${x / 6 * 100}% ${y / 4 * 100}%` });
};
const art = id => {
  const [s, x, y] = SPOT[id] || SPOT[0];
  return el('div', { class: 'art', role: 'img', 'aria-label': DB[id].name, style: `background-image:url(sheet${s}.jpg);background-position:${(x * 372 + 25) / (2604 - 322) * 100}% ${(y * 520 + 75) / (2600 - 256) * 100}%` });
};
const btn = (label, fn, cls = '', disabled = false) => { const b = el('button', { class: cls, onclick: () => { SFX.play('tap'); fn(); } }, label); b.disabled = disabled; return b; };

// ───── 저장 ─────
const KEY = 'heojeop-save-v1';
let save = null;
try { save = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
const DECK_MAX = 8;
function fixSave() {
  if (!save || !save.own) save = { own: randomStarter(), tickets: 3, wins: 0, losses: 0 };
  // 덱 여러 개. 예전 저장(덱 1개)은 첫 번째 덱으로 옮김
  if (!save.decks || !save.decks.length) { save.decks = [{ name: '덱 1', cards: save.deck && save.deck.length ? trimExtra(save.deck) : null }]; save.active = 0; }
  delete save.deck;
  if (!save.decks[save.active]) save.active = 0;
  save.myth = save.myth || 0; save.itemUses = save.itemUses || 0; save.wins = save.wins || 0; save.losses = save.losses || 0; save.tickets = save.tickets || 0;
  if (!Array.isArray(save.rewards)) save.rewards = [];
}
fixSave();
// 저장: 이 기기(localStorage)에 바로, 로그인 중이면 서버에도 (잠깐 모아서)
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} if (typeof Online !== 'undefined') Online.queueSave(); };
store();
const myDeck = () => {
  const d = save.decks[save.active].cards;
  return d && d.filter(id => !EXTRA.has(id)).length >= 20 ? d : autoDeck(save.own);
};

// ───── 화면 맞춤: 844×390 가로 무대를 화면에 맞춤 (세로로 들면 돌려서 표시) ─────
function fit() {
  if (document.activeElement && (document.activeElement.id === 'cardq' || document.activeElement.classList.contains('field'))) return; // 키보드가 올라와도 화면 크기는 그대로
  const w = innerWidth, h = innerHeight, turn = h > w;
  const k = turn ? Math.min(h / 844, w / 390) : Math.min(w / 844, h / 390);
  stage.style.transform = `translate(-50%,-50%) ${turn ? 'rotate(90deg) ' : ''}scale(${k})`;
}
addEventListener('resize', fit); fit();

const box = (x, y, w, h, cls = '', ...kids) => el('div', { class: cls, style: `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px` }, ...kids);
const put = (node, x, y, w, h) => { node.style.position = 'absolute'; node.style.left = x + 'px'; node.style.top = y + 'px'; if (w) node.style.width = w + 'px'; if (h) node.style.height = h + 'px'; return node; };
const pic = (src, alt, cls = '') => el('img', { src, alt, class: cls, draggable: 'false' });
const ICONS = {
  duel: '<path d="M5 3l11 11M19 3L8 14M5 19l4-4M19 19l-4-4M7 13l4 4M17 13l-4 4"/>',
  deck: '<rect x="8" y="4" width="9" height="14" rx="1.5"/><path d="M6 6L3 7l3 12 4-1M19 6l2 1-3 12-3-1"/>',
  solo: '<path d="M3 5c4-1 7 0 9 2 2-2 5-3 9-2v13c-4-1-7 0-9 2-2-2-5-3-9-2zM12 7v13"/>',
  shop: '<path d="M7 3h10l2 4-1 14H6L5 7zM5 7h14M12 11l1.2 2.6 2.8.4-2 2 .5 2.8-2.5-1.4-2.5 1.4.5-2.8-2-2 2.8-.4z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2"/>',
  log: '<path d="M7 4h10v16H7zM10 9h4M10 13h4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  back: '<path d="M14 5l-7 7 7 7"/>',
};
const icon = (name, s = 26) => { const e = el('span', { class: 'ic' }); e.innerHTML = `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`; return e; };

function overlay(...kids) {
  const o = el('div', { class: 'ov' }, el('div', { class: 'box', role: 'dialog' }, ...kids));
  stage.append(o); return o;
}
const closeOv = o => { o.classList.add('out'); setTimeout(() => o.remove(), 150); };
const modal = build => new Promise(res => { const o = overlay(); build(o.firstChild, v => { closeOv(o); res(v); }, o); });
const confirmBox = (q, yes = '응', no = '아니') => modal((b, d) => b.append(el('h3', {}, q), el('div', { class: 'bar' }, btn(no, () => d(false)), btn(yes, () => d(true), 'main'))));
const alertBox = q => modal((b, d) => b.append(el('h3', {}, q), el('div', { class: 'bar' }, btn('확인', () => d(), 'main'))));
const kindOf = d => d.item ? '아이템' : d.text.includes('“') ? '일반 몬스터' : '효과 몬스터';
const textOf = d => d.text;
function detail(c, onField) {
  const d = DB[c.id], s = c.uid ? status(c) : '';
  const stat = d.item ? '아이템' : `${kindOf(d)} · LV ${c.lv ?? d.lv} · 공격 ${c.atk ?? d.atk} / 체력 ${c.hp ?? d.hp}`;
  modal((b, done) => {
    b.classList.add('wide');
    b.append(el('div', { class: 'two' }, img(c.id, 'big'),
      el('div', { class: 'col' }, el('h3', {}, d.name), el('p', {}, stat + (onField ? ` · ${c.pos === 'atk' ? '공격' : '수비'}표시` : '') + (s ? ' · ' + s : '')),
        el('div', { class: 'desc' }, textOf(d)), btn('닫기', () => done(), 'main'))));
  });
}
const soundBtns = () => {
  const a = btn('', () => { SFX.toggle(); sync(); }), m = btn('', () => { SFX.toggleMusic(); sync(); });
  const sync = () => { a.textContent = `효과음 ${SFX.isOn() ? '켜짐' : '꺼짐'}`; m.textContent = `배경음 ${SFX.musicOn() ? '켜짐' : '꺼짐'}`; };
  const v = btn('', () => { calm = !calm; stage.classList.toggle('calm', calm); try { localStorage.setItem('heojeop-motion', calm ? 'off' : 'on'); } catch (e) {} sync2(); });
  const sync2 = () => { v.textContent = `움직임 ${calm ? '꺼짐' : '켜짐'}`; };
  sync(); sync2(); return el('div', { class: 'bar wrap' }, a, m, v);
};
const header = title => [
  put(el('button', { class: 'round back', 'aria-label': '메뉴로 돌아가기', onclick: () => { SFX.play('tap'); menu(); } }, icon('back')), 8, 2, 44, 44),
  box(62, 9, 220, 30, 'title', title),
];
const ticketChips = x => [box(x, 8, 134, 32, 'chip', el('span', { style: 'color:#ffd36b' }, '신화 뽑기권'), el('span', {}, String(save.myth))), box(x + 140, 8, 134, 32, 'chip', el('span', { style: 'color:#7be6ff' }, '뽑기권'), el('span', {}, String(save.tickets)))];
let lastScreen = '';
const screen = (cls, ...kids) => { const fresh = lastScreen !== cls; lastScreen = cls; app.replaceChildren(el('div', { class: 'screen ' + cls + (fresh ? ' enter' : '') }, ...kids)); };
// 무대 좌표 (화면이 돌아가 있어도 맞음)
function spot(node) {
  let x = 0, y = 0, n = node;
  while (n && n !== stage) { x += n.offsetLeft; y += n.offsetTop; const par = n.offsetParent; for (let q = n.parentElement; q && q !== par; q = q.parentElement) { x -= q.scrollLeft; y -= q.scrollTop; } if (par && par !== stage) { x -= par.scrollLeft; y -= par.scrollTop; } n = par; }
  return { x, y, w: node.offsetWidth, h: node.offsetHeight };
}
function fly(id, from, to, ms = 380) {
  if (calm) return Promise.resolve();
  const g = el('div', { class: 'flyer', style: `left:${from.x}px;top:${from.y}px;width:${from.w}px` }, img(id));
  document.getElementById('fxl').append(g);
  const a = g.animate([{ transform: 'none' }, { transform: `translate(${(to.x - from.x) / 2}px,${(to.y - from.y) / 2 - 36}px) scale(${(1 + to.w / from.w) / 2 * 1.12}) rotate(-7deg)`, offset: .45 }, { transform: `translate(${to.x - from.x}px,${to.y - from.y}px) scale(${to.w / from.w})` }], { duration: ms, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'both' });
  return new Promise(r => setTimeout(() => { a.cancel(); g.remove(); r(); }, ms));
}

// ───── 로딩 ─────
function loading() {
  const files = [...Array.from({ length: 6 }, (_, i) => `sheet${i}.jpg`), 'god_red.jpg', 'god_gold.jpg', 'god_blue.jpg', ...TRIBE_PACKS.map(p => `pack_${p[0]}.jpg`)];
  const fill = el('div', { class: 'fill' }), pct = el('span', {}, '0%');
  const start = put(el('button', { class: 'startbtn', onclick: () => { SFX.unlock(); SFX.play('turn'); Online.enter(); } }, '화면을 눌러 시작'), 322, 298, 200, 44);
  start.hidden = true;
  const back = el('div', { class: 'loadcard' });
  screen('load', back, box(0, 218, 844, 66, 'logo', '허접몬스터'), start, box(122, 356, 600, 6, 'track', fill), box(122, 366, 600, 18, 'pct', el('span', {}, '카드 불러오는 중'), pct));
  let n = 0;
  const step = () => {
    n++; const v = Math.round(n / files.length * 100); fill.style.width = v + '%'; pct.textContent = v + '%';
    if (n === 1) back.replaceChildren(img(0));
    if (n === files.length) start.hidden = false;
  };
  for (const f of files) { const i = new Image(); i.onload = i.onerror = step; i.src = f; }
}

// ───── 메뉴 ─────
let G = null, mode = null, viewer = 0, busy = false, logs = [], gameNo = 0, sel = null, aiming = null, known = new Set(), notice = 0;
function reset() {
  slotAsk = null;
  stage.querySelectorAll('.drawlayer, .cinema').forEach(n => n.remove());
  G = null; gameNo++; sel = aiming = null; SFX.music(false); seedRng(null);
  stage.querySelectorAll('.ov,.tut').forEach(o => o.remove()); document.getElementById('fxl').replaceChildren();
}
function rules() {
  const list = ['덱 20~35장 (융합·메가 카드는 따로 최대 7장). 처음 패 5장, 매 턴 1장 드로우', '일반소환은 턴에 1번. LV 수만큼 제물 필요 (토큰은 제물 불가)', '라이프 8000. 선공 첫 턴은 공격 불가', '공격력만큼 상대 체력이 깎이고 0이면 파괴. 대미지는 남는다', '공격표시 몬스터는 맞으면 반격. 파괴되고 남은 대미지는 주인 라이프로', '수비표시는 공격·반격 없음, 파괴돼도 라이프 피해 없음', '아이템은 바로 쓰거나 덮어 둘 수 있다. 덮은 카드는 눌러서 발동', '같은 카드: LV0 3장, LV1~2 2장, LV3 이상 1장, 아이템 3장', '4Big 4장이 패에 모두 모이면 승리', '뽑아야 하는데 덱에 카드가 없으면 패배', '팩에서는 덱에 넣을 수 있는 장수까지만 나온다 (4Big은 1장)'];
  modal((b, done) => { b.classList.add('wide'); b.append(el('h3', {}, '규칙'), el('ul', { class: 'desc' }, list.map(t => el('li', {}, t))), btn('닫기', () => done(), 'main')); });
}
function settings() {
  modal((b, done) => b.append(el('h3', {}, '설정'), soundBtns(), btn('규칙 보기', () => { done(); rules(); }), el('p', { class: 'sub' }, '컴퓨터 대전: 이기면 뽑기권 2장 (약 14%로 신화 뽑기권 1장), 지면 1장'), Online.accountRow(done), btn('닫기', () => done(), 'main')));
}
function duelMenu() {
  modal((b, done) => b.append(el('h3', {}, '어떤 듀얼?'),
    btn('온라인 대전 (진짜 사람과!)', () => { done(); Online.lobby(); }, 'main'),
    btn('컴퓨터와 대전', () => { done(); begin('ai'); }),
    btn('둘이서: 내 카드 수준끼리', () => { done(); begin('two0'); }),
    btn('둘이서: 전체 카드 랜덤 덱', () => { done(); begin('twoAll'); }),
    btn('닫기', () => done())));
}
// 프로필을 누르면 나오는 비밀번호 칸 (주인용 뽑기권 채우기)
function secret() {
  let typed = '';
  modal((b, done) => {
    const view = el('h2', {}, '····');
    const key = n => btn(n, () => {
      SFX.play('tap'); typed += n; view.textContent = '●'.repeat(typed.length).padEnd(4, '·');
      if (typed.length < 4) return;
      done();
      if (typed !== '1204') return alertBox('틀렸어');
      save.tickets = Math.max(save.tickets, 1000); save.myth = Math.max(save.myth, 500); store();
      SFX.play('rare'); menu(); alertBox('뽑기권 1000장, 신화 뽑기권 500장 지급!');
    });
    b.append(el('h3', {}, '비밀번호'), view, el('div', { class: 'keys' }, [...'1234567890'].map(key)), btn('닫기', () => done()));
  });
}
const NOTICES = [['새 카드 팩', '종족별 팩 10종 출시'], ['신화 팩', '삼환신이 잠들어 있다'], ['4Big', '네 조각을 모으면 즉시 승리']];
function menu() {
  reset();
  const [t, d] = NOTICES[notice % 3];
  const shard = (src, x, y, w, h, alt) => put(el('div', { class: 'shard' }, pic(src, alt)), x, y, w, h);
  const round = (x, key, label, fn) => put(el('button', { class: 'rbtn', onclick: () => { SFX.play('tap'); fn(); } }, el('span', {}, icon(key, 32)), el('b', {}, label)), x, 284, 70, 96);
  const turnNotice = k => { notice = (notice + k + 3) % 3; menu(); };
  screen('home', el('div', { class: 'wedge' }),
    shard('god_red.jpg', 420, 70, 176, 232, '오시리스'), shard('god_blue.jpg', 660, 82, 160, 222, '오베리스크'), shard('god_gold.jpg', 528, 102, 200, 250, '라'),
    put(el('button', { class: 'profile', onclick: () => { SFX.play('tap'); secret(); } }, img(0), el('div', {}, el('b', {}, Online.name() || '듀얼리스트'), el('span', {}, Online.profileLine()))), 14, 10, 306, 62),
    box(14, 82, 306, 126, 'notice',
      btn('‹', () => turnNotice(-1), 'arrow'),
      el('button', { class: 'ntext', onclick: () => { SFX.play('tap'); shop(); } }, el('b', {}, t), el('span', {}, d)),
      btn('›', () => turnNotice(1), 'arrow')),
    box(14, 218, 306, 56, 'mission', el('b', {}, 'MISSION'), el('div', {}, el('span', {}, `컴퓨터 대전에서 아이템 발동 (${save.itemUses}/2)`), el('span', { style: 'color:#ffd36b' }, '뽑기권 +1'))),
    round(16, 'duel', '듀얼', duelMenu), round(94, 'deck', '덱', collection), round(172, 'solo', '튜토리얼', tutorial), round(250, 'shop', '뽑기', () => shop()),
    ...ticketChips(500),
    put(el('button', { class: 'sq', 'aria-label': '설정', onclick: () => { SFX.play('tap'); settings(); } }, icon('menu')), 786, 8, 44, 44),
    put(btn('허접몬스터', duelMenu, 'brand'), 628, 310, 200, 64));
}

// ───── 뽑기 ─────
const packName = key => key === 'myth' ? '신화' : TRIBE_PACKS.find(p => p[0] === key)[1];
function shop(scrollTop = 0) {
  reset();
  const list = el('div', { class: 'shoplist' },
    el('button', { class: 'myth', onclick: () => { SFX.play('tap'); packInfo('myth'); } },
      el('span', { class: 'col' }, el('small', {}, '한정 특별 팩'), el('b', {}, '신화 팩'), el('span', {}, '신화 10종 각 5% · 꽝(허접몬) 50%')),
      el('span', { class: 'thumbs' }, [140, 149, 163].map(id => img(id))),
      el('span', { class: 'price' }, '1장 · 신화 뽑기권 1')),
    el('div', { class: 'packs' }, TRIBE_PACKS.map(([k, name, col]) => el('button', { class: 'pack', style: `background:${col}`, onclick: () => { SFX.play('tap'); packInfo(k); } },
      el('b', {}, name + ' 팩'), el('span', {}, pic(`pack_${k}.jpg`, name + ' 대표 그림')), el('small', {}, '5장 · 뽑기권 1')))));
  const tab = (x, label, to) => put(btn(label, () => { list.scrollTo({ top: to(), behavior: 'smooth' }); }, 'tab'), x, 52, 190, 44);
  screen('shop', ...header('카드 뽑기'), ...ticketChips(556), tab(124, '신화 팩', () => 0), tab(327, '종족 팩', () => 166), put(list, 14, 104, 816, 286));
  list.scrollTop = scrollTop;
}
function packInfo(key) {
  const have = key === 'myth' ? save.myth : save.tickets;
  const live = new Map(liveTable(key, save.own)), out = soldOut(key, save.own);
  const table = packTable(key).map(([id, w]) => [id, live.get(id) || 0, w]).sort((a, b) => a[2] - b[2]);
  modal((b, done) => {
    b.classList.add('wide');
    b.append(el('h3', {}, `${packName(key)} 팩 · 카드별 확률`),
      el('div', { class: 'grid six' }, table.map(([id, w]) => el('button', { class: 'cell' + (w ? '' : ' off'), onclick: () => detail({ id }) }, img(id), el('span', { class: 'n' }, w ? `${+w.toFixed(1)}%` : '다 모음')))),
      el('div', { class: 'bar' }, btn('닫기', () => done()), btn(out ? '이 팩은 다 모았어' : have ? `뜯기 (${key === 'myth' ? '신화 ' : ''}뽑기권 1)` : '뽑기권이 없어', () => { done(); openPack(key); }, 'main', out || !have)));
  });
}
function openPack(key) {
  if (key === 'myth' ? !save.myth : !save.tickets) return;
  const ids = drawPack(key, save.own);
  if (!ids.length) return;
  if (key === 'myth') save.myth--; else save.tickets--;
  const fresh = ids.map((id, i) => !save.own[id] && ids.indexOf(id) === i);
  for (const id of ids) if (!maxed(save.own, id)) save.own[id] = (save.own[id] || 0) + 1;
  store();
  const myth = key === 'myth';
  const root = el('div', { class: 'screen open enter' });
  lastScreen = 'open'; app.replaceChildren(root);
  const hint = t => box(222, 306, 400, 24, 'hint', t);
  const art_ = myth ? 'god_gold.jpg' : `pack_${key}.jpg`;
  const nap = ms => new Promise(r => setTimeout(r, calm ? 30 : ms));
  const move = (node, frames, ms, opt = {}) => node.animate(frames, { duration: calm ? 1 : ms, easing: 'cubic-bezier(.25,.8,.3,1)', fill: 'both', ...opt });
  let torn = false;
  const tearIt = async () => {
    if (torn) return; torn = true;
    const live = () => root.isConnected;
    root.querySelector('.hint').remove();
    // 1) 흔들리며 힘이 모임
    SFX.play('charge'); pack.style.animation = 'none';
    const shakes = Array.from({ length: 17 }, (_, i) => ({ transform: `translateX(${(i % 2 ? 1 : -1) * i * .55}px) rotate(${(i % 2 ? 1 : -1) * i * .22}deg) scale(${1 + i * .006})`, filter: `brightness(${1 + i * .045})` }));
    move(pack, shakes, 760, { easing: 'ease-in' });
    await nap(760); if (!live()) return;
    // 2) 윗부분이 뜯겨 날아감
    SFX.play('tear'); sparks(422, 54, 26);
    const top = put(el('div', { class: 'torn' }), 337, 24, 170, 34); root.append(top);
    move(top, [{ transform: 'none', opacity: 1 }, { transform: 'translate(190px,-90px) rotate(38deg)', opacity: 0 }], 520);
    pack.classList.add('cut');
    const glow = put(el('div', { class: 'mouth' }), 342, 40, 160, 30); root.append(glow);
    move(glow, [{ opacity: 0, transform: 'scaleX(.2)' }, { opacity: 1, transform: 'scaleX(1.15)' }, { opacity: 0, transform: 'scaleX(1.5)' }], 650);
    await nap(330); if (!live()) return;
    // 3) 팩은 아래로 빠지고 카드가 솟아 펼쳐짐
    const n = ids.length, W = n === 1 ? 184 : 136, H = n === 1 ? 257 : 190, Y = n === 1 ? 24 : 56;
    move(pack, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(360px) rotate(5deg)', opacity: 0 }], 600, { easing: 'cubic-bezier(.5,0,.8,.4)' });
    const flipped = ids.map(() => false);
    let shown = 0, allBtn = null;
    const slots = ids.map((id, i) => {
      const x = n === 1 ? 330 : 354 + (i - (n - 1) / 2) * 156;
      const rare = isRare(key, id);
      const c = put(el('button', { class: 'back' + (rare ? ' rare' : ''), 'aria-label': `${i + 1}번 카드 뒤집기`, onclick: () => flip(i) }, img(0)), x, Y, W, H);
      c.style.pointerEvents = 'none';
      root.append(c);
      const dx = 422 - (x + W / 2), dy = 175 - (Y + H / 2), tilt = (i - (n - 1) / 2) * 9;
      move(c, [{ transform: `translate(${dx}px,${dy + 130}px) scale(.45)`, opacity: 0 }, { transform: `translate(${dx}px,${dy - 20}px) scale(.8) rotate(${tilt}deg)`, opacity: 1, offset: .45 }, { transform: 'none', opacity: 1 }], 720, { delay: i * 130, fill: 'backwards' });
      setTimeout(() => { if (!live()) return; SFX.play('whoosh'); c.style.pointerEvents = ''; }, i * 130 + 380);
      return { b: c, x, rare, id };
    });
    await nap(720 + (n - 1) * 130); if (!live()) return;
    pack.remove();
    const tip = hint(n === 1 ? '카드를 눌러 뒤집어' : '카드를 하나씩 눌러 뒤집어'); root.append(tip);
    if (n > 1 && !flipped.every(Boolean)) {
      allBtn = put(btn('모두 뒤집기', async () => { allBtn.disabled = true; for (let i = 0; i < n; i++) if (!flipped[i]) { const p = flip(i); if (slots[i].rare) await p; else await nap(220); } }), 347, 338, 150, 44);
      root.append(allBtn);
    }
    // 4) 뒤집기: 희귀 카드는 뜸을 들임
    async function flip(i) {
      if (flipped[i] || !live()) return;
      flipped[i] = true;
      const s = slots[i], dud = myth && s.id === DUD, big = s.rare || (myth && !dud);
      const cx = s.x + W / 2, cy = Y + H / 2;
      if (myth) {
        const dim = el('div', { class: 'dim' }); root.prepend(dim); SFX.play('charge');
        await move(s.b, Array.from({ length: 24 }, (_, k) => ({ transform: `translate(${(k % 2 ? 1 : -1) * k * .35}px,${-k * .5}px) scale(${1 + k * .006})`, filter: `brightness(${1 + k * .05})` })), 1350, { easing: 'ease-in' }).finished;
        dim.remove();
      } else if (big) {
        SFX.play('charge');
        await move(s.b, Array.from({ length: 14 }, (_, k) => ({ transform: `translate(${(k % 2 ? 1 : -1) * k * .4}px,${-k}px) scale(${1 + k * .007})`, filter: `brightness(${1 + k * .06}) drop-shadow(0 0 ${k * 2}px #ffd84a)` })), 700, { easing: 'ease-in' }).finished;
      }
      if (!live()) return;
      SFX.play('flip');
      await move(s.b, [{ transform: 'translateY(-14px) scale(1.06) rotateY(0deg)' }, { transform: 'translateY(-22px) scale(1.1) rotateY(90deg)' }], 170, { easing: 'ease-in' }).finished;
      if (!live()) return;
      const face = put(el('button', { class: 'face' + (s.rare ? ' rare' : ''), onclick: () => detail({ id: s.id }) }, img(s.id)), s.x, Y, W, H);
      s.b.replaceWith(face);
      move(face, [{ transform: 'translateY(-22px) scale(1.1) rotateY(-90deg)' }, { transform: 'translateY(-10px) scale(1.07) rotateY(0deg)', offset: .5 }, { transform: 'none' }], 460, { easing: 'ease-out' });
      if (big) { SFX.play('rare'); sparks(cx, cy, 34); const ring = put(el('div', { class: 'burst' }), cx - 60, cy - 60, 120, 120); root.append(ring); move(ring, [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(3)', opacity: 0 }], 620); setTimeout(() => ring.remove(), 700); }
      if (myth && !dud) { SFX.play('boss'); root.prepend(el('div', { class: 'rays' })); const white = el('div', { class: 'white' }); root.append(white); setTimeout(() => white.remove(), 900); }
      await nap(260); if (!live()) return;
      root.append(box(s.x - 8, Y + H + 6, W + 16, 22, 'cname rise' + (s.rare ? ' gold' : ''), (fresh[i] ? 'NEW ' : '') + (dud ? '꽝… ' : s.rare ? '★ ' : '') + DB[s.id].name));
      if (++shown === n) {
        tip.remove(); if (allBtn) allBtn.remove();
        const can = myth ? save.myth : save.tickets;
        root.append(put(btn(`한 번 더 (${can})`, () => openPack(key), 'main rise', !can || soldOut(key, save.own)), 262, 338, 150, 44), put(btn('뽑기 화면으로', () => shop(), 'rise'), 432, 338, 150, 44));
      }
    }
  };
  const pack = put(el('button', { class: 'sealed' + (myth ? ' mythic' : ''), 'aria-label': `${packName(key)} 팩 뜯기`, onclick: tearIt },
    el('i', {}), el('small', {}, '여기를 뜯기'), pic(art_, packName(key)), el('b', {}, packName(key)), el('small', {}, `카드 ${ids.length}장`)), 337, 24, 170, 290);
  if (!myth) pack.style.background = `linear-gradient(160deg,${TRIBE_PACKS.find(p => p[0] === key)[2]},#14102c)`;
  root.append(pack, box(222, 344, 400, 24, 'hint', '팩을 눌러 뜯어'));
}

// ───── 게임 안 키보드 (폰은 기본 키보드가 게임처럼 눕지 않아서) ─────
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
const PAIRS = { ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ', ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' };
const joined = (a, b) => Object.keys(PAIRS).find(k => PAIRS[k] === a + b);
// 글자를 낱자로 풀기
const jamo = s => [...s].map(ch => {
  const n = ch.charCodeAt(0) - 0xAC00;
  const parts = n >= 0 && n < 11172 ? [CHO[Math.floor(n / 588)], JUNG[Math.floor(n / 28) % 21], JONG[n % 28]] : [ch];
  return parts.map(p => PAIRS[p] || p).join('');
}).join('');
// 낱자를 글자로 모으기
function hangul(keys) {
  let out = '', c = '', v = '', f = '';
  const flush = () => {
    out += c && v ? String.fromCharCode(0xAC00 + CHO.indexOf(c) * 588 + JUNG.indexOf(v) * 28 + JONG.indexOf(f)) : c + v;
    c = v = f = '';
  };
  for (const k of keys) {
    if (JUNG.includes(k)) {
      if (f) { // 받침이 다음 글자의 첫소리로 넘어감
        const two = PAIRS[f], next = two ? two[1] : f;
        f = two ? two[0] : ''; flush(); c = next; v = k;
      } else if (v) { const j = joined(v, k); if (j) v = j; else { flush(); v = k; } }
      else v = k;
    } else if (CHO.includes(k)) {
      if (c && v && !f && JONG.includes(k)) f = k;
      else if (f && joined(f, k)) f = joined(f, k);
      else { flush(); c = k; }
    } else { flush(); out += k; }
  }
  flush();
  return out;
}
function keyboard(value, onChange, onClose) {
  let eng = false, shift = false;
  const wrap = box(8, 52, 536, 330, 'kb');
  const set = v => { value = v.slice(0, 20); onChange(value); draw(); };
  const type = k => { shift = false; set(hangul([...jamo(value), k])); };
  const key = (label, fn, cls = '', grow = 1) => { const b = btn(label, fn, 'key ' + cls); if (grow !== 1) b.style.flexGrow = grow; return b; };
  function draw() {
    const rows = eng ? ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL-', 'ZXCVBNM()']
      : ['1234567890', shift ? 'ㅃㅉㄸㄲㅆㅛㅕㅑㅒㅖ' : 'ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ', 'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ', 'ㅋㅌㅊㅍㅠㅜㅡ'];
    wrap.replaceChildren(
      el('div', { class: 'kbtop' }, el('div', { class: 'kbtext' }, value || el('i', {}, '카드 이름')), key('지우기', () => set('')), key('확인', () => { wrap.remove(); onClose(); }, 'main')),
      ...rows.map((r, i) => el('div', { class: 'kbrow' },
        i === 3 && !eng ? key('쌍자음', () => { shift = !shift; draw(); }, shift ? 'main' : '', 1.5) : '',
        [...r].map(k => key(k, () => type(k))),
        i === 3 ? key('⌫', () => set(hangul([...jamo(value)].slice(0, -1))), '', 1.5) : '')),
      el('div', { class: 'kbrow' }, key(eng ? '한글' : 'ABC', () => { eng = !eng; shift = false; draw(); }, '', 2), key('띄어쓰기', () => set(value + ' '), '', 5)));
  }
  draw();
  return wrap;
}

// ───── 덱 편집 ─────
function collection() {
  reset();
  const slotNo = save.active, mineDeck = save.decks[slotNo];
  let deck = [...(mineDeck.cards || autoDeck(save.own))], tab = 'all', pickId = null, query = '', lv = null;
  const norm = s => jamo(s.replace(/\s/g, '')).toLowerCase(); // 낱자로 비교해서 치는 중에도 보임
  const shows = id => (tab === 'all' || (tab === 'e' ? EXTRA.has(id) : tab === 'i' ? DB[id].item : !EXTRA.has(id) && kindOf(DB[id]) === (tab === 'n' ? '일반 몬스터' : '효과 몬스터')))
    && (lv === null || (!DB[id].item && (lv === 3 ? DB[id].lv >= 3 : DB[id].lv === lv)))
    && norm(DB[id].name).includes(norm(query));
  const refilter = () => { mine.scrollTop = 0; draw(); };
  // 글자 입력칸은 돌아가는 무대 밖(화면 맨 위)에 띄운다
  function search() {
    SFX.play('tap');
    // 터치 기기는 게임 안 키보드, 컴퓨터는 원래 입력칸
    if (matchMedia('(pointer: coarse)').matches) {
      if (!app.querySelector('.kb')) app.querySelector('.screen').append(keyboard(query, v => { query = v; refilter(); }, () => {}));
      return;
    }
    const input = el('input', { id: 'cardq', type: 'search', placeholder: '카드 이름', autocomplete: 'off', enterkeyhint: 'search' });
    input.value = query;
    input.addEventListener('input', () => { query = input.value; refilter(); });
    const close = () => { input.blur(); wrap.remove(); fit(); };
    input.addEventListener('keydown', e => { if (e.key === 'Enter') close(); });
    const wrap = el('div', { class: 'searchwrap', onclick: e => { if (e.target === wrap) close(); } },
      el('div', { class: 'searchbar' }, input, btn('지우기', () => { query = input.value = ''; refilter(); input.focus(); }), btn('확인', close, 'main')));
    document.body.append(wrap); input.focus();
  }
  const ids = () => Object.keys(save.own).map(Number).filter(id => !TROPHY.has(id)).sort((a, b) => (DB[a].item - DB[b].item) || a - b);
  const count = id => deck.filter(x => x === id).length;
  const max = id => EXTRA.has(id) ? 1 : Math.min(save.own[id], copyLimit(DB[id]));
  const mains = () => deck.filter(id => !EXTRA.has(id));
  const canAdd = id => count(id) < max(id) && (EXTRA.has(id) ? deck.length - mains().length < EXTRA_MAX : mains().length < 35);
  const opened = [...deck].sort().join();
  const dirty = () => [...deck].sort().join() !== opened;
  // 고른 덱이 듀얼에서 쓰는 덱
  const goDeck = async i => {
    if (dirty() && !await confirmBox('저장 안 한 변경은 사라져. 넘어갈까?', '넘어가기', '취소')) return;
    save.active = i; store(); collection();
  };
  function deckList() {
    modal((b, done) => {
      b.classList.add('wide');
      b.append(el('h3', {}, '내 덱 (고른 덱으로 듀얼해)'),
        el('div', { class: 'decklist' }, save.decks.map((d, i) => btn(`${i === slotNo ? '✔ ' : ''}${d.name} · ${d.cards ? d.cards.filter(id => !EXTRA.has(id)).length : '자동'}장`,
          () => { done(); if (i !== slotNo) goDeck(i); }, i === slotNo ? 'main' : ''))),
        el('div', { class: 'bar' },
          btn('이 덱 삭제', async () => {
            done();
            if (!await confirmBox(`「${mineDeck.name}」을 삭제할까?`, '삭제', '취소')) return;
            save.decks.splice(slotNo, 1); save.active = 0; store(); collection();
          }, 'red', save.decks.length < 2),
          btn('+ 새 덱', async () => {
            done();
            if (dirty() && !await confirmBox('저장 안 한 변경은 사라져. 넘어갈까?', '넘어가기', '취소')) return;
            let n = 1; while (save.decks.some(d => d.name === `덱 ${n}`)) n++;
            save.decks.push({ name: `덱 ${n}`, cards: [] }); save.active = save.decks.length - 1; store(); collection();
          }, '', save.decks.length >= DECK_MAX),
          btn('닫기', () => done())));
    });
  }
  function autoMenu() {
    modal((b, done) => {
      b.classList.add('wide');
      const make = key => { done(); dealAll(autoDeck(save.own, key)); };
      b.append(el('h3', {}, '어떤 덱을 자동으로 만들까?'),
        el('div', { class: 'tribes' }, btn('종족 상관없이', () => make(), 'main'), TRIBE_PACKS.map(([k, name]) => {
          const n = Object.keys(save.own).reduce((s, id) => s + (DB[id] && !DB[id].item && !EXTRA.has(+id) && DB[id].t === k ? Math.min(save.own[id], copyLimit(DB[id])) : 0), 0);
          return btn(`${name} (${n})`, () => make(k), '', !n);
        })),
        el('p', { class: 'sub' }, '괄호는 가진 몬스터 수. 모자란 자리는 다른 종족으로 채워.'), btn('닫기', () => done()));
    });
  }
  pickId = deck[0] ?? ids()[0];
  const head = el('div', { class: 'counts' }), side = el('div', { class: 'panel detail' }), slots = el('div', { class: 'panel slots' }), tabs = el('div', { class: 'tabs' }), finder = el('div', { class: 'tabs' }), levels = el('div', { class: 'tabs' }), mine = el('div', { class: 'mine' });
  let working = false;
  const choose = id => { SFX.play('tap'); const other = pickId !== id; pickId = id; draw(); if (other && !calm) side.animate([{ opacity: .2, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' }); };
  const slotOf = id => [...slots.querySelectorAll(`[data-id="${id}"]`)].pop();
  const reveal = node => { const top = node.offsetTop, bottom = top + node.offsetHeight; if (top < slots.scrollTop) slots.scrollTop = top - 6; else if (bottom > slots.scrollTop + slots.clientHeight) slots.scrollTop = bottom - slots.clientHeight + 6; };
  // 모아 둔 카드에서 덱 칸으로 날아감
  async function add() {
    if (!canAdd(pickId)) return;
    const id = pickId, src = mine.querySelector(`[data-id="${id}"] .c`) || side.querySelector('.bigpick .c'), from = spot(src);
    SFX.play('whoosh'); deck.push(id); draw();
    const dest = slotOf(id); reveal(dest); dest.style.visibility = 'hidden';
    await fly(id, from, spot(dest));
    const now = slotOf(id); if (now) { now.style.visibility = ''; if (!calm) now.animate([{ transform: 'scale(1.35)', filter: 'brightness(2)' }, { transform: 'none', filter: 'none' }], { duration: 260 }); }
    SFX.play('tap');
  }
  async function remove() {
    const id = pickId, i = deck.indexOf(id); if (i < 0) return;
    const src = slotOf(id); reveal(src); const from = spot(src);
    SFX.play('whoosh'); deck.splice(i, 1); draw();
    const back = mine.querySelector(`[data-id="${id}"] .c`) || side.querySelector('.bigpick .c');
    await fly(id, from, spot(back));
  }
  async function dealAll(next) {
    if (working) return; working = true;
    if (!calm && deck.length) { slots.classList.add('wipe'); await new Promise(r => setTimeout(r, 220)); slots.classList.remove('wipe'); }
    deck = next; draw(); slots.scrollTop = 0; deal(); working = false;
  }
  function deal() {
    if (calm) return;
    slots.querySelectorAll('button.slot').forEach((n, i) => n.animate([{ opacity: 0, transform: 'translate(60px,-24px) rotate(12deg) scale(1.4)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: Math.min(i, 40) * 22, easing: 'ease-out', fill: 'backwards' }));
    SFX.play('draw');
  }
  function draw() {
    const m = mains(), ex = deck.filter(id => EXTRA.has(id));
    head.replaceChildren(el('b', {}, `${m.length} / 35`), el('span', {}, `몬스터 ${m.filter(id => !DB[id].item).length}`), el('span', { style: 'color:#6dffa8' }, `아이템 ${m.filter(id => DB[id].item).length}`), el('span', { style: 'color:#c9a4ff' }, `엑스트라 ${ex.length}/${EXTRA_MAX}`));
    const d = DB[pickId];
    side.replaceChildren(el('button', { class: 'bigpick', 'aria-label': '카드 자세히', onclick: () => detail({ id: pickId }) }, img(pickId)),
      el('b', {}, d.name), el('small', {}, d.item ? '아이템' : `${kindOf(d).slice(0, 2)} · LV${d.lv} · ${d.atk}/${d.hp}`), el('small', { style: 'color:#ffd36b' }, `덱에 ${count(pickId)} / ${max(pickId)}장`),
      el('div', { class: 'bar' },
        btn('빼기', remove, 'red', !count(pickId)),
        btn('넣기', add, 'main', !canAdd(pickId))));
    const order = (a, b) => (DB[a].item - DB[b].item) || a - b;
    const slot = id => el('button', { class: 'slot', 'data-id': id, 'aria-label': DB[id].name, onclick: () => choose(id) }, img(id));
    const empty = () => el('div', { class: 'slot' });
    const sorted = [...m].sort(order), extras = [...ex].sort(order);
    const keep = slots.scrollTop;
    slots.replaceChildren(
      ...Array.from({ length: Math.max(35, sorted.length) }, (_, i) => sorted[i] === undefined ? empty() : slot(sorted[i])),
      el('div', { class: 'exhead' }, `▼ 엑스트라 덱 ${extras.length}/${EXTRA_MAX}장 (융합·메가진화)`),
      ...Array.from({ length: Math.max(7, extras.length) }, (_, i) => extras[i] === undefined ? empty() : slot(extras[i])));
    slots.scrollTop = keep;
    tabs.replaceChildren(...[['all', '전체'], ['n', '일반'], ['f', '효과'], ['i', '아이템'], ['e', '엑스']].map(([k, label]) => btn(label, () => { tab = k; mine.scrollTop = 0; draw(); }, 'tab' + (tab === k ? ' on' : ''))));
    const top = mine.scrollTop;
    finder.replaceChildren(btn(query ? `🔍 ${query}` : '🔍 이름 검색', search, 'tab find' + (query ? ' on' : '')),
      ...(query ? [btn('✕', () => { query = ''; refilter(); }, 'tab clear')] : []));
    levels.replaceChildren(...[[null, '레벨 전체'], [0, '★0'], [1, '★1'], [2, '★2'], [3, '★3+']].map(([k, label]) => btn(label, () => { lv = k; refilter(); }, 'tab' + (lv === k ? ' on' : ''))));
    const found = ids().filter(shows);
    mine.replaceChildren(...(found.length ? found.map(id =>
      el('button', { class: 'cell' + (pickId === id ? ' on' : ''), 'data-id': id, 'aria-label': DB[id].name, onclick: () => choose(id) }, img(id), el('span', { class: 'n' }, `${count(id)}/${max(id)}`)))
      : [el('p', { class: 'none' }, '맞는 카드가 없어')]));
    mine.scrollTop = top;
  }
  screen('deck', ...header('덱 편집'), put(btn(`${mineDeck.name} ▾`, deckList), 164, 4, 82, 40), put(head, 250, 8, 340, 32),
    put(btn('비우기', () => dealAll([])), 594, 4, 76, 40), put(btn('자동', autoMenu), 676, 4, 76, 40),
    put(btn('저장', async () => {
      if (mains().length < 20) return alertBox('덱은 최소 20장이어야 해');
      mineDeck.cards = [...deck]; store(); SFX.play('item'); toast('덱을 저장했어');
      if (!calm) slots.animate([{ filter: 'brightness(2.2)' }, { filter: 'none' }], { duration: 450 });
      setTimeout(() => { if (slots.isConnected) menu(); }, 650);
    }, 'main'), 758, 4, 78, 40),
    put(side, 8, 52, 150, 330), put(slots, 166, 52, 376, 330), box(550, 52, 286, 330, 'panel right', finder, tabs, levels, mine));
  draw(); deal();
}

// ───── 대전 흐름 ─────
const two = () => mode === 'two0' || mode === 'twoAll';
const pname = p => mode === 'net' ? (p === viewer ? '나' : Online.oppName()) : two() ? `${p + 1}P` : (p === 0 ? '나' : '컴퓨터');
const passScreen = (p, why) => modal((b, done, o) => { o.classList.add('solid'); b.append(el('h2', {}, `${p + 1}P에게 넘겨줘`), el('p', { class: 'sub' }, why), btn(`${p + 1}P 준비 완료`, () => done(), 'main')); });
async function asPlayer(p, fn) {
  if (!two() || p === viewer) return fn();
  const back = viewer;
  await passScreen(p, '선택할 게 있어'); viewer = p; known = new Set(G.pl[p].hand.map(c => c.uid)); render();
  const r = await fn();
  await passScreen(back, '원래 차례로'); viewer = back; known = new Set(G.pl[back].hand.map(c => c.uid)); render();
  return r;
}
// 고르는 창: 「필드 보기」로 잠깐 치울 수 있음
function choiceBox(build) {
  return modal((b, done, o) => {
    b.classList.add('wide'); build(b, done);
    const peek = btn('필드 보기', () => { const on = o.classList.toggle('peek'); peek.textContent = on ? '선택 창 열기' : '필드 보기'; }, 'peekbtn');
    o.append(peek);
  });
}
function makeIO(no) {
  const alive = () => no === gameNo;
  const never = () => new Promise(() => {});
  const isAI = p => mode === 'ai' && p === 1;
  const guard = fn => (...a) => alive() ? fn(...a) : never();
  // 온라인: 상대가 고르는 건 서버를 거쳐 도착하고, 내가 고른 건 상대에게 보낸다
  const remote = p => mode === 'net' && p !== viewer;
  const mine = promise => mode === 'net' ? promise.then(v => { Online.sendAns(v); return v; }) : promise;
  return {
    log: s => { if (alive()) { logs.push(s.replace(/1P/g, pname(0)).replace(/2P/g, pname(1))); render(); toast(logs[logs.length - 1]); } },
    pick: guard((p, list, q, opt) => {
      if (isAI(p)) return Promise.resolve(aiPick(G, p, list, { give: /제물|버릴|넘길|보낼/.test(q) }));
      if (remote(p)) return Online.answer().then(v => v < 0 ? null : list[v]);
      const ask = asPlayer(p, () => { render(); return choiceBox((b, done) => b.append(el('h3', {}, q), el('div', { class: 'grid six' }, list.map(c => {
        const hidden = G.pl[1 - p].hand.includes(c) && !/가져올/.test(q);
        const own = G.ownerOf(c);
        return el('button', { class: 'cell', onclick: () => done(c) }, img(hidden ? 0 : c.id), own >= 0 ? el('span', { class: 'n' }, `${own === p ? '내' : '상대'} ${c.atk}/${c.hp}`) : null);
      })), opt && opt.optional ? btn('그만', () => done(null)) : '')); });
      return mode === 'net' ? ask.then(c => { Online.sendAns(c ? list.indexOf(c) : -1); return c; }) : ask;
    }),
    confirm: guard((p, q) => isAI(p) ? Promise.resolve(true) : remote(p) ? Online.answer().then(v => !!v) : mine(asPlayer(p, () => choiceBox((b, done) => b.append(el('h3', {}, q), el('div', { class: 'bar' }, btn('아니', () => done(false)), btn('응', () => done(true), 'main'))))))),
    choose: guard((p, labels, q) => isAI(p) ? Promise.resolve(Math.floor(Math.random() * labels.length)) : remote(p) ? Online.answer() : mine(asPlayer(p, () => choiceBox((b, done) => b.append(el('h3', {}, q), el('div', { class: 'bar wrap' }, labels.map((l, i) => btn(l, () => done(i))))))))),
    slot: guard((p, free, opt) => isAI(p) ? Promise.resolve(null) : remote(p) ? Online.answer() : mine(asPlayer(p, () => new Promise(r => {
      slotAsk = { p, free, card: opt.card, cancel: opt.cancel, done: v => { slotAsk = null; SFX.play('tap'); render(); r(v); } };
      render();
    })))),
    fx: (name, d) => alive() ? FX[name](d) : never(),
    show: guard((p, cards, title) => isAI(p) || remote(p) || !cards.length ? Promise.resolve() : asPlayer(p, () => choiceBox((b, done) => b.append(el('h3', {}, title), el('div', { class: 'grid six' }, cards.map(c => el('div', { class: 'cell' }, img(c.id)))), btn('확인', () => done(), 'main'))))),
  };
}
async function begin(m) {
  reset(); mode = m; viewer = 0; logs = []; busy = true; known = new Set(); const no = gameNo;
  SFX.unlock(); SFX.music(true);
  const maxLv = Math.max(0, ...Object.keys(save.own).map(id => DB[id].item ? 0 : Math.min(DB[id].lv, 3)));
  let decks;
  if (m === 'ai') decks = [myDeck(), randomDeck(maxLv)];
  else if (m === 'two0') decks = [randomDeck(maxLv), randomDeck(maxLv)];
  else decks = [randomDeck(5), randomDeck(5)];
  G = new Game(decks, makeIO(no));
  render();
  if (two()) await passScreen(0, '1P 선공');
  try { await G.start(); } catch (e) { console.error(e); }
  if (no !== gameNo) return;
  busy = false; render();
}
async function act(fn, a) {
  if (busy || !G || G.over) return;
  const no = gameNo; busy = true; sel = aiming = placing = null; render();
  if (mode === 'net' && a) Online.sendAct(a); // 내가 한 행동은 상대 화면에서도 똑같이 실행된다
  try { await fn(); } catch (e) { console.error(e); if (no === gameNo) toast('처리 중 오류가 났어. 계속 진행할게.'); }
  if (no !== gameNo) return;
  busy = false; render();
  if (mode === 'net') Online.kick(); // 상대 차례면 상대의 행동을 기다린다
}
// 온라인: 상대가 보낸 행동을 내 화면에서 그대로 실행
const cardByUid = u => { for (const P of G.pl) for (const z of [P.hand, P.mon, P.items, P.extra, P.deck, P.grave, P.banish]) { const c = z.find(x => x && x.uid === u); if (c) return c; } return null; };
function netReplay(a) {
  const op = 1 - viewer, c = a.u != null ? cardByUid(a.u) : null;
  if (a.t !== 'en' && !c) throw new Error('desync: no card ' + a.u);
  switch (a.t) {
    case 'sum': return G.normalSummon(op, c, a.pos);
    case 'sp': return G.special(op, c);
    case 'fu': return G.fuse(op, c);
    case 'at': return G.attack(op, c, a.v == null ? null : cardByUid(a.v));
    case 'ba': return G.directBarrage(op, c);
    case 'ps': c.pos = c.pos === 'atk' ? 'def' : 'atk'; c.moved = true; return;
    case 'me': return G.megaEvolve(op, c);
    case 'it': return G.useItem(op, c);
    case 'si': SFX.play('flip'); return G.setItem(op, c, a.s);
    case 'sk': G.discard(c, op); G.pl[1 - op].skip++; return;
    case 'en': return G.endTurn();
  }
  throw new Error('desync: unknown action ' + a.t);
}
async function beginNet(m) {
  reset(); mode = 'net'; viewer = m.seat; logs = []; busy = true; known = new Set(); const no = gameNo;
  SFX.unlock(); SFX.music(true);
  UID = 0; seedRng(m.seed); // 두 브라우저가 같은 시드·같은 번호로 시작
  G = new Game(m.decks, makeIO(no));
  render();
  toast(`${m.opp} 님과 대전 시작! ${m.seat === 0 ? '내가 선공' : '상대가 선공'}`);
  try { await G.start(); } catch (e) { console.error(e); }
  if (no !== gameNo) return;
  busy = false; render(); Online.kick();
}
const useItem = (p, it) => act(async () => {
  await G.useItem(p, it);
  if (mode === 'ai' && p === 0 && !G.pl[0].hand.includes(it)) {
    if (++save.itemUses >= 2) { save.itemUses = 0; save.tickets++; toast('미션 달성! 뽑기권 +1'); }
    store();
  }
}, { t: 'it', u: it.uid });
async function endTurn() {
  const no = gameNo;
  if (mode === 'net') { await act(() => G.endTurn(), { t: 'en' }); return; }
  await act(async () => {
    const before = G.cur;
    if (two()) {
      const next = G.pl[1 - before].skip > 0 ? before : 1 - before;
      if (next !== before) { await passScreen(next, '턴이 넘어갔어'); viewer = next; known = new Set(G.pl[next].hand.map(c => c.uid)); }
      await G.endTurn();
    } else {
      await G.endTurn();
      while (no === gameNo && !G.over && G.cur === 1) {
        await aiTurn(G, 1, () => new Promise(r => { render(); setTimeout(r, 800); }));
        if (no !== gameNo || G.over) return;
        await G.endTurn();
      }
    }
  });
}

// ───── 무대 좌표 ─────
const ROW = { oi: { y: 36, h: 40, w: 28, step: 74, zw: 66, zh: 46, zy: 34 }, om: { y: 92, h: 43, w: 31, step: 82, zw: 74, zh: 62, zy: 87 }, mm: { y: 170, h: 57, w: 41, step: 94, zw: 86, zh: 76, zy: 166 }, mi: { y: 251, h: 50, w: 36, step: 100, zw: 92, zh: 58, zy: 247 } };
const colX = (row, i, n = 5) => { const R = ROW[row]; const step = n > 5 ? R.step * 4.4 / (n - 1) : R.step; return 422 + (i - (n - 1) / 2) * step; };
const zoneCount = p => Math.max(5, G.zonesOf(p));
function posOf(uid) {
  if (!G) return null;
  for (const P of G.pl) {
    const row = P.i === viewer ? 'mm' : 'om';
    const i = P.mon.findIndex(c => c && c.uid === uid);
    if (i >= 0) { const R = ROW[row]; return { x: colX(row, i, zoneCount(P.i)), y: R.y + R.h / 2, w: R.w, h: R.h }; }
  }
  return null;
}
const lpPos = p => p === viewer ? { x: 72, y: 359, w: 40, h: 40 } : { x: 772, y: 31, w: 40, h: 40 };

// ───── 연출 ─────
const layer = document.getElementById('fxl');
// 화면 움직임: 게임 설정으로만 끔 (폰의 동작 줄이기 설정 때문에 연출이 통째로 사라지지 않게)
let calm = false; try { calm = localStorage.getItem('heojeop-motion') === 'off'; } catch (e) {}
stage.classList.toggle('calm', calm);
let skipper = null;
const wait = ms => new Promise(r => { const t = setTimeout(done, calm ? Math.min(ms, 250) : ms); function done() { clearTimeout(t); skipper = null; r(); } skipper = done; });
function spawn(node, frames, ms, opt = {}) {
  layer.append(node);
  node.animate(frames, { duration: ms, easing: 'ease-out', fill: 'both', ...opt });
  setTimeout(() => node.remove(), ms + 30);
  return node;
}
const at = (x, y, w, h) => `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px`;
const flash = (o = .8, ms = 250) => spawn(el('div', { class: 'flash' }), [{ opacity: o }, { opacity: 0 }], ms);
const shake = (power = 9) => {
  if (calm) return;
  app.animate([0, 1, -1, .7, -.7, .3, 0].map(k => ({ transform: `translate(${k * power}px,${-k * power / 2}px)` })), { duration: 320 });
};
function sparks(x, y, n = 14, color) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, d = 30 + Math.random() * 80;
    spawn(el('div', { class: 'spark', style: `left:${x}px;top:${y}px` + (color ? `;background:${color};box-shadow:0 0 8px ${color}` : '') }),
      [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 30}px) rotate(360deg) scale(.2)`, opacity: 0 }], 500);
  }
}
const number = (x, y, text) => spawn(el('div', { class: 'num', style: `left:${x - 40}px;top:${y - 22}px` }, text),
  [{ transform: 'scale(2.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .2 }, { transform: 'translateY(-8px)', opacity: 1, offset: .75 }, { transform: 'translateY(-40px)', opacity: 0 }], 900);
let toastNode = null;
function toast(text) {
  if (toastNode) toastNode.remove();
  toastNode = spawn(el('div', { class: 'toast' }, text), [{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .8 }, { opacity: 0 }], 1700);
}
async function cutin(id, label, ms) {
  const c = el('button', { class: 'cutin', 'aria-label': '연출 건너뛰기', onclick: () => { c.remove(); skipper && skipper(); } }, img(id), el('b', {}, label), el('small', {}, '누르면 넘어가'));
  spawn(c, [{ opacity: 0, transform: 'scale(1.4)' }, { opacity: 1, transform: 'scale(1)', offset: .18 }, { opacity: 1, offset: .85 }, { opacity: 0 }], ms);
  await wait(ms - 120); c.remove();
}
// 희귀 몬스터 전용 소환 연출 (cine.js에 그림이 있는 카드)
const cineStyle = el('style', {}); document.head.append(cineStyle);
cineStyle.textContent = Object.values(CINE).map(c => c.css).join('\n');
function cinema(id) {
  return new Promise(resolve => {
    const art_ = CINE[id], holder = el('div', { class: 'rh' }); holder.innerHTML = art_.svg;
    const node = el('button', { class: 'cinema', 'aria-label': '연출 건너뛰기', style: `--c:${art_.color}` },
      el('div', { class: 'cine-quake' }, holder), el('div', { class: 'cine-band' }, el('small', {}, `★ LV${DB[id].lv} · 신화`), el('b', {}, DB[id].name)),
      el('div', { class: 'cine-flash' }), el('small', { class: 'cine-skip' }, '누르면 넘어가'));
    const timers = [];
    let over = false;
    const end = () => { if (over) return; over = true; timers.forEach(clearTimeout); node.remove(); skipper = null; resolve(); };
    stage.append(node);
    SFX.play('charge');
    timers.push(setTimeout(() => SFX.play('whoosh'), 450), setTimeout(() => SFX.play('whoosh'), 750),
      setTimeout(() => SFX.play('dooong'), 1450), setTimeout(end, 4300), setTimeout(() => { node.onclick = end; }, 500));
  });
}
const FX = {
  async turn({ p }) {
    render(); SFX.play('turn');
    spawn(el('div', { class: 'banner' }, `${pname(p)} 턴`), [{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)', offset: .2 }, { transform: 'translateX(0)', offset: .8 }, { transform: 'translateX(100%)' }], 1000);
    await wait(900);
  },
  async summon({ c, mega }) {
    const boss = mega || (!c.token && c.lv >= 2);
    if (!calm && !c.token && CINE[c.id]) { await cinema(c.id); flash(); }
    else if (boss) { SFX.play('boss'); await cutin(c.id, mega ? `메가진화! ${c.name}` : c.name, 1500); flash(); } else SFX.play('summon');
    render();
    const r = posOf(c.uid); if (!r) return;
    spawn(el('div', { class: 'beam', style: `left:${r.x - 25}px;top:0;height:${r.y}px` }), [{ opacity: 0, transform: 'scaleX(.2)' }, { opacity: 1, transform: 'scaleX(1.4)' }, { opacity: 0, transform: 'scaleX(0)' }], 450);
    spawn(el('div', { class: 'ring', style: at(r.x, r.y, 60, 60) }), [{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(2.6)', opacity: 0 }], 550);
    spawn(el('div', { style: at(r.x, r.y, r.w, r.h) }, img(c.id)), [{ transform: 'translateY(-60px) scale(2.6)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1, offset: .55 }, { opacity: 0 }], 520);
    await wait(300); shake(boss ? 12 : 4); sparks(r.x, r.y, boss ? 28 : 10, '#52e0ff'); await wait(230);
  },
  async attack({ p, a, t }) {
    render();
    const from = posOf(a.uid), to = (t && posOf(t.uid)) || lpPos(1 - p);
    if (!from) return;
    SFX.play('attack');
    const dx = to.x - from.x, dy = to.y - from.y;
    spawn(el('div', { class: 'ghost', style: at(from.x, from.y, from.w, from.h) }, img(a.id)), [{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(0,${dy < 0 ? 18 : -18}px) scale(1.4)`, offset: .35 }, { transform: `translate(${dx}px,${dy}px) scale(1)`, offset: .75 }, { transform: `translate(${dx * .9}px,${dy * .9}px)`, opacity: 0 }], 520, { easing: 'ease-in' });
    await wait(390);
    SFX.play('hit'); flash(.45, 160); shake(t ? 8 : 15); sparks(to.x, to.y, 20);
    for (const deg of [35, -35]) spawn(el('div', { class: 'slash', style: at(to.x, to.y, 150, 7) }), [{ transform: `rotate(${deg}deg) scaleX(0)` }, { transform: `rotate(${deg}deg) scaleX(1.2)`, opacity: 1 }, { transform: `rotate(${deg}deg) scaleX(1.4)`, opacity: 0 }], 300);
    await wait(200);
  },
  async hit({ c, n }) {
    const r = posOf(c.uid); if (!r || n <= 0) return;
    number(r.x, r.y, `-${n}`); await wait(260);
  },
  async destroy({ c }) {
    const r = posOf(c.uid); if (!r) return;
    SFX.play('destroy');
    for (let i = 0; i < 9; i++) {
      const col = i % 3, row = Math.floor(i / 3);
      spawn(el('div', { style: at(r.x, r.y, r.w, r.h) + `;clip-path:inset(${row * 33.3}% ${(2 - col) * 33.3}% ${(2 - row) * 33.3}% ${col * 33.3}%)` }, img(c.id)),
        [{ transform: 'none', opacity: 1, filter: 'brightness(3)' }, { transform: `translate(${(col - 1) * 55 + Math.random() * 20 - 10}px,${(row - 1) * 50 + 30}px) rotate(${Math.random() * 120 - 60}deg) scale(.6)`, opacity: 0, filter: 'brightness(1)' }], 600);
    }
    const real = app.querySelector(`.card[data-uid="${c.uid}"]`); if (real) real.style.visibility = 'hidden';
    sparks(r.x, r.y, 18, '#ff4d6d'); shake(6); await wait(420);
  },
  life({ p, n }) {
    SFX.play('life');
    const r = lpPos(p); number(r.x, p === viewer ? r.y - 40 : r.y + 50, `-${n}`);
    flash(.2, 300); shake(10);
  },
  // 내 드로우: 덱이 화면 가운데로 오고, 터치하면 한 장씩 뽑음
  async draw({ p, cards }) {
    if (calm || p !== viewer) return;
    const no = gameNo;
    render();
    const nap = ms => new Promise(r => setTimeout(r, ms));
    const move = (n, frames, ms, opt = {}) => n.animate(frames, { duration: ms, easing: 'cubic-bezier(.25,.8,.3,1)', fill: 'both', ...opt }).finished;
    const W = 110, H = 154, X = 422 - W / 2, Y = 100;
    // 원래 덱 자리(오른쪽 아래)에서 가운데까지의 거리
    const home = `translate(${744 - 422}px,${325 - (Y + H / 2)}px) scale(${36 / W})`;
    const dim = el('div', { class: 'drawdim' });
    const deck = put(el('button', { class: 'drawdeck', 'aria-label': '덱을 눌러 드로우' }, [4, 3, 2, 1, 0].map(k => el('div', { class: 'layer', style: `transform:translate(${k * 3}px,${-k * 3}px)` }, img(0)))), X, Y, W, H);
    const tip = box(222, Y + H + 26, 400, 28, 'drawtip');
    const layer_ = el('div', { class: 'drawlayer' }, dim, deck, tip);
    stage.append(layer_);
    SFX.play('whoosh');
    move(dim, [{ opacity: 0 }, { opacity: 1 }], 250);
    await move(deck, [{ transform: home }, { transform: 'none' }], 380);
    for (let i = 0; i < cards.length && no === gameNo; i++) {
      const c = cards[i];
      tip.style.top = (Y + H + 26) + 'px';
      tip.textContent = cards.length > 1 ? `터치해서 드로우 (${cards.length - i}장 남음)` : '터치해서 드로우';
      deck.classList.add('wait');
      await new Promise(r => { layer_.onclick = r; });
      layer_.onclick = null; deck.classList.remove('wait'); tip.textContent = '';
      SFX.play('draw');
      const back = put(el('div', { class: 'drawcard' }, img(0)), X, Y, W, H);
      layer_.append(back);
      await move(back, [{ transform: 'none' }, { transform: 'translateY(-70px) scale(1.15) rotateY(90deg)' }], 220, { easing: 'ease-in' });
      const big = 160, bh = 224;
      const face = put(el('div', { class: 'drawcard face' }, img(c.id)), 422 - big / 2, 60, big, bh);
      back.replaceWith(face); SFX.play('flip');
      await move(face, [{ transform: 'rotateY(-90deg) scale(.8)' }, { transform: 'none' }], 240, { easing: 'ease-out' });
      sparks(422, 172, 14, '#7be6ff');
      tip.textContent = DB[c.id].name; tip.style.top = '296px';
      // 잠깐 보여주고(누르면 바로) 손패로
      await new Promise(r => { const t = setTimeout(r, 900); layer_.onclick = () => { clearTimeout(t); r(); }; });
      layer_.onclick = null;
      SFX.play('whoosh');
      await move(face, [{ transform: 'none', opacity: 1 }, { transform: `translate(0,${366 - 172}px) scale(${64 / big})`, opacity: .9 }], 300, { easing: 'ease-in' });
      face.remove(); known.add(c.uid);
    }
    tip.remove();
    move(dim, [{ opacity: 1 }, { opacity: 0 }], 260);
    await move(deck, [{ transform: 'none', opacity: 1 }, { transform: home, opacity: .3 }], 260);
    layer_.remove(); await nap(0);
  },
  async item({ it }) { SFX.play('item'); await cutin(it.id, it.name, 1200); },
};

// ───── 대전 화면 ─────
function status(c) {
  return [c.para ? '마비' : '', c.bind ? '속박' : '', c.stone ? '석화' : '', c.bleed ? '출혈' : '', c.invul > 0 ? '무적' : '', c.token ? '토큰' : ''].filter(Boolean).join(' ');
}
const myTurnNow = () => G && G.cur === viewer && !busy && !G.over && mode !== 'tutorial';
let placing = null; // 덮어 둘 칸을 고르는 중인 카드
let slotAsk = null; // 몬스터를 놓을 칸을 고르는 중
function pickSel(uid) { SFX.play('tap'); aiming = placing = null; sel = sel === uid ? null : uid; render(); }
async function doAttack(t) {
  const a = aiming; aiming = sel = null;
  await act(() => G.attack(viewer, a, t), { t: 'at', u: a.uid, v: t ? t.uid : null });
}
function findCard(uid) {
  for (const P of G.pl) for (const z of [P.hand, P.mon, P.items]) { const c = z.find(x => x && x.uid === uid); if (c) return { c, P, zone: z === P.hand ? 'hand' : z === P.mon ? 'mon' : 'items' }; }
  return null;
}
function monActions(p, c) {
  const acts = [];
  if (G.canAttack(p, c)) {
    acts.push([`공격${G.attackCount(p, c) > 1 ? ` ${G.attackCount(p, c) - c.used}` : ''}`, () => { aiming = c; render(); }, 'main']);
    if (has(c, 7) && c.used === 0) acts.push(['화살 10발', () => act(() => G.directBarrage(p, c), { t: 'ba', u: c.uid })]);
  }
  if (!c.moved && !c.used && c.age > 0 && !c.stone) acts.push([c.pos === 'atk' ? '수비로' : '공격표시', () => act(async () => { c.pos = c.pos === 'atk' ? 'def' : 'atk'; c.moved = true; }, { t: 'ps', u: c.uid })]);
  if ((c.id === 79 || c.id === 80) && G.megaTarget(p, c)) acts.push(['메가진화', () => act(() => G.megaEvolve(p, c), { t: 'me', u: c.uid })]);
  return acts;
}
function handActions(p, c) {
  const P = G.pl[p], acts = [];
  if (c.item) {
    if (G.itemUsable(p, c)) acts.push(['발동', () => useItem(p, c), 'main']);
    if (P.items.includes(null)) acts.push(['덮어 두기', () => { SFX.play('tap'); placing = c.uid; render(); }, 'green']);
  } else {
    if (!P.summoned && !G.cannotNormal(p, c) && G.canPay(p, c) && !G.banned(p, c)) {
      const need = G.cost(c) ? ` (제물 ${G.cost(c)})` : '';
      acts.push([`소환${need}`, () => act(() => G.normalSummon(p, c, 'atk'), { t: 'sum', u: c.uid, pos: 'atk' }), 'main'], ['수비 소환', () => act(() => G.normalSummon(p, c, 'def'), { t: 'sum', u: c.uid, pos: 'def' })]);
    }
    if (G.specialCond(p, c)) acts.push(['특수소환', () => act(() => G.special(p, c), { t: 'sp', u: c.uid }), 'main']);
    if (c.id === 114) acts.push(['턴 스킵', () => act(async () => { G.discard(c, p); G.pl[1 - p].skip++; }, { t: 'sk', u: c.uid })]);
  }
  return acts;
}
function why(c) {
  const P = G.pl[viewer];
  if (c.item) return G.itemUsable(viewer, c) ? '' : REACTIVE.has(c.id) ? '덮어 두면 상대 차례에 쓸 수 있어' : '지금 발동할 대상이 없어';
  if (G.cannotNormal(viewer, c)) return G.cannotNormal(viewer, c);
  if (P.summoned) return '이번 턴 소환은 이미 했어';
  if (!G.canPay(viewer, c)) return G.cost(c) ? `제물이 ${G.cost(c)}마리 필요해` : '몬스터 칸이 꽉 찼어';
  return '';
}
function pileView(title, cards) {
  modal((b, done) => { b.classList.add('wide'); b.append(el('h3', {}, `${title} · ${cards.length}장`),
    cards.length ? el('div', { class: 'grid six' }, [...cards].reverse().map(c => el('button', { class: 'cell', onclick: () => detail({ id: c.id }) }, img(c.id)))) : el('p', { class: 'sub' }, '비어 있음'),
    btn('닫기', () => done(), 'main')); });
}
function extraMenu(p) {
  const P = G.pl[p], opts = myTurnNow() ? G.fusionOptions(p) : [];
  modal((b, done) => { b.classList.add('wide'); b.append(el('h3', {}, '엑스트라 덱 (밝은 카드는 지금 융합 가능)'),
    el('div', { class: 'grid six' }, P.extra.map(c => el('button', { class: 'cell' + (opts.includes(c) ? '' : ' off'), onclick: async () => {
      done();
      if (opts.includes(c) && await confirmBox(`「${c.name}」 융합 소환할까?`, '융합!', '아니')) act(() => G.fuse(p, c), { t: 'fu', u: c.uid });
      else if (!opts.includes(c)) detail(c);
    } }, img(c.id)))), btn('닫기', () => done())); });
}
const showLog = () => modal((b, done) => { b.classList.add('wide'); b.append(el('h3', {}, '듀얼 기록'), el('div', { class: 'desc tall' }, logs.slice(-80).reverse().join('\n') || '아직 없어'), btn('닫기', () => done(), 'main')); });
function duelSettings() {
  modal((b, d) => b.append(el('h3', {}, '설정'), soundBtns(), btn('규칙 보기', () => rules()), btn('계속하기', () => d(), 'main'),
    btn(mode === 'net' && G && !G.over ? '항복하기' : '항복하고 나가기', async () => {
      if (mode === 'net') {
        if (!G || G.over) { d(); menu(); return; }
        if (!await confirmBox('항복하면 패배로 기록돼. 항복할까?', '항복', '계속')) return;
        d(); Online.resign(); return;
      }
      if (!await confirmBox('정말 그만둘까? 이 대전은 사라져.', '그만두기', '계속')) return;
      if (mode === 'ai' && G && !G.over) { save.losses++; store(); }
      d(); menu();
    }, 'red')));
}

let rewarded = -1, lastSel = null;
function boardBase() {
  const nodes = [box(0, 0, 844, 158, 'sky'), box(0, 158, 844, 232, 'grass'), box(100, 26, 644, 128, 'stone top'), box(76, 164, 692, 146, 'stone bottom'), box(100, 154, 644, 10, 'lava')];
  for (const [x, y, w, h, r] of [[6, 62, 26, 58, -4], [40, 76, 22, 40, 6], [70, 56, 18, 52, -2], [770, 130, 14, 26, 5], [814, 82, 22, 44, -7]]) { const n = box(x, y, w, h, 'ruin'); n.style.transform = `rotate(${r}deg)`; nodes.push(n); }
  for (const [x, y] of [[20, 236], [34, 160], [96, 318], [160, 314], [250, 310], [590, 312], [668, 276], [766, 160], [752, 184], [128, 190], [640, 300], [84, 184], [780, 368], [238, 372], [612, 366]]) nodes.push(box(x, y, 22, 10, 'tuft'));
  for (const [x, y] of [[120, 8], [210, 2], [600, 4], [668, 10], [96, 96], [742, 104]]) nodes.push(box(x, y, 46, 16, 'brick'));
  return nodes;
}
function render() {
  if (!G) return;
  const me = viewer, op = 1 - me, M = G.pl[me], O = G.pl[op];
  const mine = myTurnNow();
  if (sel != null && !findCard(sel)) sel = null;
  const found = sel != null ? findCard(sel) : null;
  if (!mine || placing !== sel || !found || found.zone !== 'hand') placing = null;
  const nodes = boardBase();
  const add = (...n) => nodes.push(...n);
  // 발판과 카드
  for (const [row, p, kind] of [['oi', op, 'items'], ['om', op, 'mon'], ['mm', me, 'mon'], ['mi', me, 'items']]) {
    const R = ROW[row], n = kind === 'mon' ? zoneCount(p) : 5, foe = p !== me;
    for (let i = 0; i < n; i++) {
      const x = colX(row, i, n), zw = n > 5 ? R.zw * .72 : R.zw;
      add(box(x - zw / 2, R.zy, zw, R.zh, `zone ${foe ? 'foe' : ''}`, el('i', {}), el('u', {})));
      const c = G.pl[p][kind][i];
      if (!c) {
        if (slotAsk && kind === 'mon' && p === slotAsk.p && slotAsk.free.includes(i)) {
          const pickIt = slotAsk.done;
          add(put(el('button', { class: 'setspot', 'aria-label': `${i + 1}번 칸에 놓기`, onclick: () => pickIt(i) }, '여기'), x - zw / 2, R.zy, zw, R.zh));
        }
        if (placing != null && !foe && kind === 'items') {
          const card = found.c;
          add(put(el('button', { class: 'setspot', 'aria-label': `${i + 1}번 칸에 덮어 두기`, onclick: () => act(async () => { SFX.play('flip'); G.setItem(me, card, i); }, { t: 'si', u: card.uid, s: i }) }, '여기'), x - zw / 2, R.zy, zw, R.zh));
        }
        continue;
      }
      if (kind === 'items') {
        const faceUp = !c.set;
        const b = put(el('button', { class: 'card' + (sel === c.uid ? ' sel' : ''), 'data-uid': c.uid, 'aria-label': p === me ? `덮은 카드 ${c.name}` : '상대가 덮은 카드', onclick: () => { if (p === me && mine) pickSel(c.uid); else if (p === me || faceUp) detail(c); } }, img(faceUp ? c.id : 0)), x - R.w / 2, R.y, R.w, R.h);
        if (p === me && !faceUp) b.classList.add('mineset');
        add(b); continue;
      }
      const ready = !foe && mine && G.canAttack(p, c), target = aiming && foe, s = status(c);
      const b = put(el('button', { class: ['card', 'mon', c.pos === 'def' && 'def', ready && 'ready', target && 'aim', sel === c.uid && 'sel'].filter(Boolean).join(' '), 'data-uid': c.uid, 'aria-label': `${c.name} 공격 ${c.atk} 체력 ${c.hp}`,
        onclick: () => { if (target) doAttack(c); else if (!foe && mine) pickSel(c.uid); else { lastSel = c; detail(c, true); } } }, img(c.id)), x - R.w / 2, R.y, R.w, R.h);
      add(b, box(x - 40, R.y + R.h + 1, 80, 14, 'stat' + (c.pos === 'def' ? ' d' : ''), el('span', {}, String(c.atk)), ' / ', el('span', {}, String(c.hp))));
      if (!c.token && c.lv > 0) add(box(x + R.w / 2 - 14, R.y + R.h - 13, 26, 13, 'lv', `★${c.lv}`));
      if (s) add(box(x - 34, R.y - 4, 68, 13, 'tag', s));
    }
  }
  // 상대 손패
  const on = Math.min(O.hand.length, 10), os = Math.min(32, 190 / Math.max(1, on - 1));
  for (let i = 0; i < on; i++) add(put(el('div', { class: 'ohand' }, img(0)), 422 + (i - (on - 1) / 2) * os - 15, -26, 30, 43));
  // 덱·엑스트라
  const pile = (x, y, n, label, fn) => {
    for (let k = Math.min(4, Math.ceil(n / 7)); k >= 0; k--) if (n) add(put(el('div', { class: 'stack' }, img(0)), x + k, y - k * 2, 36, 50));
    if (fn) add(put(el('button', { class: 'hit', 'aria-label': `${label} ${n}장`, onclick: fn }), x - 4, y - 8, 44, 62));
    add(box(x - 8, y + 40, 52, 15, 'count', `${label} ${n}`));
  };
  pile(112, 40, O.deck.length, '덱'); pile(640, 40, O.extra.length, '엑스'); pile(726, 300, M.deck.length, '덱');
  pile(118, 276, M.extra.length, '엑스', M.extra.length ? () => extraMenu(me) : null);
  if (mine && M.extra.length && G.fusionOptions(me).length) add(box(116, 262, 46, 14, 'count glowtag', '융합!'));
  // 묘지·제외 (눌러야 보임)
  const disc = (x, y, label, cards, cls, title) => add(put(el('button', { class: 'disc ' + cls, 'aria-label': `${title} ${cards.length}장 보기`, onclick: () => pileView(title, cards) }), x, y, 44, 44), box(x - 4, y + 34, 52, 15, 'count pass', `${label} ${cards.length}`));
  disc(178, 40, '묘지', O.grave, 'gy', `${pname(op)} 묘지`); disc(168, 98, '제외', O.banish, 'ban', `${pname(op)} 제외`);
  disc(690, 176, '제외', M.banish, 'ban', `${pname(me)} 제외`); disc(668, 232, '묘지', M.grave, 'gy', `${pname(me)} 묘지`);
  // 캐릭터
  for (const [x, y, src] of [[760, 64, 'pack_D.jpg'], [48, 266, 'pack_J.jpg']]) add(box(x, y + 46, 60, 18, 'pedestal'), put(pic(src, '', 'mate'), x + 8, y, 44, 54));
  // LP
  const lp = (p, x, y) => {
    const aim = aiming && p !== me && !G.mons(p).length;
    const b = put(el('button', { class: `lp ${p === me ? 'me' : 'op'}${aim ? ' aim' : ''}`, 'data-lp': p, onclick: () => aim && doAttack(null) }, img(0), el('span', {}, el('small', {}, pname(p)), el('b', {}, String(Math.max(0, G.pl[p].life))))), x, y, 128, 46);
    add(b);
  };
  lp(op, 708, 8); lp(me, 8, 336);
  add(box(112, 142, 52, 44, 'timer' + (G.cur === me ? '' : ' foe'), G.cur === me ? '내 턴' : '상대'));
  const end = put(btn('', () => { aiming = sel = placing = null; endTurn(); }, 'endturn', !mine), 672, 120, 76, 50);
  end.id = 'end'; end.append(`턴 ${G.turn}`, el('br'), '턴 끝'); add(end);
  add(put(el('button', { class: 'round', 'aria-label': '설정', onclick: () => { SFX.play('tap'); duelSettings(); } }, icon('gear')), 8, 8, 46, 46));
  add(put(el('button', { class: 'round', 'aria-label': '카드 정보', onclick: () => { const c = found ? found.c : lastSel; if (c) detail(c); else toast('카드를 먼저 골라'); } }, icon('info')), 790, 282, 46, 46));
  add(put(el('button', { class: 'round', 'aria-label': '듀얼 기록', onclick: showLog }, icon('log')), 790, 336, 46, 46));
  // 손패
  const hn = M.hand.length, step = hn > 1 ? Math.min(60, 330 / (hn - 1)) : 0;
  const handX = i => 422 + (i - (hn - 1) / 2) * step;
  let drew = 0;
  M.hand.forEach((c, i) => {
    const can = mine && handActions(me, c).length && (!c.item || G.itemUsable(me, c) || REACTIVE.has(c.id));
    const isNew = !known.has(c.uid);
    const b = put(el('button', { class: 'handcard' + (can ? ' can' : '') + (sel === c.uid ? ' sel' : '') + (isNew ? ' drawn' : ''), 'data-uid': c.uid, 'aria-label': c.name, onclick: () => mine ? pickSel(c.uid) : detail(c) }, img(c.id)), handX(i) - 32, sel === c.uid ? 292 : 322, 64, 89);
    if (isNew) { b.style.animationDelay = `${drew * .1}s`; drew++; known.add(c.uid); }
    add(b);
  });
  if (drew) SFX.play('draw');
  // 선택: 왼쪽에 크게 + 행동 버튼
  let acts = [], ax = 422, ay = 244, hint = '';
  const shown = found ? found.c : null;
  if (slotAsk) { const ask = slotAsk; hint = `「${ask.card.name}」 놓을 칸을 눌러`; acts = ask.cancel ? [['취소', () => ask.done(-1)]] : []; ay = 250; }
  else if (placing != null) { hint = '덮어 둘 칸을 눌러'; acts = [['취소', () => { placing = null; render(); }]]; ay = 196; }
  else if (aiming) { hint = G.mons(op).length ? '공격할 상대 몬스터를 눌러' : '상대 라이프를 눌러 직접 공격'; acts = [['취소', () => { aiming = sel = null; render(); }]]; ay = 244; }
  else if (found && mine) {
    const { c, zone, P } = found;
    if (zone === 'hand') { acts = handActions(me, c); ax = handX(P.hand.indexOf(c)); hint = why(c); }
    else if (zone === 'mon') { acts = monActions(me, c); const i = P.mon.indexOf(c); ax = colX('mm', i, zoneCount(me)); ay = 122; }
    else {
      if (G.itemUsable(me, c)) acts = [['발동', () => useItem(me, c), 'main']];
      ax = colX('mi', P.items.indexOf(c)); ay = 200; hint = acts.length ? '' : REACTIVE.has(c.id) ? '상대가 움직일 때 발동할 수 있어' : '지금 발동할 대상이 없어';
    }
    acts.push(['자세히', () => detail(c, zone === 'mon')]);
  } else if (mine) {
    const canPlay = M.hand.some(c => handActions(me, c).length), canHit = G.mons(me).some(c => G.canAttack(me, c));
    hint = canPlay && !M.summoned ? '빛나는 손패를 눌러' : canHit ? '빛나는 몬스터로 공격' : '할 일이 끝나면 「턴 끝」';
  }
  if (shown) add(put(el('button', { class: 'preview', 'data-id': shown.id, 'aria-label': '카드 자세히', onclick: () => detail(shown) }, img(shown.id)), 10, 96, 90, 126), box(6, 226, 100, 34, 'pvname', shown.name));
  if (acts.length) {
    const width = acts.reduce((n, a) => n + Math.max(72, a[0].length * 14 + 20), 0) + (acts.length - 1) * 6;
    const bar = box(Math.max(110, Math.min(734 - width, ax - width / 2)), ay, width, 44, 'acts', acts.map(([label, fn, cls]) => { const b = btn(label, fn, cls || ''); b.style.width = Math.max(72, label.length * 14 + 20) + 'px'; return b; }));
    add(bar);
  }
  if (hint) add(box(578, 358, 142, 30, 'tip', hint));
  // 다시 그리기 전 위치를 기억했다가 거기서부터 움직임
  const before = new Map([...app.querySelectorAll('.duel [data-uid]')].map(n => [n.dataset.uid, { x: parseFloat(n.style.left), y: parseFloat(n.style.top), w: parseFloat(n.style.width) }]));
  const hadActs = app.querySelector('.duel .acts'), hadPre = app.querySelector('.duel .preview');
  const board = el('div', { class: 'screen duel' + (lastScreen !== 'duel' ? ' enter' : '') }, nodes);
  lastScreen = 'duel'; app.replaceChildren(board);
  if (!calm) {
    for (const n of board.querySelectorAll('[data-uid]')) {
      const o = before.get(n.dataset.uid); if (!o) continue;
      const x = parseFloat(n.style.left), y = parseFloat(n.style.top), w = parseFloat(n.style.width);
      if (Math.abs(o.x - x) < 1 && Math.abs(o.y - y) < 1) continue;
      const def = n.classList.contains('def') ? ' rotate(90deg)' : '';
      n.animate([{ transform: `translate(${o.x + o.w / 2 - x - w / 2}px,${o.y - y}px)${def} scale(${o.w / w})` }, { transform: def.trim() || 'none' }], { duration: 300, easing: 'cubic-bezier(.25,.8,.3,1)' });
    }
    const acts_ = board.querySelector('.acts'), pre = board.querySelector('.preview');
    if (acts_ && (!hadActs || hadActs.style.left !== acts_.style.left)) acts_.classList.add('rise');
    if (pre && (!hadPre || hadPre.dataset.id !== pre.dataset.id)) pre.classList.add('slidein');
  }
  if (G.over && rewarded !== gameNo) {
    rewarded = gameNo;
    const w = G.over.win; let msg = '';
    if (mode === 'ai') {
      const n = w === 0 ? 2 : 1; save.tickets += n; msg = `뽑기권 +${n}`;
      if (w === 0) { save.wins++; if (Math.random() < 1 / 7) { save.myth++; msg += ' · ★ 신화 뽑기권 +1 ★'; } } else save.losses++;
      store();
    }
    if (mode === 'net') { Online.gameOver(w, G.over.why.replace(/1P/g, pname(0)).replace(/2P/g, pname(1))); return; }
    const no = gameNo, why_ = G.over.why.replace(/1P/g, pname(0)).replace(/2P/g, pname(1));
    setTimeout(() => {
      if (no !== gameNo) return;
      SFX.music(false); SFX.play(mode === 'ai' && w !== 0 ? 'lose' : 'win');
      modal((b, d) => b.append(el('h1', {}, w < 0 ? '무승부' : mode === 'ai' ? (w === 0 ? '승리!' : '패배…') : `${pname(w)} 승리!`), el('p', {}, why_), el('p', { style: 'color:#ffd36b' }, msg),
        el('div', { class: 'bar' }, btn('메뉴로', () => { d(); menu(); }), btn('뽑으러 가기', () => { d(); shop(); }, 'main'))));
    }, 900);
  }
}

// ───── 튜토리얼 ─────
const STEPS = [
  ['어서 와!', '허접몬스터는 상대 라이프 8000을 먼저 0으로 만들면 이겨.', [706, 6, 132, 50], [330, 70]],
  ['소환', '손패의 몬스터를 누르면 「소환」 버튼이 떠. 일반소환은 한 턴에 한 번이야.', [262, 288, 320, 100], [222, 150]],
  ['레벨과 제물', 'LV(★) 숫자만큼 내 몬스터를 제물로 바쳐야 해. ★이 없는 LV0은 그냥 나와.', [188, 164, 468, 80], [222, 40]],
  ['공격', '내 몬스터 → 「공격」 → 상대 순서로 눌러. 공격력만큼 체력이 깎이고 상대가 반격해. 선공 첫 턴은 공격 못 해.', [218, 84, 408, 68], [222, 200]],
  ['수비표시', '가로로 눕힌 몬스터는 공격을 못 하지만, 파괴돼도 라이프는 안 깎여.', [466, 86, 76, 66], [222, 200]],
  ['아이템', '아이템은 「발동」으로 바로 쓰거나 「덮어 두기」를 해. 덮은 카드는 눌러서 발동해.', [174, 244, 496, 64], [222, 90]],
  ['묘지와 제외', '동그란 판을 누르면 안에 있는 카드를 볼 수 있어.', [662, 172, 78, 112], [200, 120]],
  ['턴 끝', '할 일이 끝나면 여기를 눌러.', [668, 116, 84, 58], [240, 110]],
  ['4Big', '4Big 4장이 손패에 모두 모이면 그 자리에서 승리! 이제 실전이야.', [262, 288, 320, 100], [222, 120]],
];
function tutorial() {
  reset(); mode = 'tutorial'; viewer = 0; logs = []; busy = false; known = new Set();
  G = new Game([randomStarterDeck(), randomStarterDeck()], { log: () => {} });
  G.turn = 3; G.cur = 0;
  const place = (p, zone, i, id, extra = {}) => { G.pl[p][zone][i] = Object.assign(makeCard(id), { pos: 'atk', age: 1, used: 0, equips: [] }, extra); };
  place(0, 'mon', 2, 1); place(0, 'mon', 3, 123); place(1, 'mon', 1, 89); place(1, 'mon', 3, 85, { pos: 'def' });
  place(0, 'items', 4, 192, { set: true }); place(1, 'items', 1, 189, { set: true });
  G.pl[0].hand = [36, 2, 192, 188, 194].map(makeCard); G.pl[1].hand = [1, 1, 1, 1, 1].map(makeCard);
  G.pl[0].hand.forEach(c => known.add(c.uid));
  render();
  let i = 0;
  const layer_ = el('div', { class: 'tut' });
  stage.append(layer_);
  const go = k => { SFX.play('tap'); i = k; draw(); };
  function draw() {
    const [t, d, h, b] = STEPS[i];
    const last = i === STEPS.length - 1;
    layer_.replaceChildren(
      put(el('button', { class: 'cover', 'aria-label': '다음 설명', onclick: () => last ? menu() : go(i + 1) }), 0, 0, 844, 390),
      box(h[0], h[1], h[2], h[3], 'spot'),
      box(b[0], b[1], 400, 0, 'bubble', img(123), el('div', {}, el('div', { class: 'bh' }, el('b', {}, t), el('small', {}, `${i + 1} / ${STEPS.length}`)), el('div', {}, d))),
      put(btn('나가기', () => menu()), 8, 8, 70, 44),
      put(btn('이전', () => go(Math.max(0, i - 1)), '', i === 0), 8, 60, 70, 44),
      put(btn(last ? '끝!' : '다음', () => last ? menu() : go(i + 1), 'main'), 760, 66, 76, 44));
  }
  draw();
}
const randomStarterDeck = () => autoDeck(randomStarter());

document.addEventListener('pointerdown', () => SFX.unlock(), { once: true });
loading();
