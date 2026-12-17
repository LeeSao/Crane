const CACHE = 'diaobi-v6.0.1';

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(async c => {
      await c.addAll(['./', './index.html', './index2.html']).catch(() => {});
      await c.add('./main.png').catch(() => {});
      await c.add('./jib.png').catch(() => {});
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.请求.method !== 'GET') return;

  e.respondWith(
    fetch(e.请求)
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.请求, copy)).catch(() => {});
        return res;
      })
      .catch(() => {
        return caches.match(e.请求).then(cached => {
          if (cached) return cached;

          // 页面请求离线回退
          if (e.请求.mode === 'navigate') {
            return caches.match('./index.html');
          }

          return caches.match('./main.png');
        });
      })
  );
});
