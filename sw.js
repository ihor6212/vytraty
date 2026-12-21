// Дає програмі відкриватися без інтернету.
// З інтернетом завжди бере найновішу версію, без нього останню збережену.
const CACHE = 'vytraty-1';
const FILES = ['./', 'manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('vytraty-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  // Курс валют та інші чужі адреси не чіпаємо
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const fresh = fetch(e.request.url, { cache: 'no-cache' }).then(async answer => {
    if (answer.ok) await (await caches.open(CACHE)).put(e.request.url, answer.clone());
    return answer;
  });
  const saved = () => caches.match(e.request.url, { ignoreSearch: true });
  // Якщо інтернет поганий, чекаємо 4 секунди і показуємо збережене
  const slow = new Promise(done => setTimeout(done, 4000)).then(saved).then(hit => hit || fresh);
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(Promise.race([fresh, slow]).catch(async () => (await saved()) || Response.error()));
});
