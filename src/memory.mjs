// AI의 동네 기억: AI마다 추천에 폐업한 집이 얼마나 섞였는지, 최근 1년에 문 연 집을 얼마나 아는지 센다.
// 문 연 날은 대장에서 같은 이름이 한 곳만 나온 가게로만 센다. 이름이 겹치면 어느 가게의 날짜인지 알 수 없어서다.
export function memory(V, names) {
  const yearAgo = new Date(Date.parse(V.week) - 365 * 864e5).toISOString().slice(0, 10);
  return Object.entries(names)
    .map(([id, name]) => {
      const said = V.items.filter((x) => x.models.includes(id) && ['open', 'closed', 'moved'].includes(x.s));
      const gone = said.filter((x) => x.s !== 'open').sort((a, b) => (a.lic.close < b.lic.close ? -1 : 1));
      const sure = said.filter((x) => x.s === 'open' && x.hits === 1);
      const fresh = sure.filter((x) => x.lic.open >= yearAgo);
      return {
        id,
        name,
        said: said.length,
        gone,
        per1000: (gone.length / said.length) * 1000,
        sure: sure.length,
        fresh: fresh.length,
        freshPct: (fresh.length / sure.length) * 100,
      };
    })
    .filter((m) => m.said >= 100)
    .sort((a, b) => a.per1000 - b.per1000);
}
const round = (n) => (n < 1 ? n.toFixed(1) : Math.round(n));
// 1,000곳을 추천받으면 만나는 닫힌 셔터 수를 셔터 그림으로 그대로 늘어놓는다
export const rows = (L, link) =>
  `<ol class="mem">${L.map(
    (m) =>
      `<li><h3>${link ? `<a href="${link(m)}">${m.name}</a>` : m.name}</h3><p class="n"><b>${round(m.per1000)}</b>곳</p><div class="sh" aria-hidden="true">${'<i></i>'.repeat(Math.max(1, Math.round(m.per1000)))}</div><p class="w">확인된 ${m.said.toLocaleString()}곳 가운데 ${m.gone.length}곳 폐업. 최근 1년에 문 연 집은 ${m.freshPct.toFixed(1)}%</p></li>`,
  ).join('')}</ol>`;
