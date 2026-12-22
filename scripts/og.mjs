// 공유 이미지(1200x630)를 가게 그림 그대로 찍는다. 크롬이 있는 컴퓨터에서만 실행: node scripts/og.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { shop, ymd, esc } from '../src/shop.mjs';
const CH = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'og-'));
const css = fs.readFileSync('src/style.css', 'utf8'),
  font = (fs.readFileSync('src/head.mjs', 'utf8').match(/https:\/\/fonts\.googleapis\.com\/css2[^"]+/) || [''])[0];
const down = JSON.parse(fs.readFileSync('data/down.json'));
fs.mkdirSync('og/s', { recursive: true });
const wrap = (b) => `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${font}"><style>${css}
html,body{margin:0;width:1200px;height:630px;overflow:hidden}*{animation:none!important;transition:none!important}.shut{transform:none!important}.cap{display:none!important}
.f{position:relative;width:1200px;height:630px;background:var(--sky)}.f .road{position:absolute;left:0;right:0;bottom:0;height:52px;background:var(--road)}
.f .lane{position:absolute;left:0;bottom:52px;display:flex;align-items:flex-end;transform-origin:left bottom;padding:0}
.t{position:absolute;left:64px;top:44px;font:400 74px/1.12 "Black Han Sans"}.one .t{left:590px;top:120px;width:560px;font-size:74px}.one .d{position:absolute;left:590px;top:320px;width:560px;font-size:31px;line-height:1.5}.one .d b{color:#c8321f}.b{position:absolute;right:56px;top:48px;font:400 34px "Black Han Sans"}
</style><body>${b}</body>`;
const shot = (h, o) => {
  const f = path.join(tmp, 'x.html');
  fs.writeFileSync(f, h);
  execFileSync(
    CH,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--user-data-dir=' + path.join(tmp, 'p'),
      '--window-size=1200,630',
      '--virtual-time-budget=4000',
      '--screenshot=' + path.resolve(o),
      'file://' + f,
    ],
    { stdio: 'ignore', timeout: 60000 },
  );
};
const S = down.filter((x) => x.s === 'closed' && [...x.name].length < 9);
shot(
  wrap(
    `<div class="f"><div class="t">이 AI 맛집 추천,<br>몇 년 전 동네일까?</div><div class="b">헛걸음</div><div class="lane" style="transform:scale(.99)">${S.slice(
      0,
      6,
    )
      .map((x, i) => shop({ ...x, cap: '' }, i, false))
      .join('')}</div><div class="road"></div></div>`,
  ),
  'og/home.png',
);
const mem = JSON.parse(fs.readFileSync('data/memory.json'));
shot(
  wrap(
    `<style>.mem{position:absolute;left:64px;right:64px;top:226px;margin:0}.mem li{padding:12px 0;grid-template-columns:270px 130px 1fr}.mem h3{font-size:31px}.mem .n b{font-size:52px}.mem .w{display:none}.sh i{width:13px;height:30px}</style><div class="f"><div class="t">AI 추천 1,000곳 가운데<br>문 닫은 집</div><div class="b">헛걸음</div>${mem}</div>`,
  ),
  'og/ai.png',
);
const only = process.argv[2] ? +process.argv[2] : 1e9;
let k = 0;
for (const x of down) {
  if (k++ >= only) break;
  const o = `og/s/${x.slug}.png`;
  if (fs.existsSync(o)) continue;
  shot(
    wrap(
      `<div class="f one"><div class="lane" style="left:64px;transform:scale(1.7)">${shop({ ...x, cap: '' }, 0, false)}</div><div class="t">${esc(x.name)}</div><div class="d">${esc(x.reg)}에서 AI가 추천한 집.<br>대장에는 <b>${ymd(x.close)} 폐업</b></div><div class="b">헛걸음</div><div class="road"></div></div>`,
    ),
    o,
  );
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log('og', k);
