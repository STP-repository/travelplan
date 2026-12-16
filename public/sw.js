const SHELL = 'world-trip-shell-v13';
const files = ['/planner', '/app.js', '/multi-day.js', '/day-preferences.js', '/trip-bulk-delete.js', '/style.css', '/brand.css', '/logo.png'];
self.addEventListener('install',event => {
  event.waitUntil((async () => {
    const planner = await fetch('/planner', {cache:'reload'});
    if (!planner.ok || !(await planner.clone().text()).includes('src="/app.js"')) {
      throw new Error('Planner shell unavailable');
    }
    const cache = await caches.open(SHELL);
    await cache.addAll(files.filter(path => path !== '/planner'));
    await cache.put('/planner', planner);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event => {
  event.waitUntil((async () => {
    const previous = (await caches.keys()).filter(name => name.startsWith('world-trip-shell-') && name !== SHELL);
    await Promise.all(previous.map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !files.includes(url.pathname)) return;
  event.respondWith((async () => {
    try { return await fetch(event.request); }
    catch {
      const cached = await caches.match(url.pathname,{cacheName:SHELL});
      return cached ?? Response.error();
    }
  })());
});





