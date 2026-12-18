// 앱 껍데기만 저장해 두고, 화면 파일은 항상 새 버전을 먼저 받아 와요(오프라인이면 저장본).
const CACHE = 'modu-birthday-v23';
const SHELL = [
  './', './index.html', './style.css', './app.js',
  './lib/birthday.js', './lib/births.js', './lib/notify.js', './lib/fun.js', './lib/store.js', './lib/share.js', './lib/saju.js', './lib/fun-data.js', './lib/fortune.js', './lib/board.js', './lib/board-api.js', './lib/account.js', './lib/home.js', './lib/sync.js', './config.js',
  './vendor/korean-lunar-calendar.mjs',
  './icons/icon-192-v3.png', './icons/icon-512-v3.png',
  ...['cake', 'gift', 'balloons', 'hat', 'letter', 'calendar', 'friends', 'moon', 'flowers', 'polaroid', 'popper', 'star'].map((n) => `./icons/stickers/${n}.webp`),
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('./index.html'))),
  );
});
