// AI별 추천의 유통기한: GenRank.com API가 준 '지역 × 업종 × AI' 추천 목록마다,
// 목록에 든 가게가 한꺼번에 영업한 마지막 날을 인허가 대장으로 구한다. 계산은 clock.mjs의 truth와 같다.
import { truth } from './clock.mjs';
import { ymd } from './shop.mjs';
const day = (t) => new Date(t).toISOString().slice(0, 10);
export function expiries(V, names, least = 5) {
  const L = new Map();
  for (const x of V.items) {
    if (!['open', 'closed', 'moved'].includes(x.s)) continue;
    const sure = x.s !== 'open' || x.hits === 1;
    for (const m of x.models) {
      if (!names[m]) continue;
      const k = [m, x.region, x.leaf].join('|');
      if (!L.has(k)) L.set(k, { ai: names[m], id: m, region: x.region, leaf: x.leaf, items: [] });
      L.get(k).items.push({ name: x.name, slug: x.slug, rank: x.rank, s: x.s, close: x.lic.close, since: sure ? x.lic.open : '' });
    }
  }
  return [...L.values()]
    .filter((l) => l.items.length >= least)
    .map((l) => {
      const T = truth(l.items, V.licenceDate);
      const gone = T?.gone ?? [];
      return { ...l, n: l.items.length, gone, end: !gone.length ? null : T.ok ? day(T.to) : 'never' };
    });
}
export const endText = (e) => (e.end === null ? '유효' : e.end === 'never' ? '함께 영업한 날 없음' : `${ymd(e.end)}까지`);
