// Guarda el juego entero en el móvil para que funcione sin internet. build.mjs rellena las listas; en local no se usa.
// Con internet manda la web, así que un cambio se ve al abrir; sin internet, o si tarda más de WAIT, se abre lo guardado.
const GAME = [], MUSIC = [], PAGE = '/', WAIT = 3000, any = { ignoreVary: true };
const box = () => caches.open('tower-boss'), saved = async f => (await box()).match(f, any);
const keep = async f => { if (!await saved(f)) await (await box()).add(f); };   // los nombres llevan huella: si ya está, es el mismo

self.addEventListener('install', e => e.waitUntil((async () => {
  const page = await fetch(PAGE, { cache: 'no-cache' }); if (!page.ok || !(await page.clone().text()).includes(GAME[0].slice(1))) throw new Error('La web está cambiando de versión: se guarda en la próxima visita');
  await Promise.all(GAME.map(keep)); await (await box()).put(PAGE, page); self.skipWaiting();   // la página, lo último: así nunca pide algo que falte
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const c = await box(), now = new Set([PAGE, ...GAME, ...MUSIC].map(f => new URL(f, location).href));
  for (const r of await c.keys()) if (!now.has(r.url)) await c.delete(r);   // lo de versiones anteriores
  await clients.claim();
})()));
self.addEventListener('message', e => e.waitUntil((async () => { for (const f of MUSIC) await keep(f); })().catch(() => {})));   // la música, aparte y de una en una: si se corta, sigue en la próxima visita
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate') { if (u.pathname === PAGE || u.pathname === '/index.html') e.respondWith(open(r)); }
  else if (u.pathname.startsWith('/a/')) e.respondWith(saved(u.href).then(f => f || fetch(r)));
});
async function open(r) {
  const old = await saved(PAGE), web = fetch(r); if (!old) return web;
  return Promise.race([web.then(w => w.status < 500 ? w : old), new Promise(ok => setTimeout(ok, WAIT, old))]).catch(() => old);
}
