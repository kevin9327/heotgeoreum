import { Engine, recheck } from '../src/engine.mjs';
import { ics, slots } from '../src/plan.mjs';
import { truth } from '../src/clock.mjs';
import fs from 'fs';
globalThis.fetch = async (u) => {
  const p = 'dist/data/' + u;
  return { ok: fs.existsSync(p), text: async () => fs.readFileSync(p, 'utf8'), json: async () => JSON.parse(fs.readFileSync(p)) };
};
const E = new Engine('');
let bad = 0;
const T = [
  ['청주에서는 진정생고기가 괜찮고 봉용불고기도 유명합니다. 삼겹살은 경남옥도 좋아요.', '청주', { 진정생고기: 'closed', 경남옥: 'closed' }],
  ['하남 맛집은 마방집, 댕크야드를 추천해요', '하남', { 마방집: 'moved', 댕크야드: 'check' }],
  ['을지면옥', '', { 을지면옥: 'moved' }],
  ['1. 이재모피자 - 치즈가 유명\n2. 초량밀면 - 부산역 앞\n3. 신발원: 만두', '부산', { 이재모피자: 'open', 초량밀면: 'open', 신발원: 'open' }],
  ['대전 카페로는 티켓부스가 인기예요', '대전', { 티켓부스: 'closed' }],
  ['성수에서 갈 만한 곳: **성수명당**, **난포**', '성동', { 난포: 'open' }],
  ['성수에서는 난포가 유명하고 없는가게이름도 좋아요', '성동', { 난포: 'open' }],
  ['친구가 하남에서 마방집을 추천했는데 가도 될까?', '하남', { 마방집: 'moved' }],
  [JSON.parse(fs.readFileSync('data/example.json')).text, '동안', { '카페 모히': 'closed', 실낙원: 'closed', 르카페: 'open' }],
];
for (const [t, r, w] of T) {
  const x = await E.check(t, '');
  const g = x.regs.join();
  if (r && !g.includes(r)) {
    bad++;
    console.log('지역 실패', r, g.slice(0, 60));
  }
  for (const k in w) {
    const i = x.items.find((i) => i.name === k);
    if (i?.s !== w[k]) {
      bad++;
      console.log('판정 실패', k, '기대', w[k], '결과', i?.s);
    }
  }
}
// 유통기한: 가장 먼저 닫은 날의 전날. 함께 영업한 날이 없으면 ok가 거짓. 이전한 집은 끝내지 않는다
const S = (s, since, close) => ({ name: 'x', s, since, close });
const day = (t) => new Date(t).toISOString().slice(0, 10);
const X = [
  [[S('open', '20200101'), S('closed', '20100101', '20241213')], (t) => t.ok && day(t.to) === '2024-12-12' && day(t.from) === '2020-01-01'],
  [[S('open', '20250601'), S('closed', '20100101', '20241213')], (t) => t && !t.ok],
  [[S('open', '20200101'), S('moved', '20100101', '20240408')], (t) => t === null],
  [[S('closed', '20100101', '20240301')], (t) => day(t.to) === '2024-02-29'],
];
X.forEach(([h, f], i) => {
  if (!f(truth(h, '2026-12-22'))) {
    bad++;
    console.log('유통기한 실패', i);
  }
});
// 지켜보던 집이 문을 닫으면 알림 대상이 되고, 그대로인 집은 빠진다
{
  const L = await recheck(
    [
      { name: '진정생고기', n: '진정생고기', g: '충청북도 청주시', s: 'open' },
      { name: '난포', n: '난포', g: '서울특별시 성동구', s: 'open' },
    ],
    E,
  );
  if (
    L.filter((x) => x.now !== x.s)
      .map((x) => x.name + x.now)
      .join() !== '진정생고기closed'
  ) {
    bad++;
    console.log('다시 확인 실패', L);
  }
}
// 가는 날: 이미 지난 토요일 점심은 다음 주로 넘기고, 달력 파일은 한 줄 75바이트를 넘지 않는다
{
  const S = slots(new Date(2026, 11, 26, 13)),
    c = ics('https://example.com/', {
      id: 'p1',
      at: S[0].at,
      g: '서울특별시 성동구',
      items: [{ name: '난포' }, { name: '성수명당 가나다라마바사아자차카타파하' }],
    });
  if (
    S[0].at !== '2027-01-02T12:00' ||
    S[1].at !== '2026-12-26T18:00' ||
    c.split('\r\n').some((l) => Buffer.byteLength(l) > 75) ||
    !c.includes('TRIGGER:-PT3H')
  ) {
    bad++;
    console.log('가는 날 실패', S, c);
  }
}
console.log(bad ? `실패 ${bad}` : `${T.length + X.length}개 입력 모두 통과`);
process.exit(bad ? 1 : 0);
