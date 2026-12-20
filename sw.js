/* TITAN FIX — service worker
   يخلي النظام يفتح ويشتغل بعد أول تحميل حتى لو النت قطع.
   غيّر رقم النسخة (CACHE) مع كل تحديث للتطبيق. */

const CACHE = 'titan-fix-v3';
const RT = 'titan-fix-rt-v3';

const SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE && k !== RT).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // صفحات التنقل: من الشبكة الأول، ولو النت قطع نرجّع النسخة المحفوظة
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html').then((hit) => hit || caches.match('./')))
    );
    return;
  }

  // باقي الملفات: من الكاش الأول (أسرع وأشغل أوفلاين)، وبنحدّث الكاش في الخلفية
  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        const sameOrigin = new URL(req.url).origin === self.location.origin;
        if (res && (res.ok || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(sameOrigin ? CACHE : RT).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});
