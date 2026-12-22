// 페이지마다 다른 제목, 설명, 공유 그림을 넣는다. build.mjs가 455쪽을 만들 때마다 부른다.
//   지역  r/seoul-seongdong/     "서울 성동구 AI 추천 맛집·카페, 지금 영업하는 곳"
//   가게  s/울트라-마린-jeju/      "제주 울트라 마린 폐업 (2026. 6. 4.)"  공유 그림 og/s/울트라-마린-jeju.png
//   AI    ai/claude-haiku-5-5/   "Claude가 추천한 폐업 식당과 카페"      공유 그림 og/ai.png
import { esc } from './shop.mjs';
export const head = ({ title, desc, url, og, j, root, SITE, icon }) => `<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#d9e2e3">
<link rel="manifest" href="${root}manifest.webmanifest">
<link rel="apple-touch-icon" href="${root}icon-192.png">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(icon.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'))}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Do+Hyeon&family=Gowun+Batang:wght@700&family=IBM+Plex+Sans+KR:wght@400;600&family=Jua&family=Song+Myung&family=Yeon+Sung&display=swap">
<link rel="stylesheet" href="${root}style.css">
<link rel="stylesheet" href="${root}phone.css" media="(max-width: 560px)">${j ? `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>` : ''}`;
