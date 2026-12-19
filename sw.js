importScripts('./img-fallback.js');

const CACHE = 'diaobi-v6.11.0';

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.png',
  './main.png',
  './main1.png',
  './jib.png',
  './jib1.png',
  './img-fallback.js'
];

const MAIN_PNG_B64  = self.MAIN_PNG_B64  || '';
const MAIN1_PNG_B64 = self.MAIN1_PNG_B64 || '';
const JIB_PNG_B64   = self.JIB_PNG_B64   || '';
const JIB1_PNG_B64  = self.JIB1_PNG_B64  || '';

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
        let b64 = '';
        if (/main1\.png$/i.test(url.pathname)) b64 = MAIN1_PNG_B64;
        else if (/jib1\.png$/i.test(url.pathname)) b64 = JIB1_PNG_B64;
        else if (/jib\.png$/i.test(url.pathname)) b64 = JIB_PNG_B64;
        else b64 = MAIN_PNG_B64;

        if (b64) {
          const mime = b64.slice(5, b64.indexOf(';'));
          return new Response(b64ToBlob(b64, mime), {
            headers: { 'Content-Type': mime }
          });
        }

        const fallback = await caches.match('./main.png');
        if (fallback) return fallback;
      }

      return new Response('', { status: 404 });
    }
  })());
});