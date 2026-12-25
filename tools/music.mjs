// Música: qué canción suena en cada momento, qué se descarga y cuándo calla.
import { createRequire } from 'module'; const { chromium, devices } = createRequire('/')('playwright');
const URL = process.argv[2] || 'http://localhost:8123/index.html?lang=es', b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=user-gesture-required'] }); let bad = 0;
// Anota las canciones en marcha, mide lo que sale por los altavoces y acorta el minuto de espera de la del jefe
function spy() {
  const S = window.__m = { live: [], an: null }, NAME = { 74: 'menu', 87: 'partida', 82: 'jefe' }, P = AudioBufferSourceNode.prototype, start = P.start, stop = P.stop, con = AudioNode.prototype.connect, st = window.setTimeout;
  P.start = function (t, ...a) { if (this.buffer?.duration > 20) { this.n = NAME[Math.round(this.buffer.duration)] || '?' + this.buffer.duration; S.live.push(this); this.addEventListener('ended', () => { S.live = S.live.filter(x => x !== this); }); } return start.call(this, t, ...a); };
  P.stop = function (t) { this.off = true; return stop.call(this, t); };
  AudioNode.prototype.connect = function (d, ...a) { if (d === this.context.destination) { S.ac = this.context; if (!S.an) { S.an = this.context.createAnalyser(); S.an.fftSize = 32768; } con.call(this, S.an); } return con.call(this, d, ...a); };
  window.setTimeout = (f, t, ...a) => st(f, t === 60e3 ? 2500 : t, ...a);
  S.now = () => S.live.filter(x => !x.off).map(x => x.n).join('+') || 'nada'; S.level = () => { if (!S.an) return 0; const d = new Float32Array(32768); S.an.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((a, x) => a + x * x, 0) / d.length); };
}
async function open(name, prep) {
  const c = await b.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined, deviceScaleFactor: 1 }), p = await c.newPage(), got = [], errs = []; await c.addInitScript(spy); await p.route(/_vercel\/|\/[0-9a-f]{16}\//, r => r.abort()); await prep?.(p);
  p.on('request', r => { const m = r.url().match(/(menu|partida|jefe)\.[^/]*mp3/); if (m) got.push(m[1]); }); p.on('pageerror', e => errs.push(e.stack.split("\n").slice(0, 4).join(" < "))); await p.goto(URL); await p.waitForFunction(() => window.__dev); await p.waitForTimeout(500);
  const ok = (n, v, x = '') => { if (!v) bad++; console.log((v ? 'OK    ' : 'FALLO ') + name + ': ' + n, x); }, G = f => p.evaluate(f), is = async (n, k) => { await p.waitForFunction(k => __m.now() === k, k, { timeout: 12000 }).catch(() => {}); const s = await G(() => __m.now()); ok(n, s === k, s); };
  return { p, got, ok, G, is, close: async () => { ok('sin errores', !errs.length, errs.join(' | ')); await c.close(); } };
}
const BOSS = () => { __dev.game.t = 134.95; }, KILL = () => { const g = __dev.game; g.damage(g.boss, 1e7, { dx: 1, dz: 0 }); }, DIE = () => __dev.game.hurt(999, 1, 0, 5, 0.5, true);
await Promise.all([
  (async () => { // recorrido entero
    const { p, got, ok, G, is, close } = await open('recorrido'); ok('no baja nada antes de tocar', !got.length, got); await p.touchscreen.tap(190, 600); await is('al tocar entra la de partida', 'partida'); ok('solo ha bajado esa', got.join() === 'partida', got.join());
    await p.waitForTimeout(1200); const l = await G(() => __m.level()); ok('se oye', l > 0.005, l.toFixed(4)); for (let i = 0; i < 40 && got.length < 2; i++) await p.waitForTimeout(250); ok('la del jefe se baja con antelación', got.join() === 'partida,jefe', got.join());
    await G(() => { __dev.game.wait = false; }); await p.waitForFunction(() => __dev.game.wave === 0); await G(BOSS); await is('sale el jefe', 'jefe'); await p.waitForFunction(() => __dev.game.boss?.land, null, { timeout: 20000 }); await G(KILL); await is('al ganar calla', 'nada');
    await p.waitForSelector('#end:not([hidden])', { timeout: 30000 }); await p.tap('#toMenu'); await is('menú', 'menu'); await p.waitForTimeout(900); ok('una sola a la vez', await G(() => __m.live.length) === 1);
    await G(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForTimeout(300); ok('calla al salir de la app', await G(() => __m.ac.state) === 'suspended');
    await G(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForTimeout(300); ok('sigue al volver', await G(() => __m.ac.state) === 'running'); await close();
  })(),
  (async () => { // silencio, Torre infinita y cambios rápidos
    const { p, got, ok, G, is, close } = await open('silencio', p => p.addInitScript(() => { if (!localStorage.length) localStorage.setItem('imperio-a-cuestas-1', JSON.stringify({ v: 1, capital: 900, earned: 5000, spent: 0, lvl: {}, biz: [], carrier: 'bici', owned: ['bici'], zone: 2, sel: 0, best: {}, runs: 5, mute: true })); }));
    await p.touchscreen.tap(195, 330); await p.waitForTimeout(600); ok('en silencio no baja nada', !got.length, got.join());
    const sw = () => G(() => ['swMus', 'swSfx'].map(i => document.getElementById(i).getAttribute('aria-checked')).join()), fx = async () => { await G(() => __dev.audio.play('land')); await p.waitForTimeout(350); return G(() => __m.level()); }; ok('quien tenía todo apagado sigue sin nada', await sw() === 'false,false', await sw());
    await p.tap('#set'); await p.tap('#swMus'); await is('al activar la música suena el menú', 'menu'); ok('sin encender los sonidos', await sw() === 'true,false', await sw()); await p.tap('#swMus'); await is('al quitarla calla', 'nada'); await p.waitForTimeout(1200); ok('sale silencio', await fx() < 1e-4);
    await p.tap('#swSfx'); await p.waitForTimeout(900); const l = await fx(); ok('sonidos sin música', l > 0.005 && await sw() === 'false,true' && await G(() => __m.now()) === 'nada', l.toFixed(4)); await p.tap('#optX'); ok('se cierra', !await p.isVisible('#opts')); ok('se guarda', await G(() => { const d = JSON.parse(localStorage.getItem('imperio-a-cuestas-1')); return d.quiet && !d.mute; }));
    await G(() => { for (let i = 0; i < 5; i++) document.getElementById('swMus').click(); }); await is('pulsar muchas veces no acumula', 'menu'); await G(() => { for (const k of [1, 0, 3, 1, 0, 1]) __dev.audio.music(k); }); await is('cambios rápidos: gana el último', 'partida'); await p.waitForTimeout(1200); ok('una sola a la vez', await G(() => __m.live.length) === 1);
    await G(() => __dev.audio.music(0)); await is('vuelve al menú', 'menu'); const n = got.length; await p.tap('#inf'); await is('Torre infinita', 'partida'); await p.waitForTimeout(3000); ok('la infinita no baja la del jefe', got.length === n, got.join()); await p.waitForFunction(() => __dev.game.state === 'play'); await G(DIE); await is('al caer calla', 'nada'); await close();
  })(),
  (async () => { // mala conexión
    let mode = 'cae'; const { p, got, ok, G, is, close } = await open('mala red', p => p.route(/\.mp3/, async r => { if (mode === 'cae') return r.abort(); if (mode === 'lenta' && /partida/.test(r.request().url())) await new Promise(f => setTimeout(f, 2500)); return r.continue().catch(() => {}); }));
    await p.touchscreen.tap(190, 600); await p.waitForTimeout(1500); ok('sin red se juega igual', await G(() => __dev.game.state === 'play' && __m.now() === 'nada')); mode = 'bien'; await G(DIE); await p.waitForSelector('#end:not([hidden])', { timeout: 30000 }); await p.tap('#toMenu'); await is('con red vuelve la música', 'menu');
    mode = 'lenta'; await p.tap('#play'); await p.waitForFunction(() => __dev.game.state === 'play'); ok('mientras carga sigue la anterior', await G(() => __m.now()) === 'menu', await G(() => __m.now())); await is('y entra al llegar', 'partida'); await close();
  })(),
]);
console.log(bad ? bad + ' FALLOS' : 'todo bien'); await b.close();
