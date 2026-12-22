// 정적 사이트 생성: 모든 내용이 첫 HTML에 들어가도록 지역·가게마다 주소를 따로 만든다.
import fs from 'node:fs';
import path from 'node:path';
import { shop, esc, ymd } from './src/shop.mjs';
import { norm } from './src/engine.mjs';
import { head } from './src/head.mjs';
import { memory, rows } from './src/memory.mjs';
import { expiries, endText } from './src/expiry.mjs';
const SITE = process.env.SITE || 'https://kevin9327.github.io/heotgeoreum/',
  REPO = 'https://github.com/kevin9327/heotgeoreum',
  OUT = 'dist';
const V = JSON.parse(fs.readFileSync('data/verdict.json')),
  C = JSON.parse(fs.readFileSync('data/regions_src.json')),
  META = JSON.parse(fs.readFileSync('data/n/meta.json'));
const LEAF = { 'places-dining': '식당', 'places-cafes': '카페' },
  MODEL = {
    'anthropic/claude-haiku-5.5': 'Claude',
    'google/gemini-3.5-flash-lite': 'Gemini',
    'openai/gpt-6-luna': 'ChatGPT',
    'serpapi/google-ai-overview': '구글 AI 개요',
    'serpapi/google-ai-mode': '구글 AI 모드',
    'serpapi/bing-copilot': 'Copilot',
    'serpapi/naver-ai-overview': '네이버 AI 브리핑',
    'serpapi/naver-ai-mode': '네이버 AI 탭',
  };
const LABEL = {
  closed: '폐업 기록',
  moved: '다른 주소에서 영업',
  check: '전화로 확인',
  similar: '전화로 확인',
  open: '영업 중',
  unknown: '대장에 없음',
};
const short = { 'seoul-': '서울', 'busan-': '부산', 'daegu-': '대구', 'incheon-': '인천', 'gwangju-': '광주', 'daejeon-': '대전', 'gg-': '경기' };
const rn = (r) => {
  const n = r.nameKo.replace(/(특별자치시|특별자치도|광역시)$/, '');
  for (const k in short) if (r.slug.startsWith(k)) return `${short[k]} ${n}`;
  return n;
};
const R = Object.fromEntries(C.map((r) => [r.slug, { ...r, name: rn(r) }]));
const G = 'https://www.genrank.com/ko-kr',
  gE = (s) => `${G}/e/${encodeURIComponent(s)}`,
  gC = (l, r) => `${G}/c/${l}/r/${r}`;
const naver = (q) => 'https://map.naver.com/p/search/' + encodeURIComponent(q),
  wk = V.week.replace(/-/g, '. '),
  ld = V.licenceDate.replace(/-/g, '. ');
const particle = (w, a, b) => {
  if (/(Copilot)$/.test(w)) return a;
  const c = w.replace(/[^가-힣]+$/, '').charCodeAt(w.replace(/[^가-힣]+$/, '').length - 1);
  return c >= 0xac00 && (c - 0xac00) % 28 ? a : b;
};
const I = V.items.map((x) => ({ ...x, close: x.lic?.close, href: null, reg: R[x.region] }));
const seen = new Set(),
  pages = [];
for (const x of I)
  if (['closed', 'moved', 'check'].includes(x.s)) {
    let id = x.slug;
    x.path = `s/${id}/`;
    x.href = x.path;
    if (!seen.has(id)) {
      seen.add(id);
      pages.push(x);
    }
  }
const down = pages.filter((x) => x.s === 'closed' || x.s === 'moved').sort((a, b) => (a.close < b.close ? 1 : -1)),
  n = (s) => I.filter((x) => x.s === s).length;
const known = I.filter((x) => ['open', 'closed', 'moved', 'check'].includes(x.s)).length;
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT + '/data/r', { recursive: true });
fs.cpSync('data/n', OUT + '/data/n', { recursive: true });
for (const f of [
  'said.mjs',
  'clock.mjs',
  'engine.mjs',
  'shop.mjs',
  'app.mjs',
  'style.css',
  'phone.css',
  'sw.js',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
])
  fs.copyFileSync('src/' + f, `${OUT}/${f}`);
if (fs.existsSync('og')) fs.cpSync('og', OUT + '/og', { recursive: true });
const icon =
  '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M2 3h22v5H2z" fill="#c8321f"/><path d="M3 9h20v3H3zM3 13h20v3H3zM3 17h20v3H3z" fill="#15201e"/></svg>';
const urls = [];
function page(p, { title, desc, body, ld: j, og = 'og/home.png', cur = '' }) {
  const root = '../'.repeat(p.split('/').length - 1) || './',
    url = SITE + p.split('/').map(encodeURIComponent).join('/');
  urls.push(url);
  const html = `<!doctype html><html lang="ko" data-root="${root}"><head>${head({ title, desc, url, og, j, root, SITE, icon })}</head><body><div class="wrap"><header class="top"><a class="logo" href="${root}">${icon}헛걸음</a><nav aria-label="주요 메뉴"><a href="${root}week/"${cur === 'week' ? ' aria-current="page"' : ''}>셔터 내린 집</a><a href="${root}r/"${cur === 'r' ? ' aria-current="page"' : ''}>지역별</a><a href="${root}ai/"${cur === 'ai' ? ' aria-current="page"' : ''}>AI의 기억</a><a href="${root}how/"${cur === 'how' ? ' aria-current="page"' : ''}>판정 방법</a></nav></header></div><main>${body(root)}</main><footer><div class="wrap"><p>AI 추천: <a href="${G}">출처: GenRank.com</a>, ${wk} 주간 집계. 영업 상태: 행정안전부 식품 인허가 대장, ${ld} 갱신분.</p><p>대장에는 휴업과 임시휴무, 영업시간이 나오지 않습니다. 가기 전에 전화해 보세요.</p><p>영업 중인데 폐업으로 나온다면 <a href="${REPO}/issues/new">여기로 알려 주세요</a>. <a href="${REPO}">소스 코드</a></p></div></footer><script type="module" src="${root}app.mjs"></script></body></html>`;
  const d = path.join(OUT, p);
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'index.html'), html);
}
const cap = (x) =>
  `<b>${esc(x.reg.name)} ${LEAF[x.leaf]}</b>${x.s === 'moved' ? '다른 주소에서 영업 중' : `<a href="${gE(x.slug)}">GenRank.com ${x.rank}위</a>`}`;
const street = (L, root, fall = '') =>
  `<div class="street${fall}" tabindex="0" role="region" aria-label="AI가 추천했지만 폐업 기록이 있는 가게들, 옆으로 넘겨 보기"><div class="lane">${L.map((x, i) => shop({ ...x, cap: cap(x), href: root + x.path, gen: 1 }, i)).join('')}</div></div>`;
const who = (x) => x.models.map((m) => MODEL[m] || m).join(', ');
const li = (x, root) =>
  `<li><a class="nm" href="${root}${x.path}">${esc(x.name)}</a><span class="st ${x.s}">${x.s === 'moved' ? '이전' : '폐업'} ${ymd(x.close)}</span><p>${esc(x.reg.name)} ${LEAF[x.leaf]} <a href="${gE(x.slug)}">GenRank.com ${x.rank}위</a>. ${esc(who(x))}${particle(who(x), '이', '가')} 추천했습니다.${x.other && x.s === 'closed' ? ` 지금 그 주소에는 ${esc(x.other.name)}.` : ''}${x.s === 'moved' ? ` ${esc(x.other.addr.split(',')[0])}에 같은 이름의 가게가 있습니다.` : ''}</p></li>`;
// AI가 영업시간까지 알려 준 폐업 가게를 앞에 세운다
const vs = down
  .filter((x) => x.s === 'closed')
  .flatMap((x) =>
    x.quotes.filter((q) => q.text && q.text.includes(':')).map((q) => ({ x, m: q.model, t: q.text.replace(/^[^:]{1,40}:\s*/, '').trim() })),
  )
  .filter((q, i, a) => q.t.length > 24 && !/[(（]$/.test(q.t) && a.findIndex((z) => z.x === q.x) === i)
  .map((q) => ({ ...q, k: (/\d{1,2}:\d\d.*영업|영업.*\d{1,2}:\d\d/.test(q.t) ? 1e6 : 0) + (Date.parse(V.week) - Date.parse(q.x.close)) / 864e5 }))
  .sort((a, b) => b.k - a.k)
  .slice(0, 4);
const ago = (d) => {
  const m = Math.floor((Date.parse(V.week) - Date.parse(d)) / 2629800000);
  return m < 1 ? '이번 달' : m < 12 ? `${m}개월 전` : `${Math.floor(m / 12)}년${m % 12 ? ` ${m % 12}개월` : ''} 전`;
};
// AI의 동네 기억
const MEM = memory(V, MODEL),
  best = MEM[0],
  worst = MEM.at(-1),
  slugOf = (m) => m.id.split('/')[1].replace(/\./g, '-'),
  nat = (V.newShare * 100).toFixed(1);
// AI별 추천 목록의 유통기한
const EX = expiries(V, MODEL),
  old = EX.filter((e) => e.end),
  dated = old.filter((e) => e.end !== 'never').sort((a, b) => (a.end < b.end ? -1 : 1));
const exList = (L, root, place) =>
  `<ol class="exp">${L.map(
    (e) =>
      `<li class="${e.end ? 'out' : ''}"><h3>${place ? `<a href="${root}r/${e.region}/">${R[e.region].name} ${LEAF[e.leaf]}</a>` : e.ai}</h3><p class="d">${endText(e)}</p><p class="w">${place ? `${e.ai}의 추천. ` : ''}확인된 ${e.n}곳${e.gone.length ? ` 가운데 ${esc(e.gone[0].name)}${particle(e.gone[0].name, '이', '가')} ${ymd(e.gone[0].close)} 폐업${e.gone.length > 1 ? `, 모두 ${e.gone.length}곳` : ''}` : ' 모두 폐업 기록 없음'}. <a href="${gC(e.leaf, e.region)}">GenRank.com 순위</a></p></li>`,
  ).join('')}</ol>`;
// 폐업한 주소에 지금 있는 가게
const now = down.filter((x) => x.s === 'closed' && x.other).slice(0, 9);
// 홈
const fresh30 = down.filter((x) => x.s === 'closed' && Date.parse(V.licenceDate) - Date.parse(x.close) <= 30 * 864e5);
const lead = down.filter((x) => x.s === 'closed' && [...x.name].length < 13),
  mv = down.filter((x) => x.s === 'moved'),
  hero = [lead[0], lead[1], mv.find((x) => x.name === '을지면옥') || mv[0], ...lead.slice(2, 16)].filter(Boolean);
page('', {
  title: '헛걸음: 이 AI 맛집 추천, 유통기한 지났을까?',
  desc: `AI가 추천한 식당과 카페를 붙여 넣으면 전국 인허가 대장과 대조해 그 답의 유통기한을 알려 줍니다. 추천한 가게가 모두 영업하던 마지막 날입니다.`,
  ld: {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: '헛걸음',
    url: SITE,
    applicationCategory: 'TravelApplication',
    operatingSystem: 'Web',
    inLanguage: 'ko',
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' },
  },
  body: (root) =>
    `<div class="wrap"><div class="hero"><div><h1>이 AI 맛집 추천,<br>유통기한 지났을까?</h1><p class="lead">주말에 갈 집을 AI에게 물었다면, 나서기 전에 답을 붙여 넣으세요. 식당과 카페 ${Math.floor(META.open / 1e4)}만 곳의 인허가 대장에서 문 닫은 집을 찾아, 그 가게들이 모두 영업하던 마지막 날을 알려 드립니다.</p></div><form class="ask" id="ask"><label for="t">AI가 한 답 또는 가게 이름</label><textarea id="t" name="t" placeholder="예) 하남 맛집은 마방집, 댕크야드를 추천해요"></textarea><div class="row"><select id="rg" aria-label="지역"><option value="">지역 자동</option></select><button type="button" class="ghost" id="ex">실제 AI 답 넣어 보기</button><button class="go">문 열었나 확인</button></div></form></div><p class="back" id="back">최근 30일 사이 셔터 내린 추천 맛집 <b>${fresh30.length}곳</b>. ${fresh30
      .slice(0, 2)
      .map((x) => `${esc(x.reg.name)} ${esc(x.name)}`)
      .join(
        ', ',
      )} 등. <a href="${root}week/">새로 닫은 집 보기</a></p></div><div id="out" aria-live="polite"></div>${street(hero, root, ' fall')}<div class="wrap"><section class="b"><h2>이번 주 AI 추천에도 유통기한이 있습니다</h2><p class="fact">AI마다 지역별로 추천한 식당, 카페 목록 ${EX.length}개를 확인했습니다. 그중 <b>${old.length}개는 이미 유통기한이 지났습니다</b>. 문 닫은 집이 하나라도 섞인 목록입니다. 오래 지난 순서입니다.</p>${exList(dated.slice(0, 6), root, true)}<p class="src">출처: 항목마다 연결한 GenRank.com 지역 순위, ${wk} 주간 집계. 확인된 가게가 5곳 이상인 목록만 셌습니다. <a href="${root}r/">우리 동네 유통기한 보기</a></p></section><section class="b"><h2>어느 AI에게 물었나요</h2><p class="fact">AI가 추천한 집 1,000곳을 찾아간다면, 셔터가 내려간 집은 ${best.name}에서 <b>${best.per1000.toFixed(1)}곳</b>, ${worst.name}에서 <b>${Math.round(worst.per1000)}곳</b>입니다.</p>${rows(MEM, (m) => root + 'ai/' + slugOf(m) + '/')}<p class="src">출처: <a href="${gC('places-dining', 'seoul-seongdong')}">GenRank.com 지역별 식당</a>과 <a href="${gC('places-cafes', 'seoul-seongdong')}">카페</a> 순위 등 75개 지역, ${wk} 주간 집계. 이름이 대장에서 확인된 가게만 셌습니다. <a href="${root}ai/">자세히 보기</a></p></section><section class="b"><h2>이번 주에도 AI는 문 닫은 집을 추천했습니다</h2><p class="fact">AI 8종이 전국 75개 지역에서 추천한 식당과 카페 가운데 대장에서 이름이 확인된 곳은 ${known.toLocaleString()}곳. 그중 <b>${down.length}곳은 그 자리에서 이미 폐업</b>했습니다.</p><p class="fact">가장 최근은 ${esc(lead[0].reg.name)} ${esc(lead[0].name)}, ${ymd(lead[0].close)} 폐업. 가장 오래된 곳은 ${ymd(down.at(-1).close)}에 닫은 ${esc(down.at(-1).name)}입니다.</p><p style="margin-top:22px"><a class="cta" href="${root}week/">${down.length}곳 모두 보기</a></p><p class="src">출처: <a href="${G}/r">GenRank.com 지역 순위</a>, ${wk} 주간 집계</p></section>${now.length ? `<section class="b"><h2>AI 말대로 가면, 지금은 이 집</h2><p class="lead">AI가 추천한 가게의 주소에 지금 인허가가 나 있는 가게입니다. 층이나 호수까지 어긋나지 않는 곳만 골랐습니다.</p><div class="now">${now.map((x) => `<div class="pair"><div><p>AI가 추천한 집</p>${shop({ ...x, cap: '', href: root + x.path, gen: 1 })}</div><div><p>지금 그 주소</p>${shop({ name: x.other.name.replace(/\([^)]*\)|_/g, '').trim(), s: 'open', leaf: x.leaf, cap: '' }, 0, false)}</div><p class="t">${esc(x.lic.addr.replace(/\([^)]*\)/g, '').trim())}. ${esc(who(x))}${particle(who(x), '이', '가')} <a href="${root}${x.path}">${esc(x.name)}</a>${particle(x.name, '을', '를')} 추천했습니다. <a href="${gE(x.slug)}">GenRank.com ${x.rank}위</a></p></div>`).join('')}</div></section>` : ''}<section class="b"><h2>AI 앱에서 바로 보내기</h2><div class="send"><div><h3>휴대폰: 공유 버튼으로</h3><p>헛걸음을 홈 화면에 설치하면 공유 목록에 헛걸음이 생깁니다. AI 앱에서 답변 글을 길게 눌러 선택하고 공유, 헛걸음을 누르면 바로 확인합니다. 안드로이드 크롬용입니다.</p><button type="button" class="cta" id="inst" hidden>홈 화면에 설치</button><p id="insth">크롬 메뉴에서 '홈 화면에 추가'를 누르세요.</p></div><div><h3>컴퓨터: 즐겨찾기 버튼으로</h3><p>아래 버튼을 즐겨찾기 막대로 끌어다 두세요. AI 대화창에서 답변을 드래그해 선택하고 누르면 새 탭에서 확인합니다.</p><a class="mark" href="${esc(`javascript:(()=>{const s=String(getSelection()).trim();window.open('${SITE}'+(s?'#q='+encodeURIComponent(s):''))})()`)}">문 열었나 확인</a></div></div><p class="src">보낸 글은 이 기기 안에서만 확인하고 서버로 보내지 않습니다.</p></section><section class="b" id="watch"><h2>지켜보는 집</h2><p class="lead">나중에 가려고 아껴 둔 집이 있나요? 확인 결과에서 "지켜보기"를 누르면 여기에 쌓이고, 다시 올 때마다 그사이 문을 닫았는지 알려 줍니다. 목록은 이 기기에만 남습니다.</p></section><section class="b"><h2>AI가 한 말, 대장에 적힌 것</h2><div class="vs">${vs.map((q) => `<div class="q"><blockquote><a href="${root}${q.x.path}">${esc(q.t)}</a></blockquote><p><b>${ymd(q.x.close)} 폐업</b> ${ago(q.x.close)}</p><small>${esc(q.m.replace(/ (Haiku|Flash|Luna|AI Overviews).*/, ''))}가 추천한 ${esc(q.x.reg.name)} ${esc(q.x.name)}. <a href="${gE(q.x.slug)}">GenRank.com ${q.x.rank}위</a></small></div>`).join('')}</div><p class="src">출처: AI 답변 원문은 <a href="${G}/r">GenRank.com</a> ${wk} 주간 집계, 폐업일은 행정안전부 지방행정 인허가 대장 ${ld} 갱신분</p></section><section class="b"><h2>우리 동네는</h2><ul class="regs">${Object.values(
      R,
    )
      .sort((a, b) => a.name.localeCompare(b.name, 'ko'))
      .map((r) => {
        const c = I.filter((x) => x.region === r.slug && (x.s === 'closed' || x.s === 'moved')).length;
        return `<li><a href="${root}r/${r.slug}/">${r.name}</a>${c ? `<small>셔터 ${c}</small>` : ''}</li>`;
      })
      .join('')}</ul></section></div>`,
});
fs.writeFileSync('data/memory.json', JSON.stringify(rows([MEM[0], ...MEM.filter((m) => /Claude|ChatGPT|Copilot/.test(m.name))])));
// AI의 기억
// 유통기한이 가장 오래전에 끝난 목록과 그 목록의 GenRank.com 원문
const oldest = (o) => {
  const e = o.filter((x) => x.end !== 'never').sort((a, b) => (a.end < b.end ? -1 : 1))[0];
  return e ? `. 가장 오래 지난 목록은 <a href="${gC(e.leaf, e.region)}">GenRank.com ${R[e.region].name} ${LEAF[e.leaf]}</a>, ${endText(e)}` : '';
};
const srcLine = `<p class="src">출처: <a href="${G}/r">GenRank.com 지역별 AI 추천</a>, ${wk} 주간 집계</p>`;
page('ai/', {
  cur: 'ai',
  og: 'og/ai.png',
  title: 'AI마다 다른 동네 기억: 폐업한 맛집을 가장 많이 추천한 AI는 | 헛걸음',
  desc: `${wk} 주간, AI ${MEM.length}종이 추천한 식당과 카페를 인허가 대장과 대조했습니다. 1,000곳 가운데 폐업은 ${best.name} ${best.per1000.toFixed(1)}곳, ${worst.name} ${Math.round(worst.per1000)}곳입니다.`,
  body: (root) =>
    `<div class="wrap" style="padding-top:26px"><h1>AI의 동네 기억</h1><p class="lead">같은 동네를 물어도 AI마다 아는 때가 다릅니다. 추천한 집을 인허가 대장과 대조하면, 그 AI가 문 닫은 집을 아직 기억하는지, 새로 생긴 집을 벌써 아는지 보입니다.</p><section class="b"><h2>1,000곳을 추천받으면 셔터 내린 집은</h2>${rows(MEM, (m) => root + 'ai/' + slugOf(m) + '/')}${srcLine}</section><section class="b"><h2>유통기한이 지난 추천 목록</h2><p class="lead">지역과 업종마다 AI가 추천한 목록을 하나로 보고, 문 닫은 집이 하나라도 섞인 목록을 셌습니다.</p><ol class="mem">${MEM.map(
      (m) => {
        const a = EX.filter((e) => e.id === m.id),
          o = a.filter((e) => e.end);
        return { m, a, o, p: (o.length / a.length) * 100 };
      },
    )
      .sort((x, y) => x.p - y.p)
      .map(
        ({ m, a, o, p }) =>
          `<li><h3>${m.name}</h3><p class="n"><b>${Math.round(p)}</b>%</p><div class="bar" aria-hidden="true"><i style="width:${p.toFixed(1)}%"></i></div><p class="w">목록 ${a.length}개 가운데 ${o.length}개${oldest(o)}</p></li>`,
      )
      .join(
        '',
      )}</ol>${srcLine}</section><section class="b"><h2>새로 생긴 집을 아나요</h2><p class="lead">추천한 집 가운데 최근 1년 안에 인허가가 난 집의 비율입니다. 전국에서 지금 영업 중인 식당과 카페는 ${nat}%가 최근 1년에 문을 열었습니다.</p><ol class="mem fresh">${[
      ...MEM,
    ]
      .sort((a, b) => b.freshPct - a.freshPct)
      .map(
        (m) =>
          `<li><h3>${m.name}</h3><p class="n"><b>${m.freshPct.toFixed(1)}</b>%</p><div class="bar" aria-hidden="true"><i style="width:${(m.freshPct * 5).toFixed(1)}%"></i><em style="left:${(V.newShare * 500).toFixed(1)}%"></em></div><p class="w">같은 이름이 한 곳뿐인 ${m.sure.toLocaleString()}곳 가운데 ${m.fresh}곳</p></li>`,
      )
      .join(
        '',
      )}</ol><p class="src">세로줄은 전국 비율 ${nat}%입니다.</p>${srcLine}</section><section class="b"><h2>이렇게 셌습니다</h2><div class="prose"><p>최근 4주 동안 GenRank.com이 75개 지역에서 AI에게 물은 답에 나온 식당과 카페입니다. Claude는 Haiku 5.5, Gemini는 3.5 Flash-Lite, ChatGPT는 GPT-6 Luna의 답이고, 나머지는 검색 화면에 뜨는 AI 답입니다. 대장에서 이름이 확인된 가게만 세고, "전화로 확인"으로 남긴 가게는 뺐습니다. AI마다 확인된 가게 수가 달라 ${worst.name}처럼 ${worst.said.toLocaleString()}곳뿐인 경우는 다음 주에 숫자가 크게 바뀔 수 있습니다. 문 연 날은 인허가 날짜라서, 주인이 바뀌며 새로 허가를 받은 오래된 가게도 새 집으로 잡힙니다.</p></div><p class="src">출처: <a href="${G}/r">GenRank.com 지역 순위</a>, ${wk} 주간 집계. 행정안전부 인허가 대장 ${ld} 갱신분</p></section></div>`,
});
for (const m of MEM) {
  const L = m.gone.map((g) => down.find((x) => x.slug === g.slug && x.region === g.region)).filter(Boolean),
    old = L[0];
  page(`ai/${slugOf(m)}/`, {
    cur: 'ai',
    og: 'og/ai.png',
    title: `${m.name}${particle(m.name, '이', '가')} 추천한 폐업 식당과 카페 ${L.length}곳 | 헛걸음`,
    desc: `${wk} 주간 ${m.name}${particle(m.name, '이', '가')} 추천한 가게 ${m.said.toLocaleString()}곳을 인허가 대장과 대조했습니다. 폐업 ${m.gone.length}곳: ${L.slice(
      0,
      4,
    )
      .map((x) => x.name)
      .join(', ')}.`,
    body: (root) =>
      `<div class="wrap" style="padding-top:26px"><p class="crumb"><a href="${root}ai/">AI의 동네 기억</a> / ${m.name}</p><h1>${m.name}</h1><p class="lead">추천한 집 가운데 대장에서 확인된 ${m.said.toLocaleString()}곳 중 ${m.gone.length}곳이 그 자리에서 폐업했습니다. ${old ? `가장 오래된 것은 ${ymd(old.close)}에 닫은 ${esc(old.reg.name)} ${esc(old.name)}입니다.` : ''} 최근 1년에 문 연 집은 ${m.freshPct.toFixed(1)}%입니다(전국 ${nat}%).</p></div>${L.length > 2 ? street(L.slice(0, 14), root) : ''}<div class="wrap"><ul class="list" style="margin-top:44px">${L.map((x) => li(x, root)).join('')}</ul><p class="src">출처: 가게마다 적힌 GenRank.com 페이지, ${wk} 주간 집계. 최근 4주 답에 한 번이라도 나온 가게입니다.</p></div>`,
  });
}
// 이번 주
page('week/', {
  cur: 'week',
  title: `AI가 추천했지만 폐업한 식당과 카페 ${down.length}곳 | 헛걸음`,
  desc: `${wk} 주간, AI가 추천한 가게 가운데 인허가 대장에 폐업으로 적힌 ${down.length}곳. ${down
    .slice(0, 5)
    .map((x) => x.name)
    .join(', ')} 등.`,
  ld: {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: down
      .slice(0, 50)
      .map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, url: SITE + 's/' + encodeURIComponent(x.slug) + '/' })),
  },
  body: (root) =>
    `<div class="wrap" style="padding-top:26px"><h1>셔터 내린 집</h1><p class="lead">${wk} 주간에 AI가 추천했지만, 인허가 대장에는 폐업으로 적힌 ${down.length}곳입니다. 최근에 닫은 순서입니다.</p></div>${street(down.slice(0, 14), root)}<div class="wrap"><ul class="list" style="margin-top:44px">${down.map((x) => li(x, root)).join('')}</ul><p class="src">출처: <a href="${G}/r">GenRank.com 지역 순위</a>, ${wk} 주간 집계. 매주 새 집계로 바뀝니다.</p></div>`,
});
// 지역
page('r/', {
  cur: 'r',
  title: '지역별 AI 추천 맛집, 아직 하는 곳만 | 헛걸음',
  desc: '전국 75개 지역에서 AI가 추천한 식당과 카페의 영업 여부를 인허가 대장으로 확인했습니다.',
  body: (root) =>
    `<div class="wrap" style="padding-top:26px"><h1>지역별로 보기</h1><p class="lead">AI가 추천한 집 가운데 지금 영업 중인 곳과 셔터 내린 곳을 나눠 두었습니다.</p><ul class="regs" style="margin-top:34px">${Object.values(
      R,
    )
      .sort((a, b) => a.name.localeCompare(b.name, 'ko'))
      .map((r) => {
        const c = I.filter((x) => x.region === r.slug && (x.s === 'closed' || x.s === 'moved')).length;
        return `<li><a href="${root}r/${r.slug}/">${r.name}</a>${c ? `<small>셔터 ${c}</small>` : ''}</li>`;
      })
      .join('')}</ul><p class="src">출처: <a href="${G}/r">GenRank.com 지역 순위</a>, ${wk} 주간 집계. 폐업 여부는 행정안전부 인허가 대장</p></div>`,
});
const top = (slug, leaf, k) =>
  I.filter((x) => x.region === slug && x.leaf === leaf && x.s === 'open')
    .sort((a, b) => a.rank - b.rank)
    .slice(0, k);
for (const r of Object.values(R)) {
  const d = down.filter((x) => x.region === r.slug),
    ck = pages.filter((x) => x.region === r.slug && x.s === 'check').slice(0, 8),
    D = top(r.slug, 'places-dining', 12),
    K = top(r.slug, 'places-cafes', 12);
  const pub = (L) => L.map((x) => ({ name: x.name, addr: x.lic.addr, rank: x.rank, gen: gE(x.slug) }));
  fs.writeFileSync(`${OUT}/data/r/${r.slug}.json`, JSON.stringify({ dining: pub(D.slice(0, 6)), cafes: pub(K.slice(0, 6)) }));
  const L = [...d, ...ck.slice(0, 3), ...D.slice(0, 5), ...K.slice(0, 4)];
  page(`r/${r.slug}/`, {
    cur: 'r',
    title: `${r.name} AI 추천 맛집·카페, 지금 영업하는 곳 | 헛걸음`,
    desc: `${r.name}에서 AI가 추천한 ${D.slice(0, 3)
      .map((x) => x.name)
      .join(', ')} 등이 지금도 영업하는지 인허가 대장으로 확인했습니다.${
      d.length
        ? ` 폐업 기록 ${d.length}곳: ${d
            .slice(0, 3)
            .map((x) => x.name)
            .join(', ')}.`
        : ''
    }`,
    ld: {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `${r.name} AI 추천 식당 가운데 영업 중인 곳`,
      itemListElement: D.map((x, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: { '@type': 'Restaurant', name: x.name, address: x.lic.addr },
      })),
    },
    body: (root) =>
      `<div class="wrap"><p class="crumb"><a href="${root}r/">지역별</a> / ${r.name}</p><h1>${r.name}</h1><p class="lead">${
        d.length
          ? `AI가 추천한 ${d
              .map((x) => x.name)
              .slice(0, 3)
              .join(', ')}${d.length > 3 ? ' 등 ' + d.length + '곳' : ''}은 대장에 폐업으로 적혀 있습니다. 아래 영업 중인 집으로 가세요.`
          : 'AI가 추천한 곳 가운데 폐업으로 단정할 수 있는 집은 이번 주에 없습니다.'
      }</p></div><div class="street"><div class="lane">${L.map((x, i) => shop({ ...x, cap: `<b>${LABEL[x.s]}</b><a href="${gE(x.slug)}">GenRank.com ${LEAF[x.leaf]} ${x.rank}위</a>`, href: x.path ? root + x.path : naver(r.name + ' ' + x.name), gen: 1 }, i)).join('')}</div></div><div class="wrap">${[
        'places-dining',
        'places-cafes',
      ]
        .map((l) => {
          const e = EX.filter((e) => e.region === r.slug && e.leaf === l).sort(
            (a, b) => (a.end ? 0 : 1) - (b.end ? 0 : 1) || (a.end < b.end ? -1 : 1),
          );
          return e.length ? `<section class="b"><h2>${r.name} ${LEAF[l]}, AI별 추천 유통기한</h2>${exList(e, root)}</section>` : '';
        })
        .join(
          '',
        )}${d.length ? `<section class="b"><h2>셔터 내린 집</h2><ul class="list">${d.map((x) => li(x, root)).join('')}</ul></section>` : ''}${[
        ['places-dining', D],
        ['places-cafes', K],
      ]
        .map(([l, A]) =>
          A.length
            ? `<section class="b"><h2>지금 영업 중인 ${LEAF[l]}</h2><ul class="list">${A.map((x) => `<li><span class="nm">${esc(x.name)}</span><span class="st open">영업 중</span><p>${esc(x.lic.addr)}. ${x.lic.open ? x.lic.open.slice(0, 4) + '년 인허가, ' : ''}AI 추천 ${x.rank}위.</p><div class="act"><a href="${naver(r.name + ' ' + x.name)}">지도에서 길 찾기</a><a href="${gE(x.slug)}">GenRank.com 순위</a></div></li>`).join('')}</ul><p class="src">출처: <a href="${gC(l, r.slug)}">GenRank.com ${r.name} ${LEAF[l]}</a>, ${wk} 주간 집계</p></section>`
            : '',
        )
        .join(
          '',
        )}${ck.length ? `<section class="b"><h2>전화해 보고 갈 집</h2><p class="lead">폐업 기록이 있지만 같은 가게인지 단정할 수 없는 곳입니다.</p><ul class="list">${ck.map((x) => `<li><a class="nm" href="${root}${x.path}">${esc(x.name)}</a><span class="st check">전화로 확인</span><p>${esc(x.why)}.</p></li>`).join('')}</ul></section>` : ''}</div>`,
  });
}
// 가게
for (const x of pages) {
  const r = x.reg,
    alts = top(x.region, x.leaf, 4),
    bad = x.s !== 'check',
    q = x.quotes.filter((q) => q.text).slice(0, 3),
    yrs = x.lic.open ? Math.max(0, +x.close.slice(0, 4) - +x.lic.open.slice(0, 4)) : 0,
    og = fs.existsSync(`og/s/${x.slug}.png`) ? `og/s/${encodeURIComponent(x.slug)}.png` : 'og/home.png';
  const t = bad
    ? x.s === 'moved'
      ? `${r.name} ${x.name}, 이 자리는 폐업`
      : `${r.name} ${x.name} 폐업 (${ymd(x.close).trim()})`
    : `${r.name} ${x.name}, 지금도 하나요`;
  page(x.path, {
    og,
    title: `${t} | 헛걸음`,
    desc: `${wk} 주간 AI가 ${r.name} ${LEAF[x.leaf]} ${x.rank}위로 추천한 ${x.name}. 인허가 대장의 폐업일은 ${ymd(x.close)} ${x.why || ''}`.trim(),
    body: (root) =>
      `<div class="wrap"><p class="crumb"><a href="${root}r/${x.region}/">${r.name}</a> / ${LEAF[x.leaf]}</p><div class="big"><div>${shop({ ...x, cap: cap(x) }, 0, false)}</div><div><h1 style="font-size:clamp(32px,6vw,58px)">${esc(x.name)}</h1><p class="lead">${bad ? `인허가 대장에는 <b>${ymd(x.close)} 폐업</b>으로 적혀 있습니다. ${x.why ? esc(x.why) + '.' : ''}` : `폐업 기록이 있지만 단정하지 않았습니다. ${esc(x.why)}.`}</p><dl style="margin-top:22px"><dt>대장 상호</dt><dd>${esc(x.lic.name)}</dd><dt>주소</dt><dd>${esc(x.lic.addr)}</dd><dt>영업 기간</dt><dd>${ymd(x.lic.open)} ~ ${ymd(x.close)}${yrs > 1 ? ` (${yrs}년)` : ''}</dd>${x.other ? `<dt>${x.s === 'moved' ? '다른 주소' : '지금 그 주소'}</dt><dd>${esc(x.other.name)}, ${esc(x.other.addr)}${x.other.open ? ` (${x.other.open.slice(0, 4)}년 인허가)` : ''}</dd>` : ''}<dt>AI 추천</dt><dd><a href="${gE(x.slug)}">GenRank.com ${r.name} ${LEAF[x.leaf]} ${x.rank}위</a>, 최근 4주 ${x.t4}번 물어 ${x.m4}번 나옴</dd><dt>추천한 AI</dt><dd>${esc(who(x))}</dd></dl>${q.length ? q.map((z) => `<blockquote>${esc(z.text)}<cite>${esc(z.model)}의 답, ${wk} 주간</cite></blockquote>`).join('') : ''}<p style="margin-top:20px">${bad && x.s === 'closed' ? `<a class="cta" href="#alt">대신 갈 집 보기</a>` : `<a class="cta" href="${naver((x.s === 'moved' ? x.other.addr.split(',')[0] : r.name) + ' ' + x.name)}">${x.s === 'moved' ? '다른 주소 지도 보기' : '지도에서 전화번호 보기'}</a>`}</p></div></div>${alts.length ? `<section class="b" id="alt"><h2>대신 갈 만한 ${r.name} ${LEAF[x.leaf]}</h2><ul class="list">${alts.map((y) => `<li><span class="nm">${esc(y.name)}</span><span class="st open">영업 중</span><p>${esc(y.lic.addr)}</p><div class="act"><a href="${naver(r.name + ' ' + y.name)}">지도에서 길 찾기</a><a href="${gE(y.slug)}">GenRank.com 순위</a></div></li>`).join('')}</ul><p class="src">출처: <a href="${gC(x.leaf, x.region)}">GenRank.com ${r.name} ${LEAF[x.leaf]}</a>, ${wk} 주간 집계</p></section>` : ''}</div>`,
  });
}
// 방법
page('how/', {
  cur: 'how',
  title: '폐업 판정 방법 | 헛걸음',
  desc: '영업 중인 가게를 폐업으로 잘못 찍지 않기 위해 어떤 순서로 확인하고, 언제 판단을 멈추는지 적었습니다.',
  body: (root) =>
    `<div class="wrap" style="padding-top:26px"><h1>판정 방법</h1><div class="prose"><p class="lead">멀쩡히 장사하는 집을 폐업으로 찍는 것이 가장 나쁜 실수입니다. 그래서 의심스러우면 폐업이라고 하지 않습니다.</p><h2>이런 순서로 봅니다</h2><ol><li>GenRank.com에서 이번 주 AI가 추천한 식당과 카페 이름을 받습니다.</li><li>같은 지역 인허가 대장에 그 이름으로 영업 중인 곳이 하나라도 있으면 영업 중입니다.</li><li>폐업 기록만 있으면 아래를 하나씩 확인합니다. 하나라도 걸리면 폐업 대신 "전화로 확인"으로 둡니다.</li></ol><h2>판단을 멈추는 경우</h2><ul><li>같은 이름의 다른 지점이 영업 중일 때</li><li>같은 주소에 비슷한 이름의 가게가 영업 중일 때</li><li>폐업 무렵 같은 자리에 새 인허가가 나서 이름이나 주인만 바뀐 것일 수 있을 때</li><li>전국에 흔한 상호이거나 이름이 두 글자뿐일 때</li><li>폐업 기록이 2023년 이전이라 다른 가게일 수 있을 때</li></ul><p>이번 주에는 폐업 기록만 나온 ${(down.length + n('check')).toLocaleString()}건 가운데 ${n('check')}건을 이 기준으로 걸러 내고, ${down.length}곳만 남겼습니다.</p><h2>알 수 없는 것</h2><p>휴업, 임시휴무, 이전 예정, 영업시간은 대장에 없습니다. 상호를 다르게 등록한 가게는 찾지 못합니다. AI가 추천한 ${I.length.toLocaleString()}건 가운데 ${(n('unknown') + n('similar')).toLocaleString()}건이 그랬습니다. 이름이 같아도 다른 가게일 가능성은 남습니다.</p><h2>자료</h2><p><a href="${G}/r">출처: GenRank.com</a> 지역 순위 (${V.windowFrom.replace(/-/g, '. ')} ~ ${wk}). AI 추천 순위는 맛이나 매출이 아니라 AI 답변에 나온 정도입니다.</p><p><a href="https://www.data.go.kr/data/15045016/fileData.do">행정안전부 식품 인허가 자료</a>: 일반음식점, 휴게음식점, 제과점영업. 영업 중 ${META.open.toLocaleString()}건, 2023년 이후 폐업 ${META.closed.toLocaleString()}건을 씁니다.</p><p>붙여 넣은 글은 서버로 보내지 않습니다. 확인은 이용자의 브라우저 안에서 끝나고, 지켜보는 집 목록도 그 기기에만 남습니다.</p></div></div>`,
});
// 브라우저용 자료
const kn = pages.map((x) => ({
  n: norm(x.name),
  raw: x.name,
  s: x.s,
  close: x.close.replace(/-/g, ''),
  addr: x.lic.addr,
  since: (x.lic.open || '').replace(/-/g, ''),
  why: x.why,
  leaf: x.leaf,
  href: x.path,
  gen: gE(x.slug),
  rank: x.rank,
  other: x.other && { name: x.other.name, addr: x.other.addr },
}));
const match = (r) => {
  const n = r.nameKo.replace(/(광역시|특별자치시|특별자치도)$/, '').split(' ');
  for (const k in short) if (r.slug.startsWith(k)) return [short[k], ...n];
  return n;
};
fs.writeFileSync(
  OUT + '/data/known.json',
  JSON.stringify({
    week: V.week,
    items: kn,
    regions: Object.values(R)
      .sort((a, b) => b.slug.includes('-') - a.slug.includes('-'))
      .map((r) => ({ slug: r.slug, name: r.name, match: match(r), gen: `${G}/r/${r.slug}` })),
  }),
);
// 붙여 넣은 답의 가게에 'GenRank에서 이 집을 추천한 AI'를 붙이는 자료
const AI = Object.values(MODEL);
fs.mkdirSync(OUT + '/data/a', { recursive: true });
for (const r of Object.values(R)) {
  const items = {};
  for (const x of I.filter((x) => x.region === r.slug).sort((a, b) => b.rank - a.rank)) {
    const ai = x.models.map((m) => AI.indexOf(MODEL[m])).filter((i) => i >= 0);
    if (ai.length) items[norm(x.name)] = { ai, rank: x.rank, kind: LEAF[x.leaf], gen: gE(x.slug) };
  }
  fs.writeFileSync(`${OUT}/data/a/${r.slug}.json`, JSON.stringify({ week: V.week, ai: AI, items }));
}
fs.writeFileSync(OUT + '/data/regions.json', JSON.stringify([...META.sgg].sort((a, b) => a.localeCompare(b, 'ko'))));
fs.copyFileSync('data/example.json', OUT + '/data/example.json');
fs.writeFileSync(
  OUT + '/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${u}</loc><lastmod>${V.week}</lastmod></url>`).join('')}</urlset>`,
);
fs.writeFileSync(OUT + '/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
fs.writeFileSync(OUT + '/.nojekyll', '');
fs.writeFileSync('data/down.json', JSON.stringify(down.map((x) => ({ name: x.name, slug: x.slug, close: x.close, s: x.s, reg: x.reg.name }))));
console.log('pages', urls.length, 'down', down.length, 'check', n('check'), 'known', known, 'total', I.length);
