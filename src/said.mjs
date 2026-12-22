// 붙여 넣은 답의 가게마다, GenRank.com 이번 주 집계에서 어느 AI가 그 집을 추천했는지 붙인다.
// data/a/{지역}.json은 GenRank API 응답(/questions/{업종--지역}/results)에서 build.mjs가 만든다.
import { norm } from './engine.mjs';
import { esc } from './shop.mjs';
const cache = new Map();
const load = (base, slug) => {
  if (!cache.has(slug))
    cache.set(
      slug,
      fetch(`${base}a/${slug}.json`).then((r) => (r.ok ? r.json() : null)),
    );
  return cache.get(slug);
};
// regions: [{ slug, match: ['서울', '성동구'] }], hit: 확인을 마친 가게
export async function addSaid(base, regions, hit) {
  await Promise.all(
    hit.map(async (x) => {
      const g = regions.find((r) => x.addr && r.match.every((m) => x.addr.slice(0, 26).includes(m)));
      const d = g && (await load(base, g.slug).catch(() => null));
      const y = d?.items[norm(x.name)];
      if (y) x.said = { ai: y.ai.map((i) => d.ai[i]), rank: y.rank, kind: y.kind, gen: y.gen, of: d.ai.length };
    }),
  );
  return hit;
}
export const saidLine = (x) =>
  x.said
    ? `<p class="said">이번 주에도 추천한 AI: <b>${x.said.ai.map(esc).join(', ')}</b> <a href="${x.said.gen}">GenRank.com ${x.said.kind} ${x.said.rank}위</a></p>`
    : '';
