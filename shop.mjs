// 점포 한 칸을 그린다. 빌드(정적 HTML)와 브라우저(확인 결과)가 같은 코드를 쓴다.
const SIGN = [
  ['#a62b1f', '#fff4da'],
  ['#1f5b45', '#f7f3df'],
  ['#20395c', '#ffffff'],
  ['#e8b321', '#1c1a12'],
  ['#f3eee0', '#7b1d14'],
  ['#2b2b2b', '#f5d97a'],
  ['#7a3f1d', '#fff1d6'],
  ['#dfe7e4', '#123f5e'],
  ['#c4511b', '#ffffff'],
  ['#3a6d86', '#ffffff'],
];
const FACE = ['"Black Han Sans"', '"Do Hyeon"', '"Jua"', '"Song Myung"', '"Gowun Batang"', '"Yeon Sung"'];
const WALL = ['#cfc8bb', '#b9a490', '#bfc6c4', '#a99c8d', '#d6d2c8', '#9b8578'];
export const hash = (s) => {
  let x = 2166136261;
  for (const c of s) x = Math.imul(x ^ c.codePointAt(0), 16777619) >>> 0;
  return x;
};
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const ymd = (d) => (d ? d.replace(/-/g, '').replace(/(\d{4})(\d\d)(\d\d)/, (_, y, m, x) => `${y}. ${+m}. ${+x}.`) : '');
const inside = [
  (c) =>
    `<rect width="228" height="186" fill="#ffe2a6"/><path d="M0 0h228v30H0z" fill="${c}"/><path d="M0 30h38v26H0zM76 30h38v26H76zM152 30h38v26h-38z" fill="${c}"/><path d="M38 30h38v26H38zM114 30h38v26h-38zM190 30h38v26h-38z" fill="#fff6e2"/><path d="M12 72h136v82H12z" fill="#ffcf74"/><path d="M12 112h136v3H12zM78 72h4v82h-4z" fill="#6b4b2a"/><path d="M34 132h36v22H34zM94 132h36v22H94z" fill="#8a5a2f"/><circle cx="52" cy="92" r="9" fill="#fff8e0"/><circle cx="112" cy="92" r="9" fill="#fff8e0"/><path d="M160 66h56v120h-56z" fill="#6b4b2a"/><path d="M167 74h42v66h-42z" fill="#ffd88d"/><path d="M200 146h5v14h-5z" fill="#e8d7b0"/><path d="M0 160h160v26H0z" fill="#8d7a63"/>`,
  (c) =>
    `<rect width="228" height="186" fill="#dfeae4"/><path d="M0 0h228v186H0z" fill="#29403a"/><path d="M10 12h142v146H10z" fill="#f4e3bd"/><path d="M10 104h142v54H10z" fill="#7b4f30"/><path d="M10 98h142v8H10z" fill="#3b2618"/><path d="M44 12v24M81 12v24M118 12v24" stroke="#222" stroke-width="2"/><path d="M34 46a10 10 0 0 1 20 0zM71 46a10 10 0 0 1 20 0zM108 46a10 10 0 0 1 20 0z" fill="${c}"/><path d="M98 76h32v22H98z" fill="#8c979a"/><path d="M26 82h12v16H26zM42 86h9v12h-9z" fill="#fff"/><path d="M162 12h56v174h-56z" fill="#f4e3bd"/><path d="M162 12h56v174h-56z" fill="none" stroke="#29403a" stroke-width="7"/><path d="M168 100h5v20h-5z" fill="#29403a"/><path d="M10 158h142v28H10z" fill="#1d2f2a"/>`,
  (c) =>
    `<rect width="228" height="186" fill="#3d3a36"/><path d="M8 10h100v138H8zM120 10h100v176H120z" fill="#ffd98f"/><path d="M8 58h100M58 10v138" stroke="#3d3a36" stroke-width="5"/><path d="M170 10v176" stroke="#3d3a36" stroke-width="5"/><path d="M18 22h32v28H18z" fill="${c}"/><path d="M66 70h34v40H66z" fill="#fffbe9"/><path d="M71 78h24M71 86h24M71 94h16" stroke="#7a7466" stroke-width="3"/><path d="M160 96h5v18h-5zM175 96h5v18h-5z" fill="#3d3a36"/><path d="M8 148h100v38H8z" fill="#77675a"/><path d="M16 132c4-16 22-16 26 0z" fill="#3f7a4c"/><path d="M20 132h18v16H20z" fill="#b1562f"/>`,
  (c) =>
    `<rect width="228" height="186" fill="#5b3a24"/><path d="M8 12h212v40H8z" fill="#f7e7c1"/><path d="M14 12v40M34 12v40M54 12v40M74 12v40M94 12v40M114 12v40M134 12v40M154 12v40M174 12v40M194 12v40M214 12v40" stroke="#5b3a24" stroke-width="2.5"/><path d="M8 58h136v84H8z" fill="#ffc766"/><path d="M8 118h136v24H8z" fill="#8a5730"/><path d="M24 104h26l-4 14H28zM68 104h26l-4 14H72zM112 104h20l-4 14h-12z" fill="#fff"/><path d="M34 98q3-7 0-13M80 98q3-7 0-13M121 98q3-7 0-13" stroke="#fff" stroke-width="2.4" fill="none"/><path d="M152 58h68v128h-68z" fill="#7d5233"/><path d="M160 66h52v74h-52z" fill="#ffdf9d"/><path d="M160 66h52v24h-52z" fill="${c}"/><path d="M8 142h136v44H8z" fill="#46301f"/>`,
  (c) =>
    `<rect width="228" height="186" fill="#c7d2cf"/><path d="M8 10h146v150H8z" fill="#fdf0d0"/><path d="M8 86h146v4H8zM8 122h146v4H8z" fill="#9c7a55"/><path d="M18 70h20v16H18zM46 66h16v20H46zM70 72h24v14H70zM104 64h14v22h-14zM126 70h20v16h-20z" fill="#d79a54"/><path d="M20 108a10 9 0 0 1 20 0v14H20zM50 108a10 9 0 0 1 20 0v14H50zM80 108a10 9 0 0 1 20 0v14H80zM112 108a10 9 0 0 1 20 0v14h-20z" fill="#b9743a"/><path d="M8 10h146v26H8z" fill="${c}"/><path d="M8 36h18v10H8zM44 36h18v10H44zM80 36h18v10H80zM116 36h18v10h-18z" fill="${c}"/><path d="M164 10h56v176h-56z" fill="#fdf0d0"/><path d="M164 10h56v176h-56z" fill="none" stroke="#5f7a74" stroke-width="7"/><path d="M171 100h5v22h-5z" fill="#5f7a74"/><path d="M8 160h146v26H8z" fill="#8ba19b"/>`,
];
export function shop(s, i = 0, link = true) {
  const h = hash(s.name),
    [bg, fg] = SIGN[h % SIGN.length],
    n = [...s.name].length,
    w = n > 9 ? 'w' : n < 4 && h % 3 == 0 ? 'n' : '';
  const fs = n < 4 ? 33 : n < 6 ? 29 : n < 9 ? 25 : n < 13 ? 21 : 17,
    cafe = /cafes/.test(s.leaf || '') || /카페|커피|coffee|cafe|베이커리|빵|제과|디저트/i.test(s.name),
    v = cafe ? [1, 4, 2][(h >>> 7) % 3] : [0, 3, 2][(h >>> 7) % 3],
    dn = s.s !== 'open';
  const note = s.s === 'moved' ? '이 자리 폐업' : '폐업',
    cap = s.cap ?? '';
  const pic = `<div class="up" style="--h:${34 + ((h >>> 5) % 58)}px"></div><div class="sign">${esc(s.name)}</div><div class="front"><svg viewBox="0 0 228 186" preserveAspectRatio="none" aria-hidden="true">${inside[v](bg)}</svg>${dn ? `<div class="shut">${s.s === 'check' ? '' : `<div class="note"><b>${note}</b>${ymd(s.close)}</div>`}</div>` : ''}</div>`,
    body = pic + `<div class="cap">${cap}</div>`;
  const st = `--i:${i};--sign:${bg};--fg:${fg};--ff:${FACE[(h >>> 3) % FACE.length].replace(/"/g, "'")},sans-serif;--fs:${fs}px;--wallc:${WALL[(h >>> 9) % WALL.length]};--rot:${(((h >>> 11) % 50) - 25) / 10}deg`;
  if (link && s.href && s.gen)
    return `<div class="shop ${s.s} ${w}" style="${st}"><a class="pic" href="${s.href}" aria-label="${esc(s.name)} 자세히 보기">${pic}</a><div class="cap">${cap}</div></div>`;
  return link && s.href
    ? `<a class="shop ${s.s} ${w}" style="${st}" href="${s.href}">${body}</a>`
    : `<div class="shop ${s.s} ${w}" style="${st}">${body}</div>`;
}
