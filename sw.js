importScripts('./img-fallback.js');

const CACHE = 'diaobi-v6.4.0';

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.png',
  './main.png',
  './jib.png',
  './img-fallback.js'
];

const MAIN_PNG_B64 = self.MAIN_PNG_B64 || '';
const JIB_PNG_B64  = self.JIB_PNG_B64  || '';

function b64ToBlob(dataUrl, mime) {
  const base64 = dataUrl.split(',')[1] || '';
  const bin = atob(base64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(async c => {
      for (const url of ASSETS) {
        await c.add(url).catch(() => {});
      }
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE).map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  const req = e.request;
  const url = new URL(req.url);

  if (url.origin !== self.location.origin) {
    e.respondWith(fetch(req).catch(() => new Response('', { status: 503 })));
    return;
  }

  e.respondWith((async () => {
    const network = fetch(req).then(res => {
      if (res && res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    });

    const timeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), 1500)
    );

    try {
      return await Promise.race([network, timeout]);
    } catch {
      const cached = await caches.match(req);
      if (cached) return cached;

      if (req.mode === 'navigate') {
        return (
          await caches.match('./index.html') ||
          await caches.match('./') ||
          new Response('离线且无缓存', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          })
        );
      }

      if (/\.(png|jpg|jpeg|webp|svg)$/i.test(url.pathname)) {
        const isJib = /jib\.png$/i.test(url.pathname);
        const b64 = isJib ? JIB_PNG_B64 : MAIN_PNG_B64;
        if (b64) {
          const mime = b64.slice(5, b64.indexOf(';'));
          return new Response(b64ToBlob(b64, mime), {
            headers: { 'Content-Type': mime }
          });
        }

        const img = await caches.match('./main.png');
        if (img) return img;
      }

      return new Response('', { status: 404 });
    }
  })());
});