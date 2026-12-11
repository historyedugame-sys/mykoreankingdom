/* 나의 나라 - 인터넷 없이도 열리게 해 주는 파일
   인터넷이 되면 항상 깃허브의 최신 게임을 받아 오고(그리고 휴대폰에 저장),
   인터넷이 끊기면 마지막으로 저장해 둔 게임을 보여 줍니다. */
const CACHE = 'nara-v6';
const CORE = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'splash.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 글꼴(구글): 저장해 둔 것을 먼저 쓰고, 뒤에서 새로 받아 둠
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }

  if (url.origin !== location.origin) return;
  if (req.headers.has('range')) return;   // 로고 영상처럼 나눠 받는 파일은 휴대폰이 직접 받게 둠

  // 게임 파일: 인터넷이 되면 최신 파일, 안 되면 저장해 둔 파일
  e.respondWith(
    fetch(req).then(r => {
      if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return r;
    }).catch(async () => {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match('index.html');
      return Response.error();
    })
  );
});
