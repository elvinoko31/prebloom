const CACHE_NAME='prebloom-web-v17';
const CORE_FILES=['./','./index.html','./styles.css?v=7','./chat.css?v=15','./web.css?v=17','./app.js?v=17','./chat-ui.js?v=15','./theme.js?v=10','./locales.js?v=17','./i18n.js?v=14','./manifest.webmanifest','./prebloom-logo.png'];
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
