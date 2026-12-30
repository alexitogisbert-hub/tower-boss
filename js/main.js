// Arranque, cámara, entrada y calidad adaptativa.
import * as T from '../lib/three.module.min.js';
import { World } from './world.js';
import { Town, PLANT } from './town.js';
import { CITY, LANDS } from './lands.js';
import { site } from './streets.js';
import { FX } from './fx.js';
import { Game } from './game.js';
import { UI } from './ui.js';
import { CityMap } from './map.js';
import { Save } from './save.js';
import { audio } from './audio.js';
import { clamp, lerp, mesh, shared, outline } from './gfx.js';
import { floorGeo, roofGeo, CARRIER } from './models.js';
import { SIGN_FONTS } from './signs.js';
import * as cfg from './config.js';
import { t, page } from './text.js';
import { count } from './count.js';
import { reto, poster, PHOTO } from './share.js';

const $ = id => document.getElementById(id);
const wait = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);

// Miniatura 3D de cada negocio para el menú, hechas con el mismo modelo que se ve en la torre.
// Se pintan todas de una vez en una hoja y luego se recortan: leer la GPU una vez por negocio frenaba el arranque.
function thumbs(renderer) {
  const S = 168, K = [...Object.keys(cfg.FLOORS), ...Object.keys(cfg.CARRIERS)], N = 4, G = Math.ceil(K.length / N), scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 0.1, 20), sun = new T.DirectionalLight('#fff3d8', 2.4), out = {}, cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  scene.background = new T.Color('#fff6dc'); cam.position.set(0, 3.3, 6.2); cam.lookAt(0, 0.86, 0); sun.position.set(-3, 6, 5); scene.add(new T.HemisphereLight('#ffffff', '#c79a8a', 1.9), sun); renderer.setPixelRatio(1); renderer.setSize(S * N, S * G, false); renderer.setScissorTest(true);
  const shop = k => { const m = mesh(floorGeo(k, 1)), r = mesh(roofGeo(k), true, m.material); r.position.y = 0.95; m.add(r); m.rotation.y = Math.PI / 4; return m; }, man = k => { const m = CARRIER[k]().root; m.scale.setScalar(0.72); m.rotation.y = 0.5; m.position.y = -0.2; return m; };
  K.forEach((k, i) => { const m = cfg.FLOORS[k] ? shop(k) : man(k), x = i % N * S, y = (G - 1 - (i / N | 0)) * S; scene.add(m); renderer.setViewport(x, y, S, S); renderer.setScissor(x, y, S, S); renderer.render(scene, cam); scene.remove(m); m.traverse(o => { if (o.isMesh && !o.material.userData.shared) o.material.dispose(); }); });
  const [all, ax] = cv(S * N, S * G), [c, x] = cv(S, S); ax.drawImage(renderer.domElement, 0, 0); renderer.setScissorTest(false); K.forEach((k, i) => { x.drawImage(all, i % N * S, (i / N | 0) * S, S, S, 0, 0, S, S); const q = x.getImageData(0, 0, S, S), v = q.data; for (let j = 0; j < v.length; j += 4) if (v[j] > 250 && Math.abs(v[j + 1] - 246) < 4 && Math.abs(v[j + 2] - 220) < 4) v[j + 3] = 0; x.putImageData(q, 0, 0); out[k] = c.toDataURL(); });
  return out;
}

async function boot() {
  page(document.body); count(''); if (reto) count('reto');
  try { await wait(Promise.all([document.fonts.load('60px Bungee', '¡$09Ñ'), document.fonts.load('700 16px Rubik'), ...SIGN_FONTS.map(f => document.fonts.load(...f))]), 3000); } catch { /* se usa la fuente de reserva */ }
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); } catch { $('loadT').textContent = t('Este navegador no puede mostrar gráficos 3D (WebGL). Prueba con Chrome o Safari actualizados.'); return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, 1, 260), hemi = new T.HemisphereLight(), sun = new T.DirectionalLight();
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.05; sun.shadow.bias = -0.0006; scene.add(hemi, sun, sun.target);
  const world = new World(scene), town = new Town(scene), fx = new FX(scene);
  const save = new Save(() => { ui.sound(); if (mode === 'menu') { ui.menu(); loadZone(save.d.sel); show(); } }), ui = new UI(save), game = new Game({ scene, fx, world, ui, save }), map = new CityMap({ game, town, save, cam });
  let mode = 'menu', cur = -1, sunDir = new T.Vector3(-9, 17, 9), W = 1, Hh = 1;

  // Luz de un escenario. k: cuánto se acerca a ella (1, de golpe), para que en la ciudad cambie andando
  const C = new T.Color(), V = new T.Vector3(); let skyC = '';
  function light(th, k = 1, sky = th.sky) { hemi.color.lerp(C.set(th.hemi[0]), k); hemi.groundColor.lerp(C.set(th.hemi[1]), k); hemi.intensity = lerp(hemi.intensity, th.hemi[2], k); sun.color.lerp(C.set(th.sun[0]), k); sun.intensity = lerp(sun.intensity, th.sun[1], k); sunDir.lerp(V.set(...th.sun[2]), k); if (sky !== skyC) { skyC = sky; document.querySelector('meta[name=theme-color]').content = sky; document.body.style.background = sky; } }
  town.light = light;
  function loadZone(z) { if (z === CITY) return loadCity(); if (cur === z) return; cur = z; town.close(); game.world = world; light(world.build(z)); }
  // drop: en esa zona cae una torre recién ganada: 'first', y se abre la valla; 'swap', cambia a la que había
  function loadCity(at = home(), drop = '') { const d = save.d.city; if (cur === CITY) { town.d = d; town.fight(-1); town.sync(at, drop); } else { cur = CITY; world.drop(); game.world = town; town.arena = -1; town.open(d, at, drop); } }
  const home = () => { const c = save.d.city; return c.built ? c.z.length : c.z.length - 1; };   // la última zona: donde está lo que falta por hacer
  const SHOW = [['cafe', 2], ['gym', 1], ['bank', 1], ['casino', 2]];
  function show() { const d = save.d; game.zone = d.sel; let at; if (d.sel === CITY) { const [x, z] = town.at(home()); at = [x, z + 3]; } game.showcase([...SHOW, ...d.biz.slice(-3).map(k => [k, 1])], at); game.face = 0.5; }
  function go() { audio.init(); ui.screen('game'); ui.shownCash = ui.latAt = 0; if (save.d.runs < 2) ui.hint(); audio.music(1, !game.inf); mode = 'game'; snap = true; hudH = 0; count('juega'); }
  const app = {
    play(z) { z = Math.min(z, save.d.zone); save.d.sel = z; if (z === CITY) return app.city(); map.close(); loadZone(z); game.start(z); ui.boss(false); go(z); },
    // Tu ciudad, desde el mapa. fresh: vienes de ganar esa zona, así que tu torre cae y se queda
    city(at) {
      const c = save.d.city, f = c.fresh, drop = f ? f.first ? 'first' : 'swap' : '', stay = cur === CITY && game.state === 'calm'; at = f ? f.i : Math.min(at ?? home(), LANDS.length - 1); delete c.fresh; save.write(); if (up && pid !== null) up(); town.high = map.reach(); if (!stay) loadCity(at, drop); const from = stay ? [lx, lz] : null; audio.init(); ui.screen('map'); game.walk(town.at(at), at, !!drop, true); map.open(at, !!drop, from); audio.music(0); mode = 'game'; snap = !stay; hudH = 0; count('ciudad');
    },
    // Bajar a pasear por ella, desde el barrio que se está mirando o el último ganado
    walk(at = home()) { const c = save.d.city, own = at < c.z.length + (c.built ? 1 : 0) ? at : c.z.length - 1, live = map.on && own === at, [x, z] = town.at(own); map.close(); if (!live) loadCity(own); ui.screen('city'); game.walk([x, z + (own === c.z.length ? 9 : 4)], own); audio.music(0); mode = 'game'; snap = !live; hudH = 0; },
    here: () => site(game.x, game.z).i, quality: () => quality(), pause: v => pause(v),
    // Batalla en la zona i, sin cortes: todo se desplaza para que esa plaza sea el centro. Si ya es tuya, es la revancha
    fight(i = save.d.city.z.length) { const [x, z] = town.at(i), live = game.state === 'calm', px = game.x - x, pz = game.z - z; if (cur !== CITY) loadCity(i); if (pid !== null) up(); town.fight(i); game.start(0, null, i); ui.boss(false); go(); if (live) { if (!map.on) { game.x = px; game.z = pz; } lx -= x; lz -= z; snap = false; } map.close(); count('zona'); },
    // Siempre en el mismo barrio y con lo mismo para todos: así los metros se pueden comparar
    inf() { map.close(); loadZone(0); game.start(0, { reto, best: save.d.inf }); ui.boss(false); ui.goal(); go(0); count('infinita'); },
    thumbs() { const r = thumbs(renderer); quality(); return r; },
    poster(p, m) { return poster(shot(p), m, document.querySelector('header .logo')); },
    menu(open = false) { mode = 'menu'; map.close(); game.input.m = 0; turn = turnV = 0; ui.open = open; loadZone(save.d.sel); show(); ui.menu(); ui.screen('menu'); audio.music(0); snap = true; },
    zone(z) { loadZone(z); show(); audio.music(0); snap = true; },
    refresh(type, k) { if (type === 'car' || type === 'use' || type === 'biz') show(); game.applyUpgrades(); fx.burst(game.x, 4, game.z, 24, ['#ffd21f', '#ff3b30', '#ffffff'], 7, 0.24); },
  };

  // Foto para compartir: la torre tal y como estaba en su mejor momento, sola en la plaza
  function shot(p) {
    const keep = [game.world.group, game.player, hemi, sun, sun.target], off = scene.children.filter(o => o.visible && !keep.includes(o)), g = new T.Group(), c = new T.PerspectiveCamera(30, PHOTO.w / PHOTO.h, 1, 260), tan = Math.tan(c.fov * Math.PI / 360), car = game.car.root, was = [game.player.position.clone(), game.player.rotation.clone(), game.car.tray.rotation.y, scene.fog.near, scene.fog.far, car.rotation.x];
    p.f.forEach((f, i) => { const m = mesh(floorGeo(f.k, f.lvl)); if (i === p.f.length - 1) { const r = mesh(roofGeo(f.k), true, m.material); r.position.y = 0.95; m.add(r); } m.position.copy(f.p); m.quaternion.copy(f.q); g.add(m); }); scene.add(g); off.forEach(o => { o.visible = false; });
    car.rotation.x = 0; game.player.position.set(p.x, 0, p.z); game.player.rotation.set(0, p.face, 0); game.car.tray.rotation.y = p.tray;
    // encuadre: la torre entera entre los metros y el pie, algo a la derecha
    const box = new T.Box3().setFromObject(g), H = box.max.y + 0.5, tilt = 0.24, a = 1 - 2 * (PHOTO.foot + 62) / PHOTO.h, b = 1 - 2 * 74 / PHOTO.h, d = Math.max(17, H / (tan * (a / (Math.cos(tilt) - a * tan * Math.sin(tilt)) + b / (Math.cos(tilt) + b * tan * Math.sin(tilt))))), y = a * d * tan / (Math.cos(tilt) - a * tan * Math.sin(tilt)), x = (box.min.x + box.max.x) / 2 - 0.4 * d * tan * c.aspect;
    c.position.set(x, y + Math.sin(tilt) * d, p.z + Math.cos(tilt) * d); c.lookAt(x, y, p.z); scene.fog.near = d + 16; scene.fog.far = d + 92; renderer.setPixelRatio(1); renderer.setSize(PHOTO.w, PHOTO.h, false); renderer.render(scene, c);
    const out = document.createElement('canvas'); out.width = PHOTO.w; out.height = PHOTO.h; out.getContext('2d').drawImage(renderer.domElement, 0, 0);
    scene.remove(g); g.children.forEach(m => m.material.dispose()); off.forEach(o => { o.visible = true; }); game.player.position.copy(was[0]); game.player.rotation.copy(was[1]); game.car.tray.rotation.y = was[2]; scene.fog.near = was[3]; scene.fog.far = was[4]; car.rotation.x = was[5]; quality(); return out;
  }

  /* ---- Menú: arrastrar gira al personaje con su torre; un toque sin arrastrar cierra el panel ---- */
  let turn = 0, turnV = 0, drag = null;   // giro (rad), velocidad y dedo que arrastra
  const grab = e => { if (mode !== 'menu' || drag) return; turnV = 0; drag = { id: e.pointerId, x: e.clientX, d: 0, far: 0, log: [[e.timeStamp, e.clientX]] }; try { $('touch').setPointerCapture(e.pointerId); } catch { /* puntero ya liberado */ } };
  const pull = e => { if (e.pointerId !== drag?.id) return; const dx = e.clientX - drag.x; drag.x = e.clientX; drag.d += dx * 0.012; drag.far += Math.abs(dx); const l = drag.log; l.push([e.timeStamp, e.clientX]); while (l.length > 2 && e.timeStamp - l[0][0] > 110) l.shift(); };
  const drop = e => { if (e.pointerId !== drag?.id) return; const tap = drag.far < 8 && e.type === 'pointerup', l = drag.log, a = l[0], z = l[l.length - 1], ms = z[0] - a[0];
    turn += drag.d; turnV = ms > 4 && e.timeStamp - z[0] < 90 ? clamp((z[1] - a[1]) * 12 / ms, -16, 16) : 0; drag = null;   // la inercia sale de la última décima del gesto
    if (tap && mode === 'menu') ui.shut(); };
  function spin(dt) {
    if (drag) { const d = drag.d; drag.d = 0; turn += d; turnV += (clamp(d / dt, -16, 16) - turnV) * Math.min(1, dt * 20); } else { turnV *= Math.exp(-2.4 * dt); turn += turnV * dt; spinM += dt; if (Math.sin(spinM * 1.1) > 0.995) game.sim.kick(1, 0.4, 1.6, 0.3); }
    game.face = 0.35 + Math.sin(spinM * 0.6) * 0.5 + turn; game.tw = turn; game.twist += (clamp(turnV * 0.011, -0.09, 0.09) - game.twist) * Math.min(1, dt * 9);
  }

  /* ---- Entrada: joystick flotante o teclado ---- */
  const stick = $('stick'), knob = stick.firstElementChild, touch = $('touch'), keys = new Set(); let pid = null, bx = 0, by = 0, kb = [0, 0, 0]; const RAD = 40;
  const move = (x, y) => { let dx = x - bx, dy = y - by, d = Math.hypot(dx, dy); if (d > RAD) { bx += dx * (1 - RAD / d); by += dy * (1 - RAD / d); dx *= RAD / d; dy *= RAD / d; d = RAD; } stick.style.left = bx + 'px'; stick.style.top = by + 'px'; knob.style.transform = `translate(${dx}px,${dy}px)`; const m = d < 5 ? 0 : (d - 5) / (RAD - 5); game.input = { x: d ? dx / d : 0, z: d ? dy / d : 0, m: Math.min(1, m * 1.08) }; };
  touch.addEventListener('pointerdown', e => { grab(e); if (mode === 'game' && game.state === 'won') game.party.skip(); if (mode !== 'game' || pid !== null || map.on || (game.state !== 'play' && game.state !== 'calm')) return; e.preventDefault(); audio.init(); pid = e.pointerId; try { touch.setPointerCapture(pid); } catch { /* puntero ya liberado */ } bx = e.clientX; by = e.clientY; stick.hidden = false; move(bx, by); });
  touch.addEventListener('pointermove', e => { pull(e); if (e.pointerId === pid) move(e.clientX, e.clientY); });
  const up = e => { if (e && e.pointerId !== pid) return; pid = null; stick.hidden = true; game.input = { x: game.input.x, z: game.input.z, m: 0 }; };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) touch.addEventListener(t, e => { drop(e); up(e); });
  const KEY = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
  addEventListener('keydown', e => { if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat && (paused || game.state === 'play')) pause(!paused); const k = KEY[e.code]; if (k && mode === 'game') { keys.add(k); e.preventDefault(); } if ((e.code === 'Enter' || e.code === 'Space') && document.activeElement === document.body) { if (!$('menu').hidden) $('play').click(); else if (!$('end').hidden) $('again').click(); else if (map.on) $('siege').click(); } }); addEventListener('keyup', e => keys.delete(KEY[e.code])); addEventListener('blur', () => { keys.clear(); if (pid !== null) up(); });
  for (const ev of ['pointerup', 'touchend', 'keydown']) addEventListener(ev, () => { if (!document.hidden && !paused) audio.init(); }, { capture: true, passive: true });   // en la primera visita no se pulsa ningún botón antes de jugar
  // Abierto desde el icono de inicio, a pantalla completa: Android pinta la barra del reloj de un color liso y no deja ver el juego detrás. El navegador exige un toque;
  // no vale el de compartir, que necesita el suyo, ni con los ajustes abiertos, que quedarían debajo. Con el icono instalado desde app.webmanifest ya sale así desde el principio
  const APP = matchMedia('(display-mode: standalone) and (pointer: coarse)');
  addEventListener('pointerup', e => { if (APP.matches && !document.fullscreenElement && !$('opts').open && !e.target.closest?.('#set, #share')) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => {}); }, true);
  addEventListener('beforeinstallprompt', e => e.preventDefault());   // sin carteles de «instalar» encima del juego
  addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
  function keyboard(dt) { if (pid !== null) return; const x = keys.has('r') - keys.has('l'), z = keys.has('d') - keys.has('u'), n = Math.hypot(x, z); if (n) { kb = [x / n, z / n, Math.min(1, kb[2] + dt * 9)]; } else kb[2] = Math.max(0, kb[2] - dt * 12); if (n || kb[2] > 0 || game.input.k) game.input = { x: kb[0], z: kb[1], m: kb[2], k: true }; }

  /* ---- Pausa: con su botón, con Escape, o sola al salir de la app ---- */
  let paused = false; function pause(on) { if (on === paused || (on && (mode !== 'game' || !['play', 'won', 'calm'].includes(game.state)))) return; paused = on; ui.pause(on, game); if (!on) return audio.init(); if (pid !== null) up(); keys.clear(); setTimeout(() => { if (paused) audio.pause(true); }, 150); }   // lo que tarda en sonar el toque
  document.addEventListener('visibilitychange', () => { audio.pause(document.hidden || paused); if (document.hidden) pause(true); });

  /* ---- Cámara ---- */
  const cp = new T.Vector3(), look = new T.Vector3(); let D = 30, th = 0.87, aim = 0.1, yaw = 0, lx = 0, lz = 0, snap = true, shT = 0, frameM = null, hudH = 0, off = 0;
  const WIDE = 13.8;   // metros de plaza que se ven a lo ancho con el móvil en vertical
  function camera(dt) {
    if (map.on) return above(dt); renderer.shadowMap.autoUpdate = true; if (off) slide(off * Math.exp(-7 * dt)); const asp = W / Hh, tan = Math.tan(cam.fov * Math.PI / 360), menu = mode === 'menu' || game.state === 'idle', won = game.state === 'won' && !menu, calm = game.state === 'calm' && !menu, wide = WIDE + (calm ? 8 : 0); let H = game.car.top + (game.fallen || game.n + game.incoming.length) * 0.95 + 1.2, tD, tT, a, b;
    const land = asp > 1 && Hh <= 500; let ox = 0;
    if (menu) { // la torre se encuadra en el hueco que dejan el título y el panel
      tT = 0.42; if (asp > 1 && !land) { a = b = 0.7; if (innerWidth >= 900) ox = 0.3; } else { { const p = $('menu').querySelector('.panel').getBoundingClientRect(), t = document.querySelector('header').getBoundingClientRect().bottom, gap = p.top - 34 - t; if (land) frameM = [t, Hh - 14, p.width / W]; else if (gap > 110) frameM = [t, p.top - 34, 0]; else frameM ||= [Hh * 0.13, Hh * 0.6, 0]; } a = 2 * frameM[1] / Hh - 1; b = 1 - 2 * frameM[0] / Hh; ox = frameM[2]; }
      tD = Math.max(11, H / (tan * (a / (Math.cos(tT) - a * tan * Math.sin(tT)) + b / (Math.cos(tT) + b * tan * Math.sin(tT))))); }
    else if (won) { H += 1.9; tT = 0.4; const end = !$('end').hidden; if (end && (asp < 1 || land)) H -= 1.7; a = end ? 1.15 : 0.52; b = end ? (asp < 1 || land ? 1 - 44 / Hh : 0.8) : 0.56; tD = Math.max(15, H / (tan * (a / (Math.cos(tT) - a * tan * Math.sin(tT)) + b / (Math.cos(tT) + b * tan * Math.sin(tT))))); }
    else { const k = clamp((H - 5) / 9, 0, 1), por = asp < 1; tT = lerp(calm ? 0.82 : 0.9, 0.72, clamp((H - 6) / 16, 0, 1)); a = lerp(0.1, por ? 0.5 : 0.46, k); if (por && !hudH) hudH = $('hud').offsetHeight; b = por ? 1 - 2 * (hudH + 50) / Hh : Hh < 700 ? 0.56 : 0.64; const fit = H / (tan * (a / (Math.cos(tT) - a * tan * Math.sin(tT)) + b / (Math.cos(tT) + b * tan * Math.sin(tT)))); tD = Math.max(por ? Math.max(27.5, wide / (asp * 2 * tan)) : (land ? 22 : 25) + (calm ? 5 : 0), fit); if (game.boss) tD = Math.max(tD, por ? (WIDE + 2) / (asp * 2 * tan) : land ? 25 : 28); }
    const f = snap ? 1 : 1 - Math.exp(-2.6 * dt); D += (tD - D) * f; th += (tT - th) * f; aim += (a - aim) * f; yaw += ((won ? Math.sin(game.endT * 0.8) * 0.6 : 0) - yaw) * f; const tx0 = game.x + (menu ? 0 : clamp(game.vx * 0.22, -1.6, 1.6)), tz0 = game.z + (menu ? 0 : clamp(game.vz * 0.22, -1.6, 1.6)), pk = calm && game.stroll.peek, pq = pk ? pk.k * pk.k * (3 - 2 * pk.k) : 0, tx = pk ? lerp(tx0, pk.x, pq) : tx0, tz = pk ? lerp(tz0, pk.z, pq) : tz0, g = snap ? 1 : 1 - Math.exp(-7 * dt); lx += (tx - lx) * g; lz += (tz - lz) * g; snap = false;
    const d = D * (1 - 0.16 * game.zoom), y = aim * d * tan / (Math.cos(th) - aim * tan * Math.sin(th)), s = game.shake * game.shake * 1.6; shT += dt * 60;
    look.set(lx + Math.sin(shT * 1.3) * s, y + Math.sin(shT * 1.7) * s, lz); look.x += ox * d * tan * asp; cp.set(look.x + Math.sin(yaw) * Math.cos(th) * d, look.y + Math.sin(th) * d, look.z + Math.cos(yaw) * Math.cos(th) * d); cam.position.copy(cp); cam.lookAt(look);
    fx.num.k.value = clamp(d / 30, 0.5, 2.2); scene.fog.near = d + 16; scene.fog.far = d + 92; game.arrow.scale.setScalar(clamp(d / 30, 1, 1.7)); game.labelK = clamp(d / 30, 1, 1.45);
    sunny(d); if (cam.far !== 260) { cam.far = 260; cam.updateProjectionMatrix(); }
  }

  // Desde el mapa: se mira desde muy arriba y el barrio elegido queda en el hueco que dejan el marcador y la tarjeta
  function above(dt) {
    const asp = W / Hh, tan = Math.tan(cam.fov * Math.PI / 360), por = asp < 1, b = map.box, top = b.y0, bot = b.end - (b.side ? 0 : 30), n = map.near, mid = 1 - (top + bot) / Hh, top3 = (n > 0.01 && town.zones[map.sel]?.tw?.userData.top) || 0;
    let tD = por ? 74 / (asp * 2 * tan) : 66 / (Math.max(0.3, (bot - top) / Hh) * 2 * tan); tD = lerp(tD, Math.max(por ? 40 : 30, (top3 * 0.8 + 7) / (Math.max(0.3, (bot - top) / Hh) * 2 * tan)), n); const tT = lerp(0.88, 0.66, n), ta = -mid + n * top3 * 0.4 / (tD * tan), X = map.x + n * PLANT[0], Z = map.z + n * PLANT[1];
    const f = snap ? 1 : 1 - Math.exp(-4.2 * dt); D += (tD - D) * f; th += (tT - th) * f; aim += (ta - aim) * f; yaw -= yaw * f; lx = X; lz = Z; if (snap || Math.abs(tD - D) + Math.abs(tT - th) * 99 + Math.abs(ta - aim) * 99 < 0.05) { D = tD; th = tT; aim = ta; yaw = 0; } snap = false;   // el viaje lo lleva el mapa: aquí la cámara va clavada a él
   
    const y = aim * D * tan / (Math.cos(th) - aim * tan * Math.sin(th)), s = game.shake * game.shake * 1.6, ox = 1 - (b.x0 + b.x1) / W; slide(off + (ox - off) * f); shT += dt * 60; look.set(lx + Math.sin(shT * 1.3) * s, y + Math.sin(shT * 1.7) * s, lz); cp.set(look.x, look.y + Math.sin(th) * D, look.z + Math.cos(th) * D); cam.position.copy(cp); cam.lookAt(look); if (cam.far !== 460) { cam.far = 460; cam.updateProjectionMatrix(); }
    const v = map.veil; fx.num.k.value = clamp(D / 30, 0.5, 5); scene.fog.near = lerp(D + 40, D * 0.2, v); scene.fog.far = lerp(D + 190, D * 0.72, v); still(dt, n); map.place(W, Hh, [2 * tan * D / Hh, 2 * tan * D / Hh / Math.sin(th)], dt);
  }
  // Desde el mapa la sombra del sol se queda hecha: solo se repinta un par de veces por segundo con la cámara quieta, o seguido mientras cae o crece una torre. El contorno de tinta mediría menos de un píxel, así que tampoco se dibuja
  let shade = 0; function still(dt, n) { const hot = n > 0.02 || town.pop || town.squash; shade = map.trip ? Math.min(shade, 0) : shade - dt; const due = hot || (shade <= 0 && !map.trip?.far && (!map.trip || map.trip.t > map.trip.T * 0.5 && shade > -9)); renderer.shadowMap.autoUpdate = false; if (due) { shade = map.trip ? -9 : 0.5; const [x, z] = town.at(map.sel); sunny(D, x, z); renderer.shadowMap.needsUpdate = true; } outline(n > 0.3 && tier < TIERS.length - 1); }
  { const s = sun.shadow, up = s.updateMatrices; s.updateMatrices = function (l) { outline(true); up.call(this, l); }; }   // la sombra la proyecta el contorno, que pesa menos: hace falta aunque no se vea
  // Corre la imagen hacia un lado sin torcerla: con la tarjeta a la derecha, el centro de la vista es el del hueco libre
  function slide(v) { if (Math.abs(v) < 0.004) v = 0; if (v === off) return; off = v; if (v) cam.setViewOffset(W, Hh, v * W / 2, 0, W, Hh); else cam.clearViewOffset(); }
  // La sombra del sol sigue a la cámara
  function sunny(d, x = lx, z = lz) {
    if (!sun.castShadow) { sun.position.copy(sunDir); sun.target.position.set(0, 0, 0); return; } const e = clamp(d * 0.42, 9, 34), c = sun.shadow.camera; if (Math.abs(c.right - e) > 0.6) { c.left = -e; c.right = e; c.top = e * 1.15; c.bottom = -e; c.near = 1; c.far = 110; c.updateProjectionMatrix(); }
    const q = e / 512 * 2, X = Math.round(x / q) * q, Z = Math.round((z - e * 0.15) / q) * q; sun.target.position.set(X, 0, Z); sun.position.set(X, 0, Z).addScaledVector(sunDir, 2.6);
  }

  /* ---- Tamaño y calidad ---- */
  const TIERS = [[2, 1], [1.5, 1], [1.25, 1], [1, 1], [1, 0], [0.8, 0]]; let tier = 0, acc = 0, cnt = 0, bad = 0, pr = 0, sw = 0, sh = 0;
  const FINE = matchMedia('(pointer: coarse)').matches ? [1.5, 1.25, 1, 0.8] : [2, 1.5, 1.25, 1]; let fine = 0;   // el mapa tiene su propio escalón: si ahí el móvil va justo, no se nota luego en la partida, y al revés
  function quality() { const [q, s] = TIERS[tier], p = Math.min(devicePixelRatio || 1, map.on ? FINE[fine] : q); acc = cnt = bad = 0; if (sun.castShadow !== !!s) { sun.castShadow = !!s; game.blobs.visible = !s; } outline(tier < TIERS.length - 1); const v = renderer.domElement; if (p !== pr || W !== sw || Hh !== sh || v.width !== Math.floor(W * p)) { pr = p; sw = W; sh = Hh; renderer.setPixelRatio(p); renderer.setSize(W, Hh, false); } }
  function size() { frameM = null; if (off) { off = 0; cam.clearViewOffset(); } if (map.on) town.high = map.reach(); hudH = 0; W = innerWidth || 1; Hh = innerHeight || 1; cam.aspect = W / Hh; cam.updateProjectionMatrix(); quality(); snap = true; } addEventListener('resize', size);
  function watch(dt) { if (map.on && (town.work || map.trip || map.veil > 0.05)) return; acc += dt; if (++cnt < 45) return; const ms = acc / cnt * 1000; acc = cnt = 0; bad = ms > 22 ? bad + 1 : 0; if (map.on) { if (bad >= 2 && fine < FINE.length - 1) { bad = 0; fine++; quality(); } return; } if (bad >= 2 && tier < TIERS.length - 1) { bad = 0; tier++; while (tier < TIERS.length - 2 && TIERS[tier][0] >= (devicePixelRatio || 1)) tier++; quality(); } }

  /* ---- Pintar ---- */
  // Apagón: el sol, el cielo y la niebla se atenúan solo mientras se pinta y se dejan como estaban. Lo que brilla por sí mismo (ventanas, rótulos, billetes) sigue encendido
  const haze = new T.Color(), tone = new T.Color(), DARK = new T.Color('#0d0f26'), NIGHT = new T.Color('#8fa0ff'); function draw() {
    const k = map.on ? 0 : game.extra.dim; if (!k) return renderer.render(scene, cam); const h = hemi.intensity, s = sun.intensity, g = shared.uGlow.value, r = shared.uRimK.value; haze.copy(scene.fog.color); tone.copy(hemi.color);
    hemi.intensity *= 1 - 0.76 * k; hemi.color.lerp(NIGHT, 0.7 * k); sun.intensity *= 1 - 0.95 * k; scene.fog.color.lerp(DARK, 0.88 * k); scene.backgroundIntensity = 1 - 0.86 * k; shared.uRimK.value *= 1 - 0.5 * k; shared.uGlow.value = g + (1.5 - g) * k; renderer.render(scene, cam);
    hemi.intensity = h; hemi.color.copy(tone); sun.intensity = s; scene.fog.color.copy(haze); scene.backgroundIntensity = 1; shared.uGlow.value = g; shared.uRimK.value = r;
  }

  /* ---- Bucle ---- */
  let prev = 0, spinM = 0;
  function frame(now) { requestAnimationFrame(frame); const dt = Math.min((now - prev) / 1000 || 0.016, 0.1); prev = now; if (paused || document.hidden) return; if (mode === 'game') keyboard(dt); else { game.input = { x: 0, z: 0, m: 0 }; spin(dt); } if (map.on) map.update(dt); game.update(dt); game.world.update(dt, game); camera(dt); draw(); if (mode === 'game') watch(dt); }

  shared.uGlow.value = 0.5; size(); game.onFight = i => app.fight(i); ui.bind(app); map.app = app; if (reto) { app.inf(); game.wait = true; } else if (!save.d.runs) { app.play(0); game.wait = true; } else app.menu();   // quien llega por primera vez, o por un reto, empieza jugando
  // Precalienta los materiales para que no haya tirones al aparecer cada enemigo
  for (const o of [game.pool, game.items]) for (const k in o) { o[k].visible = true; o[k].count = 1; } game.ties.m.visible = game.extra.pool.visible = true; game.ties.m.count = 1; camera(0.016); renderer.compile(scene, cam); renderer.render(scene, cam);
  $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 380); requestAnimationFrame(t => { prev = t; frame(t); });
  if (['localhost', '127.0.0.1'].includes(location.hostname)) window.__dev = { cfg, map, game, world, town, app, save, ui, renderer, scene, cam, camera, draw, pause: v => { paused = v; }, audio };
}
// Sin internet: lo guarda todo sw.js, y solo en la web montada con build.mjs (dentro de otra página no se puede)
const offline = async () => { if (typeof BUILT === 'undefined' || top !== self || !navigator.serviceWorker) return; await navigator.serviceWorker.register('/sw.js'); (await navigator.serviceWorker.ready).active.postMessage('music'); };
boot().then(() => { offline().catch(() => {}); }).catch(e => { console.error(e); $('loadT').textContent = t('No se pudo iniciar el juego. Recarga la página para volver a intentarlo.'); });
