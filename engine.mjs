// AI 답변에서 가게 이름을 골라 전국 인허가 색인과 대조한다. 모든 계산은 이용자 브라우저 안에서 끝난다.
export const norm = (s) =>
  (s || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, '')
    .replace(/[^0-9a-z가-힣一-鿿]/g, '');
const key = (n) => {
  let x = 2166136261;
  for (const c of n.slice(0, 3)) x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0;
  return x % 2048;
};
const BR = /(본점|직영점|[가-힣0-9]{1,6}점)$/;
const STOP =
  /^(맛집|추천|주소|위치|메뉴|대표메뉴|영업시간|특징|가격|가격대|분위기|참고|출처|예약|주차|구분|한식|중식|일식|양식|카페|식당|디저트|고기|해산물|기타|요약|정리|팁|이용팁|주의|추천메뉴|추천맛집|평점|전화|지역|종류|한줄평|주요특징|가게이름|상호|식당이름|비고|국밥|냉면|칼국수|브런치|베이커리|데이트|가족모임|혼밥|회식)$/;
const DONG = {
  평촌: '경기도 안양시 동안구',
  범계: '경기도 안양시 동안구',
  판교: '경기도 성남시 분당구',
  분당: '경기도 성남시 분당구',
  일산: '경기도 고양시',
  동탄: '경기도 화성시 동탄구',
  광교: '경기도 수원시 영통구',
  미사: '경기도 하남시',
  산본: '경기도 군포시',
  성수: '서울특별시 성동구',
  을지로: '서울특별시 중구',
  명동: '서울특별시 중구',
  홍대: '서울특별시 마포구',
  연남: '서울특별시 마포구',
  망원: '서울특별시 마포구',
  합정: '서울특별시 마포구',
  이태원: '서울특별시 용산구',
  한남: '서울특별시 용산구',
  잠실: '서울특별시 송파구',
  익선동: '서울특별시 종로구',
  북촌: '서울특별시 종로구',
  서촌: '서울특별시 종로구',
  여의도: '서울특별시 영등포구',
  문래: '서울특별시 영등포구',
  건대: '서울특별시 광진구',
  수유: '서울특별시 강북구',
  신림: '서울특별시 관악구',
  서면: '부산광역시 부산진구',
  전포: '부산광역시 부산진구',
  해운대: '부산광역시 해운대구',
  송도: '인천광역시 연수구',
  부평: '인천광역시 부평구',
  둔산: '대전광역시 서구',
  상무지구: '광주 서구',
  수성못: '대구광역시 수성구',
};
// 두 글자 상호와 헷갈리기 쉬운 일상어
const W2 =
  /^(여기|거기|저기|이곳|그곳|근처|주변|사람|친구|가족|요즘|최근|유명|인기|맛도|음식|커피|점심|저녁|아침|주말|평일|오늘|내일|거리|동네|골목|가게|매장|좌석|직원|사장|서비스|후기|리뷰|방문|시간|정도|생각|느낌|기분|하루|한번|혼자|아이|강아지|바다|공원|시장|역에|성수|을지로|서울|부산|대구|인천|광주|대전|울산|세종|제주|청주|수원|전주)$/;
export class Engine {
  constructor(base) {
    this.base = base;
    this.c = new Map();
  }
  async meta() {
    return (this.m ??= await (await fetch(`${this.base}n/meta.json`)).json());
  }
  async known() {
    return (this.k ??= await (await fetch(`${this.base}known.json`)).json());
  }
  async shard(n) {
    const k = key(n);
    if (!this.c.has(k))
      this.c.set(
        k,
        fetch(`${this.base}n/${k}.txt`)
          .then((r) => {
            if (!r.ok) throw Error('색인을 불러오지 못했습니다');
            return r.text();
          })
          .then((t) =>
            t.split('\n').map((l) => {
              const [a, b, c, g, d, o] = l.split('\t');
              return { n: a, name: b || a, close: c, g: +g, addr: d, open: o };
            }),
          )
          .catch((e) => {
            this.c.delete(k);
            throw e;
          }),
      );
    return this.c.get(k);
  }
  async region(text) {
    const m = await this.meta(),
      hits = [];
    for (const g of m.sgg) {
      const p = g.split(' ');
      const city = (w) => {
        if (!w) return false;
        const st = w.replace(/(시|군)$/, '');
        return (
          text.includes(w) ||
          (st.length > 1 && /(시|군)$/.test(w) && new RegExp('(^|[^가-힣])' + st + '(?=$|[^가-힣]|에|은|는|의|맛|카|식|시|쪽|역|이)').test(text))
        );
      };
      const gu = p.at(-1),
        mid = p.length > 2 ? p[1] : null;
      if (
        gu.endsWith('구') && !mid
          ? gu.length > 2
            ? text.includes(gu) || (gu.length > 3 && text.includes(gu.slice(0, -1)))
            : text.includes(p[0].slice(0, 2) + ' ' + gu) || text.includes(p[0] + ' ' + gu)
          : mid
            ? (text.includes(gu) && gu.length > 2) || city(mid)
            : city(gu)
      )
        hits.push(g);
    }
    for (const k in DONG)
      if (text.includes(k)) {
        const v = DONG[k].split(' ');
        hits.push(
          ...m.sgg.filter(
            (g) =>
              g.startsWith(DONG[k]) || (v[0] === '광주' && g.endsWith('광주 서구')) || (v[0] === '광주' && g.includes('광주') && g.endsWith(' 서구')),
          ),
        );
      }
    if (hits.length) return [...new Set(hits)];
    for (const s of [
      '서울',
      '부산',
      '대구',
      '인천',
      '광주',
      '대전',
      '울산',
      '세종',
      '경기',
      '강원',
      '충북',
      '충남',
      '전북',
      '전남',
      '경북',
      '경남',
      '제주',
    ])
      if (new RegExp('(^|[^가-힣])' + s + '(?!옥|집|식당|면옥|횟집)').test(text))
        return m.sgg.filter(
          (g) =>
            g.startsWith(s) ||
            ({ 충북: '충청북', 충남: '충청남', 전북: '전북', 전남: '전남광주', 경북: '경상북', 경남: '경상남' }[s] &&
              g.startsWith({ 충북: '충청북', 충남: '충청남', 전북: '전북', 전남: '전남광주', 경북: '경상북', 경남: '경상남' }[s])),
        );
    return [];
  }
  pick(text) {
    const o = new Map(),
      add = (s, w) => {
        s = s
          .replace(/[*_`#]/g, '')
          .replace(/^\s*(?:\d+[.)]|[-•·▪*])\s*/, '')
          .replace(/^[^0-9A-Za-z가-힣一-鿿(]+/, '')
          .trim();
        const n = norm(s);
        if (
          n.length < 2 ||
          n.length > 20 ||
          STOP.test(n) ||
          /(입니다|합니다|습니다|세요|어요|이에요|드려요|곳|컨셉|콘셉트|겸용|맛집|기준|추천|스타일|종류|가능|메뉴|분위기|뷰|코스|이라면|때는?)$/.test(
            n,
          )
        )
          return;
        if (!o.has(n) || w > o.get(n).w) o.set(n, { name: s.replace(/\s*[:：,]\s*$/, ''), n, w });
      };
    for (const raw of text.split(/\n/)) {
      const l = raw.trim();
      if (!l) continue;
      for (const m of l.matchAll(/\*\*(.+?)\*\*/g)) add(m[1].split(/[:：]| [-–—] /)[0], 3);
      for (const m of l.matchAll(/[‘'“"「『<]([^’'”"」』>]{2,20})[’'”"」』>]/g)) add(m[1], 2);
      for (const m of l.matchAll(/(?:^|[,.·]|\*\*|\s{2})\s*([가-힣A-Za-z0-9&][가-힣A-Za-z0-9& ]{1,14})\s*\((?!http)/g)) add(m[1], 1);
      if (l.startsWith('|')) {
        l.split('|')
          .slice(1, 4)
          .forEach((c) => c.split(/,|·/).forEach((x) => add(x, 2)));
        continue;
      }
      const b = /^\s*(?:\d+[.)]|[-•·▪*])\s+/.test(l),
        h = l.split(/[:：]|\s[-–—]\s|[—–]/)[0];
      if (b || h !== l || l.length <= 20) h.split(/,|·|\//).forEach((x) => add(x, b ? 2 : 1));
    }
    return [...o.values()];
  }
  async loose(text, regs) {
    const w = text
        .replace(/[^\s0-9A-Za-z가-힣一-鿿&.]/g, ' ')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 220),
      J = /(은|는|이|가|을|를|의|에|도|와|과|로|으로|에서|이나|나|랑|이랑)$/,
      C = new Map();
    w.forEach((_, i) => {
      for (let k = 1; k < 4; k++) {
        const s = w.slice(i, i + k).join(' ');
        for (const t of new Set([s, s.replace(J, '')])) {
          const n = norm(t);
          if (
            (n.length > 2 || (n.length === 2 && k === 1 && t !== s && regs.length && regs.length < 3)) &&
            n.length < 16 &&
            !STOP.test(n) &&
            !W2.test(n) &&
            !DONG[n] &&
            !this.m.sgg.some((g) => g.split(' ').some((p) => p === n || p.replace(/(시|군|구)$/, '') === n))
          )
            C.set(n, t);
        }
      }
    });
    const L = [...C].slice(0, 260),
      out = [];
    await Promise.all(
      L.map(async ([n, t]) => {
        const r = (await this.shard(n)).filter((x) => x.n === n && (!regs.length || regs.includes(this.m.sgg[x.g])));
        if (r.length && (n.length > 3 || r.length < 3)) out.push({ name: t, n, w: 1 });
      }),
    );
    return out.filter((a) => !out.some((b) => b !== a && b.n.includes(a.n)));
  }
  async judge(c, regs) {
    const m = this.m,
      n = c.n,
      all = await this.shard(n),
      R = (x) => !regs.length || regs.includes(m.sgg[x.g]),
      full = (x) => `${m.sgg[x.g]} ${x.addr}`;
    const pre = (await this.known()).items.find((k) => k.n === n && (!regs.length || regs.some((g) => k.addr.startsWith(g))));
    if (pre) return { ...c, ...pre, name: c.name, s: pre.s, close: pre.close, known: true };
    const ex = all.filter((x) => x.n === n),
      act = all.filter((x) => !x.close && R(x) && (x.n === n || (n.length > 2 && x.n.startsWith(n)))),
      cl = ex.filter((x) => x.close && R(x)).sort((a, b) => (a.close < b.close ? 1 : -1));
    if (act.length) {
      const e = act.filter((x) => x.n === n);
      const p = e.length ? e : act;
      return {
        ...c,
        s: regs.length || p.length < 4 ? 'open' : 'check',
        addr: full(p[0]),
        count: p.length,
        since: p.length === 1 ? p[0].open : '',
        why: regs.length || p.length < 4 ? '' : `같은 이름의 가게가 전국에 ${p.length}곳 있습니다. 지역을 고르면 정확해집니다.`,
      };
    }
    if (cl.length) {
      const L = cl[0],
        b = n.replace(BR, ''),
        core = b.length > 2 && b !== n ? (await this.shard(b)).filter((x) => !x.close && R(x) && x.n.startsWith(b)) : [];
      const o = { ...c, close: L.close, addr: full(L), since: L.open };
      if (core.length) return { ...o, s: 'check', why: `같은 이름의 다른 지점이 영업 중입니다: ${core[0].name}, ${full(core[0])}` };
      if ((!regs.length && cl.length > 1) || n.length < 3 || ex.length > 12 || cl.length > 3)
        return { ...o, s: 'check', why: '같은 이름의 기록이 여러 건이라 어느 가게인지 확실하지 않습니다.' };
      const el = ex.filter((x) => !x.close);
      if (el.length === 1)
        return {
          ...o,
          s: 'moved',
          why: '이 자리는 폐업 처리됐고, 같은 이름의 가게가 다른 주소에서 영업 중입니다.',
          other: { name: el[0].name, addr: full(el[0]) },
        };
      return { ...o, s: 'closed', why: '' };
    }
    const el = ex.filter((x) => !x.close);
    if (el.length && regs.length)
      return { ...c, s: 'unknown', why: `이 지역 대장에는 없고, 같은 이름이 ${full(el[0])} 등 ${el.length}곳에 있습니다.`, hit: true };
    return { ...c, s: 'unknown', why: '대장에서 같은 이름을 찾지 못했습니다. 상호가 다르게 등록됐을 수 있습니다.' };
  }
  async check(text, region) {
    await Promise.all([this.meta(), this.known()]);
    const regs = region ? this.m.sgg.filter((g) => g === region || g.startsWith(region + ' ') || g.startsWith(region)) : await this.region(text);
    let C = this.pick(text);
    const T = norm(text.replace(/[()]/g, ' '));
    for (const k of this.k.items)
      if (k.n.length > 2 && T.includes(k.n) && !C.some((c) => c.n.includes(k.n)) && regs.some((g) => k.addr.startsWith(g)))
        C.push({ name: k.raw, n: k.n, w: 3 });
    let r = await Promise.all(C.slice(0, 60).map((c) => this.judge(c, regs)));
    let found = r.filter((x) => x.s !== 'unknown' || x.w > 1);
    if (!r.some((x) => x.s !== 'unknown') || text.length < 300) {
      const L = (await this.loose(text, regs)).filter((l) => !found.some((f) => f.s !== 'unknown' && (f.n.includes(l.n) || l.n.includes(f.n))));
      r = await Promise.all(L.map((c) => this.judge(c, regs)));
      found = [...r, ...found.filter((f) => f.s !== 'unknown' || !r.some((z) => f.n.includes(z.n)))];
    }
    const o = { closed: 0, moved: 1, check: 2, open: 3, unknown: 4 };
    return { regs, items: found.sort((a, b) => o[a.s] - o[b.s]) };
  }
}
// 약속한 집과 지켜보는 집 [{ n, name, g, s }]을 지금 자료로 다시 판정한다. 서비스 워커가 쓴다
export const recheck = async (L, E) => {
  await Promise.all([E.meta(), E.known()]);
  return Promise.all(
    L.map(async (x) => ({
      ...x,
      now: (
        await E.judge(
          { name: x.name, n: x.n, w: 3 },
          E.m.sgg.filter((g) => g.startsWith(x.g)),
        )
      ).s,
    })),
  );
};
