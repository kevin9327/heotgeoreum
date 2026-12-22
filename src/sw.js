// 다른 앱에서 '공유 → 헛걸음'으로 보낸 글을 받는다. 글은 서버로 가지 않고 이 기기 안에서 주소의 # 뒤로 넘긴다.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url),
    home = new URL('./', self.location);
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
