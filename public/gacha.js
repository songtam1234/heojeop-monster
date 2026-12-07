// 팩 구성과 확률
const MYTH = [95, 126, 127, 92, 140, 149, 163, 146, 147, 148];
const DUD = 123;
const PART = { J: 57, D: 58, C: 59, S: 60 };
const ITEMS_BY = { J: [171, 188, 176, 173, 177], D: [170], A: [179, 201, 202], C: [168, 169, 203], S: [199], N: [186, 182], M: [175], Z: [185, 196] };
const STRONG_ITEM = { 194: 1, 197: 1, 181: 2, 180: 2, 174: 2 };
const TRIBE_PACKS = [['J', '졸라맨족', '#c02b4a'], ['D', '드래곤/용족', '#7a2bd0'], ['A', '악마족', '#4b1d6e'], ['Z', '잡종', '#8a6a12'], ['C', '채소족', '#2f7d32'], ['S', '새족', '#1476a8'], ['M', '기계족', '#52606d'], ['N', '동물족', '#a85a14'], ['P', '뱀족', '#3d7a1e'], ['G', '공룡족', '#1d6b5c']];
const COMMON_ITEMS = Object.values(DB).filter(c => c.item && !Object.values(ITEMS_BY).some(l => l.includes(c.id))).map(c => c.id);

// 팩 안의 카드별 확률(%) — 카드 한 장을 뽑을 때 기준
function packTable(key) {
  if (key === 'myth') return [[DUD, 50], ...MYTH.map(id => [id, 5])];
  const ids = Object.values(DB).filter(c => c.t === key && !TROPHY.has(c.id) && !MYTH.includes(c.id) && !BIG4.includes(c.id)).map(c => c.id);
  if (PART[key]) ids.push(PART[key]);
  ids.push(...(ITEMS_BY[key] || []), ...COMMON_ITEMS);
  const rate = id => BIG4.includes(id) ? 1 : DB[id].item ? (STRONG_ITEM[id] || 0) : DB[id].lv >= 3 ? 1 : DB[id].lv === 2 ? 2 : 0;
  const weak = ids.filter(id => !rate(id)).length;
  const share = f => (100 - ids.reduce((n, id) => n + (BIG4.includes(id) ? 1 : rate(id) * f), 0)) / weak;
  // 카드가 아주 많은 팩은 약한 카드 확률이 2% 아래로 내려감
  if (share(1) < 2.1) { // 이때는 좋은 카드를 전부 1%로
    const r = id => Math.min(1, rate(id));
    const w = (100 - ids.reduce((n, id) => n + r(id), 0)) / weak;
    return ids.map(id => [id, r(id) || w]);
  }
  return ids.map(id => [id, rate(id) || share(1)]);
}
// 가질 수 있는 최대 장수: 덱에 넣을 수 있는 만큼 (4Big·엑스트라는 1장)
const cardMax = id => BIG4.includes(id) || EXTRA.has(id) ? 1 : copyLimit(DB[id]);
const maxed = (own, id) => (own[id] || 0) >= cardMax(id);
// 다 모은 카드를 뺀 확률표. 빠진 몫은 흔한 카드(신화 팩은 꽝)가 가져가서 희귀 카드 확률은 그대로
function liveTable(key, own) {
  const base = packTable(key), top = Math.max(...base.map(x => x[1])) - .01;
  const keep = base.filter(([id]) => (key === 'myth' && id === DUD) || !maxed(own, id));
  const total = l => l.reduce((n, x) => n + x[1], 0);
  const common = keep.filter(x => x[1] >= top).length, freed = total(base) - total(keep);
  const t = keep.map(([id, w]) => [id, w >= top && common ? w + freed / common : w]);
  const sum = total(t);
  return t.map(([id, w]) => [id, w * 100 / sum]);
}
const soldOut = (key, own) => (key === 'myth' ? MYTH : packTable(key).map(x => x[0])).every(id => maxed(own, id));
function drawPack(key, own = {}) {
  if (soldOut(key, own)) return [];
  const have = { ...own }, out = [];
  for (let k = key === 'myth' ? 1 : 5; k > 0; k--) {
    const table = liveTable(key, have);
    if (!table.length) break;
    let r = Math.random() * 100, id = table[table.length - 1][0];
    for (const [x, w] of table) { r -= w; if (r < 0) { id = x; break; } }
    out.push(id); have[id] = (have[id] || 0) + 1;
  }
  return out;
}
const isRare = (key, id) => {
  if (key === 'myth') return id !== DUD;
  const t = packTable(key);
  return (t.find(x => x[0] === id) || [0, 99])[1] < Math.max(...t.map(x => x[1])) - .01;
};
