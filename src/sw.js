// 1. 다른 앱에서 '공유 → 헛걸음'으로 보낸 글을 받는다. 글은 서버로 가지 않고 이 기기 안에서 주소의 # 뒤로 넘긴다.
// 2. 약속한 집과 지켜보는 집을 하루에 한 번쯤 다시 확인해, 상태가 바뀌었을 때만 알린다. 확인도 이 기기 안에서 한다.
import { Engine, recheck } from './engine.mjs';
const home = new URL('./', self.location),
  BOX = 'heot-box',
  KEY = home.href + 'box.json';
const LABEL = { closed: '폐업 기록이 생겼습니다', moved: '다른 주소로 옮겼습니다', check: '전화로 확인이 필요합니다', open: '영업 중입니다' };
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'POST' || u.origin !== home.origin || u.pathname !== home.pathname + 'share') return;
  e.respondWith(
    e.request
      .formData()
      .then((f) => {
        const t = [f.get('text'), f.get('title')].map((x) => String(x || '').trim()).find(Boolean) || '';
        return Response.redirect(home.href + (t ? '#q=' + encodeURIComponent(t.slice(0, 12000)) : ''), 303);
      })
      .catch(() => Response.redirect(home.href, 303)),
  );
});
// 화면이 넘겨준 목록: [{ n, name, g, s }]
const read = async () => (await (await caches.open(BOX)).match(KEY))?.json() ?? [];
const write = async (L) => (await caches.open(BOX)).put(KEY, new Response(JSON.stringify(L)));
const run = async (first) => {
  const L = await recheck(await read(), new Engine(home.href + 'data/')),
    diff = L.filter((x) => x.now !== x.s && LABEL[x.now]);
  if (first)
    await self.registration.showNotification('헛걸음 알림을 켰습니다', {
      body: `${L.length}곳을 지켜봅니다. ${diff.length ? '' : '지금은 달라진 집이 없습니다.'}`,
      icon: 'icon-192.png',
      tag: 'heot-on',
      data: '',
    });
  for (const x of diff)
    await self.registration.showNotification(`${x.name}: ${LABEL[x.now]}`, {
      body: '가려던 집의 인허가 대장 기록이 바뀌었습니다. 나서기 전에 확인하세요.',
      icon: 'icon-192.png',
      tag: 'heot-' + x.n,
      data: '#q=' + encodeURIComponent(x.name) + '&r=' + encodeURIComponent(x.g),
    });
  await write(L.map(({ now, ...x }) => ({ ...x, s: LABEL[now] ? now : x.s })));
};
self.addEventListener('periodicsync', (e) => e.tag === 'heot-check' && e.waitUntil(run()));
self.addEventListener('message', (e) => {
  if (e.data?.box) e.waitUntil(write(e.data.box).then(() => e.data.first && run(true)));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.openWindow(home.href + (e.notification.data || '')));
});
