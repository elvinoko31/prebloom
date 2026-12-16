const CACHE_NAME='prebloom-web-v6';
const CORE_FILES=['./','./index.html','./styles.css','./chat.css','./web.css?v=6','./app.js','./theme.js','./manifest.webmanifest','./prebloom-logo.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(CORE_FILES))));
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const isCore = CORE_FILES.some(path => new URL(path, self.registration.scope).href === event.request.url);
  if (!isCore) return;
  event.respondWith(fetch(event.request).catch(async () => {
    const cache = await caches.open(CACHE_NAME);
    return (await cache.match(event.request)) || Response.error();
  }));
});
