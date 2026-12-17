const CACHE = 'diaobi-v6.0.4'; // 每次改资源记得 +1

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.png',
  './main.png',
  './jib.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(async c => {
      // 逐个 add，单个失败不影响其它
      for (const url of ASSETS) {
        await c.add(url).catch(() => {});
      }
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
  if (e.request.method !== 'GET') return;

  e.respondWith((async () => {
    // 1) 网络请求 + 1.5s 超时 race
    const network = fetch(e.request).then(res => {
      // 只缓存同源成功响应，避免污染缓存
      if (res && res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      }
      return res;
    });

    const timeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), 1500)
    );

    try {
      // 网络优先，超时则回退缓存
      return await Promise.race([network, timeout]);
    } catch {
      // 2) 离线/超时回退缓存
      const cached = await caches.match(e.request);
      if (cached) return cached;

      // 3) 页面导航离线回退
      if (e.request.mode === 'navigate') {
        const fallback = await caches.match('./index.html');
        if (fallback) return fallback;
        const root = await caches.match('./');
        if (root) return root;
        return new Response('离线且无缓存', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }

      // 4) 图片类资源回退到示意图
      const url = new URL(e.request.url);
      if (/\.(png|jpg|jpeg|webp|svg)$/i.test(url.pathname)) {
        const img = await caches.match('./main.png');
        if (img) return img;
      }

      // 5) 其他资源返回 404，避免把图片当 JS/CSS 返回
      return new Response('', { status: 404 });
    }
  })());
});