// Sin internet: node tools/offline.mjs (antes, npm run build). Sirve dist/, lo abre una vez, apaga el servidor y juega con lo guardado.
import { createRequire } from 'module'; import http from 'node:http'; import { readFileSync, readdirSync } from 'node:fs'; import { extname, dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire('/')('playwright'), DIST = join(dirname(fileURLToPath(import.meta.url)), '../dist'), TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
const juego = readdirSync(DIST + '/a').find(f => f.startsWith('juego.')), nuevo = 'juego.0000000000.js';
let server, socks = new Set(), mode = 'v1', slow = 0, asked = [], bad = 0; const ok = (c, m) => { console.log((c ? 'OK  ' : 'MAL ') + m); if (!c) bad++; };
const up = port => new Promise(r => { server = http.createServer(async (q, s) => {   // v2: otra versión del juego · media: el guardián es el nuevo y la página aún la vieja
  let p = new URL(q.url, 'http://x').pathname; if (p === '/') p = '/index.html'; asked.push(p); if (slow && p === '/index.html') await new Promise(f => setTimeout(f, slow));
  try { let b = readFileSync(DIST + (p === '/a/' + nuevo ? '/a/' + juego : p)); if ((p === '/index.html' && mode === 'v2') || (p === '/sw.js' && mode !== 'v1')) b = b.toString().replaceAll(juego, nuevo); if (p === '/a/' + juego && mode === 'v2') throw 0;
    s.writeHead(200, { 'Content-Type': TYPE[extname(p)] || 'application/octet-stream', 'Vary': 'Origin', 'Cache-Control': p.startsWith('/a/') ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate' }); s.end(b); } catch { s.writeHead(404); s.end(); } });
  server.on('connection', c => { socks.add(c); c.on('close', () => socks.delete(c)); }); server.listen(port, '127.0.0.1', () => r(server.address().port)); });
const down = () => new Promise(r => { server.close(r); for (const c of socks) c.destroy(); });
const port = await up(0), URL0 = `http://localhost:${port}/`, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'es-ES' });
const box = p => p.evaluate(async () => (await (await caches.open('tower-boss')).keys()).map(r => new URL(r.url).pathname).sort());
const visit = async (path = '') => { const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); const t = Date.now(); await p.goto(URL0 + path, { waitUntil: 'commit' }); await p.waitForFunction(() => window.__dev, null, { timeout: 30000 }); p.ms = Date.now() - t; p.js = await p.evaluate(() => document.querySelector('script[type=module]').getAttribute('src')); return p; };
const until = async (p, f, s = 15) => { for (let i = 0; i < s * 5; i++) { if (f(await box(p))) return true; await p.waitForTimeout(200); } return false; };

let p = await visit(); ok(await until(p, k => k.length === 11), 'a la primera visita se guarda todo: página, código, logo, letras y música · ' + (await box(p)).length + ' archivos');
await p.evaluate(() => { const D = __dev; D.save.d.runs = 5; D.save.d.zone = 10; D.save.d.capital = 777; localStorage.setItem('imperio-a-cuestas-1', JSON.stringify(D.save.d)); }); await p.close();

await down(); let dead = false; await fetch(URL0).catch(() => { dead = true; }); ok(dead, 'servidor apagado');
p = await visit(); ok(!p.errs.length, 'sin internet se abre · ' + p.ms + ' ms ' + p.errs); ok(await p.evaluate(() => __dev.save.d.capital) === 777, 'con el progreso guardado');
ok(await p.evaluate(async () => { await document.fonts.ready; return ['Bungee', 'Rubik', 'Alfa Slab One', 'Permanent Marker', 'Yellowtail'].every(f => [...document.fonts].some(x => x.family.replace(/"/g, '') === f && x.status !== 'error')) && (await Promise.all([...document.fonts].map(f => f.load()))).length >= 5; }), 'con sus letras');
ok(await p.evaluate(() => [...document.images].every(i => i.complete && i.naturalWidth)), 'con el logo');
const song = await p.evaluate(async () => { const r = []; for (const k of (await (await caches.open('tower-boss')).keys()).map(q => q.url).filter(u => u.endsWith('.mp3'))) { const a = new OfflineAudioContext(2, 44100, 44100), d = await a.decodeAudioData(await (await fetch(k)).arrayBuffer()); r.push(d.duration | 0); } return r; }); ok(song.length === 3 && song.every(s => s > 60), 'con las tres canciones · ' + song.join(', ') + ' s');
ok(await p.evaluate(() => { const D = __dev, g = D.game; D.pause(true); for (const z of [0, 4, 9]) { D.app.play(z); for (let i = 0; i < 300; i++) { g.update(1 / 60); g.world.update(1 / 60, g); } D.camera(1 / 60); D.draw(); if (!(g.t > 1 || g.time > 1 || g.state)) return false; } D.app.city(); D.draw(); return true; }) && !p.errs.length, 'se juega en varios niveles y se entra en la ciudad ' + p.errs); await p.close();
p = await visit('?lang=en'); ok(await p.evaluate(() => document.documentElement.lang) === 'en', 'también en inglés'); await p.close(); p = await visit('?reto=84'); ok(!p.errs.length, 'también desde un enlace de reto'); await p.close();

await up(port); mode = 'media'; p = await visit(); await p.waitForTimeout(1500); ok((await box(p)).includes('/a/' + juego) && p.js.endsWith(juego), 'subida a medias: se queda lo que ya funcionaba'); await p.close();
mode = 'v2'; asked = []; p = await visit(); ok(p.js.endsWith(nuevo), 'con internet, la versión nueva sale a la primera'); ok(await until(p, k => k.includes('/a/' + nuevo) && !k.includes('/a/' + juego)), 'la nueva sustituye a la vieja'); ok(!asked.some(f => /mp3|woff2/.test(f)), 'sin volver a bajar música ni letras'); await p.close();
await down(); p = await visit(); ok(p.js.endsWith(nuevo) && !p.errs.length, 'y sin internet se abre la nueva'); await p.close();
await up(port); slow = 12000; p = await visit(); ok(p.ms < 9000, 'con una conexión malísima no espera: ' + (p.ms / 1000).toFixed(1) + ' s'); await p.close();
await b.close(); await down(); console.log(bad ? bad + ' mal' : '\nTodo bien'); process.exit(bad ? 1 : 0);
