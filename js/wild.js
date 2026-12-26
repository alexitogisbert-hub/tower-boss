// Qué hace cada bicho de la ciudad y el ataque propio de cada jefe. Quién sale en cada barrio está en lands.js, sus números en config.js y su aspecto en fauna.js.
import * as T from '../lib/three.module.min.js';
import { rnd, pick, clamp, lerp, angDamp } from './gfx.js';
import { R } from './world.js';
import { ENEMIES } from './config.js';
import { LANDS } from './lands.js';
import { audio } from './audio.js';
import { t as tr } from './text.js';

const PI = Math.PI, hyp = Math.hypot, O = new T.Object3D(), MIRE = 14;
const aim = (g, e, lead = 0) => { const dx = g.x + g.vx * lead - e.x, dz = g.z + g.vz * lead - e.z, d = hyp(dx, dz) || 1; e.cx = dx / d; e.cz = dz / d; e.a = Math.atan2(dx, dz); return d; };
// Rebota en las casas y en el borde de la plaza
const bounce = (g, e) => { const h = g.world.collide(e, e.r), r = hyp(e.x, e.z), n = h || (r > R + 0.6 ? [-e.x / r, -e.z / r] : null); if (!n) return; if (!h) { e.x *= (R + 0.6) / r; e.z *= (R + 0.6) / r; } const q = e.cx * n[0] + e.cz * n[1]; if (q < 0) { e.cx -= 2 * q * n[0]; e.cz -= 2 * q * n[1]; e.a = Math.atan2(e.cx, e.cz); g.fx.smoke(e.x, 0.3, e.z, 2, '#ffffff', 2, 0.5); audio.play('thud', 1.4); } };
const touch = (g, e, k = 1, at = 0.3) => { const dx = g.x - e.x, dz = g.z - e.z; if (hyp(dx, dz) > e.r + 0.85 || g.state !== 'play' || g.clock < (e.hit2 || 0)) return false; e.hit2 = g.clock + 0.9; g.hurt(e.c.dmg * k, dx, dz, e.c.kick * k, at); return true; };

/* ---------- Bichos ---------- */
// Cada función mueve a uno durante un fotograma. o: hacia dónde queda su objetivo (dx, dz, d), a qué distancia está el jugador (dp) y hacia dónde irá (mx, mz) y con qué ganas (mv), que se puede cambiar.
// Si devuelve true ya lo ha hecho todo; si no, el juego lo mueve, lo gira y mira si te toca, como a cualquier enemigo
export const ACT = {
  rolo(g, e, dt, o) { // se hace una bola y sale rodando; rebota
    if (!e.st) { if (o.dp < 9.5 && e.atk < 0) { e.st = 1; e.tt = 0.55; e.form = 'bola'; e.lift = 0.56; e.rx = 0; aim(g, e, 0.2); g.fx.lane(e.x, e.z, e.a, 9, 1.3, 0.55); audio.play('charge'); } return; }
    e.tt -= dt; e.amp = 0; if (e.st === 1) { e.rx += dt * 16; if (Math.random() < dt * 20) g.fx.smoke(e.x, 0.2, e.z, 1, '#ffffff', 1.6, 0.5); if (e.tt <= 0) { e.st = 2; e.tt = 1.8; } return true; }
    e.x += e.cx * 11.5 * dt; e.z += e.cz * 11.5 * dt; e.rx += dt * 20; bounce(g, e); if (touch(g, e)) { e.cx = -e.cx; e.cz = -e.cz; } if (e.tt <= 0) { e.st = 0; e.form = ''; e.lift = e.rx = 0; e.atk = rnd(2.4, 3.8); e.stun = 0.6; } return true;
  },
  crab(g, e, dt, o) { // va de lado, a bandazos, sin dejar de mirarte, y de cerca se lanza a pellizcar: cojeas un rato
    if (e.st) { e.tt -= dt; e.amp = 1; e.ph += dt * 26; if (e.st === 1) { if (e.tt <= 0) { aim(g, e, 0.15); e.st = 2; e.tt = 0.4; audio.play('swoosh', 1.3); } return true; }
      e.x += e.cx * 11.5 * dt; e.z += e.cz * 11.5 * dt; if (touch(g, e)) { g.bog = Math.max(g.bog, e.c.pinch); g.fx.num.add(tr('¡PELLIZCO!'), g.x, 2.6, g.z, { c: '#ff8a5a', s: 0.75, life: 0.8 }); e.tt = 0; } g.bound(e); if (e.tt <= 0) { e.st = 0; e.atk = rnd(1.8, 3); } return true; }
    if (o.dp < 3.8 && e.atk < 0) { e.st = 1; e.tt = 0.32; aim(g, e); return true; }
    e.tt -= dt; if (e.tt <= 0) { e.tt = rnd(0.45, 0.95); e.side = -(e.side || pick([-1, 1])); } const k = o.d > 2 ? 0.95 : 0.35; o.look = true; o.mx = o.dx * 0.7 - o.dz * e.side * k; o.mz = o.dz * 0.7 + o.dx * e.side * k;
  },
  ping(g, e, dt, o) { // se tira de barriga y cruza la plaza
    if (!e.st) { if (o.dp < 12 && e.atk < 0) { e.st = 1; e.tt = 0.42; aim(g, e, 0.15); g.fx.lane(e.x, e.z, e.a, 12, 1.2, 0.42); } return; }
    if (e.st === 1) { e.tt -= dt; e.rx = clamp(1 - e.tt / 0.42, 0, 1) * 1.5; e.lift = e.rx * 0.2; if (e.tt <= 0) { e.st = 2; e.v = 16; audio.play('swoosh'); } return true; }
    e.v *= Math.exp(-1.05 * dt); e.x += e.cx * e.v * dt; e.z += e.cz * e.v * dt; e.amp = 0.4; e.ph += dt * 20; if (Math.random() < dt * 26) g.fx.smoke(e.x, 0.15, e.z, 1, '#e6f6ff', 1.4, 0.45); touch(g, e, 1.3); g.bound(e); if (e.v < 5) { e.st = 0; e.rx = e.lift = 0; e.atk = rnd(2.2, 3.6); e.stun = 0.4; } return true;
  },
  topo(g, e, dt, o) { // va por debajo, donde nada le toca, y sale a tus pies
    if (!e.st) { e.hid = true; e.form = 'monte'; e.tt += dt; if (Math.random() < dt * 14) g.fx.bits.add({ x: e.x + rnd(-0.4, 0.4), y: 0.3, z: e.z + rnd(-0.4, 0.4), vx: rnd(-1.5, 1.5), vy: rnd(2, 4), vz: rnd(-1.5, 1.5), c: pick(['#9a6b46', '#7d5436']), s: 0.2, life: 0.5 }); if (o.dp < 1.4 || e.tt > 7) { e.st = 1; e.tt = 0.75; g.fx.mark(e.x, e.z, 1.9, 0.75); audio.play('fuse'); } return; }
    if (e.st === 1) { e.tt -= dt; e.amp = 1; e.ph += dt * 30; if (e.tt <= 0) { e.st = 2; e.tt = 4.5; e.stun = 0.9; e.hid = false; e.form = ''; e.y = 1.1; e.vy = 0; e.pop = 0.4; g.fx.burst(e.x, 0.3, e.z, 9, ['#9a6b46', '#7d5436', '#b58258'], 6, 0.26); audio.play('thud'); const dx = g.x - e.x, dz = g.z - e.z; if (hyp(dx, dz) < 2.1) { e.hit2 = g.clock + 1; g.hurt(e.c.dmg, dx, dz, e.c.kick, 0.35); } } return true; }
    if (e.y > 0) { e.vy -= 24 * dt; e.y = Math.max(0, e.y + e.vy * dt); } o.mv = 0.55; e.tt -= dt; if (e.tt <= 0) { e.st = 0; e.tt = 0; g.fx.smoke(e.x, 0.3, e.z, 4, '#d9b08c', 2.4, 0.6); }
  },
  pato(g, e, dt, o) { // en fila detrás del primero; si cae, manda el siguiente
    const l = e.lead; if (!l || l.dead) { e.lead = null; return; } const x = l.x - Math.sin(l.a) * 1.15 - e.x, z = l.z - Math.cos(l.a) * 1.15 - e.z, d = hyp(x, z) || 1; o.mx = x / d; o.mz = z / d; o.mv = clamp(d * 2, 0, 1.5);
  },
  bat(g, e, dt, o) { // da vueltas en alto y se lanza a por la punta de la torre
    const y = e.st ? 0.7 : 1.35 + Math.sin(e.ph * 0.13) * 0.25; e.y += (y - e.y) * Math.min(1, dt * 7); e.amp = 1;
    if (!e.st) { e.ph += dt * 11; const s = Math.sign(e.off) || 1, k = clamp((o.dp - 5.5) / 2.5, -1, 1); o.look = true; o.mx = o.dx * k - o.dz * s * (1.1 - Math.abs(k)); o.mz = o.dz * k + o.dx * s * (1.1 - Math.abs(k)); if (o.dp < 8.5 && e.atk < 0) { e.st = 1; e.tt = 0.32; audio.play('swoosh'); } return; }
    e.tt -= dt; e.ph += dt * 34; if (e.st === 1) { e.a = Math.atan2(o.dx, o.dz); e.fl = Math.max(e.fl, 0.45); if (e.tt <= 0) { aim(g, e, 0.25); e.st = 2; e.tt = 0.85; } return true; }
    e.x += e.cx * 12.5 * dt; e.z += e.cz * 12.5 * dt; touch(g, e, 1, 1); g.bound(e); if (e.tt <= 0) { e.st = 0; e.atk = rnd(1.8, 3); } return true;
  },
  palo(g, e, dt, o) { // se come los billetes del suelo y engorda; bien cebada, echa a volar con todo. Si cae, los devuelve
    if (e.st) { const r = hyp(e.x, e.z) || 1; e.y += dt * 2.2; o.mx = e.x / r - o.dx * 0.5; o.mz = e.z / r - o.dz * 0.5; o.mv = 1.15; e.ph += dt * 30; e.amp = 1; if (r > R + 1.2 || e.y > 7) { e.dead = e.gone = true; g.fx.num.add(tr('¡SE ESCAPA!'), e.x, 2, e.z, { c: '#ff5a48', s: 0.7 }); return true; } return; }
    let b = e.prey; if (!b || b.done || b.fly) { b = null; let bd = 14; for (const p of g.picks) if (!p.fly && !p.done && p.t > 0.7 && p.y < 0.7) { const d = hyp(p.x - e.x, p.z - e.z); if (d < bd) { bd = d; b = p; } } e.prey = b; }
    if (b) { const x = b.x - e.x, z = b.z - e.z, d = hyp(x, z) || 1; o.mx = x / d; o.mz = z / d; if (d < 0.7) { b.done = true; e.loot = (e.loot || 0) + b.v; e.s = Math.min(e.s * 1.07, 1.9); e.n = (e.n || 0) + 1; g.fx.num.add('-$' + Math.max(1, Math.round(b.v)), e.x, 1.7 * e.s, e.z, { c: '#ff5a48', s: 0.6, life: 0.7 }); audio.play('hit', 1.6); if (e.n >= 8) { e.st = 1; g.fx.smoke(e.x, 0.4, e.z, 4); } } }
    else { const s = Math.sign(e.off) || 1; o.mx = o.dp > 7 ? o.dx : -o.dz * s; o.mz = o.dp > 7 ? o.dz : o.dx * s; o.mv = 0.6; }
    if (o.dp < 2.6) { o.mx = -o.dx; o.mz = -o.dz; o.mv = 1.1; }
  },
  alien(g, e, dt, o) { // desaparece y sale a tu lado
    if (!e.st) { if (o.dp < 15 && o.dp > 2 && e.atk < 0) { e.st = 1; e.tt = 0.4; audio.play('zap'); } return; }
    e.tt -= dt; e.amp = 0; if (e.st === 1) { e.pop = clamp(e.tt / 0.4, 0, 1); e.a += dt * 22; if (e.tt > 0) return true; g.fx.ring(e.x, e.z, 1.8, '#ff5ad0', 0.35); g.fx.sparks(e.x, 0.9, e.z, 8, '#7be35f', 6); const f = Math.atan2(g.vz, g.vx) || 0; for (let i = 0; i < 8; i++) { const a = f + rnd(-1.7, 1.7) + i * 0.4, x = g.x + Math.cos(a) * 3.8, z = g.z + Math.sin(a) * 3.8; if (hyp(x, z) < R && g.world.clear(x, z, 0.8)) { e.x = x; e.z = z; break; } } e.pop = 0; e.st = 2; e.tt = 0.45; g.fx.ring(e.x, e.z, 1.8, '#7be35f', 0.45); g.fx.sparks(e.x, 0.9, e.z, 8, '#ff5ad0', 6); return true; }
    aim(g, e); if (e.tt <= 0) { e.st = 0; e.atk = rnd(2.4, 3.8); } return true;
  },
};
// Lo que un bicho o un jefe tiene además de su cuerpo de siempre. Al arrancar la batalla se construye lo del barrio, y nada más
export const FORMS = { rolo: 'bola', topo: 'monte', boss10: 'aleta' };
// Al caer, cualquiera vuelve a ser él mismo
export const plain = e => { e.hid = false; e.form = ''; e.rx = e.lift = 0; };

/* ---------- Ataques propios de los jefes ---------- */
// wind: segundos de aviso · say: lo que se grita al empezar · start: al empezar el aviso · go: al acabarlo · run: lo que dura después, hasta que devuelve true
export const MOVES = {
  stampede: { wind: 0.75, // Búfalo Billete: tres embestidas sin respirar
    start(g, e, o) { e.left = o.rage ? 4 : 3; aim(g, e, 0.15); g.fx.lane(e.x, e.z, e.a, 13, 3.6, 0.75); }, go(g, e) { e.tt = 0.75; e.run = true; },
    run(g, e, dt, o) {
      e.tt -= dt; if (e.run) { e.x += e.cx * 16.5 * dt; e.z += e.cz * 16.5 * dt; e.amp = 1.1; e.ph += dt * 14; if (Math.random() < dt * 45) g.fx.smoke(e.x, 0.3, e.z, 1, '#ffffff', 2, 1); if (o.d < e.r + 0.9 && e.tt > 0) { g.hurt(e.c.dmg * 0.8, e.cx, e.cz, e.c.kick * 0.85, 0.35, true); e.tt = 0; } if (e.tt > 0) return; e.run = false; if (!--e.left) return true; e.tt = 0.55; aim(g, e, 0.15); g.fx.lane(e.x, e.z, e.a, 13, 3.6, 0.55); audio.play('charge'); return; }
      e.amp = 0.2; e.fl = Math.max(e.fl, 0.3 + 0.3 * Math.sin(g.clock * 40)); if (e.tt <= 0) { e.run = true; e.tt = 0.75; }
    } },
  ink: { wind: 0.6, // Capitán Pulpo: bombas de tinta que dejan charcos
    go(g, e, o) { const n = o.rage ? 7 : 5; for (let i = 0; i < n; i++) { const a = rnd(PI * 2), r = i ? rnd(2, 4.2) : 0; g.wild.lob('ink', e, g.x + g.vx * 0.2 + Math.cos(a) * r, g.z + g.vz * 0.2 + Math.sin(a) * r, 0.95 + i * 0.09, 2.1, 10, 7); } } },
  snow: { wind: 0.65, // Yeti Montaña: bolas de nieve como coches
    go(g, e, o) { const n = o.rage ? 5 : 3; for (let i = 0; i < n; i++) g.wild.lob('snow', e, g.x + g.vx * (0.5 + i * 0.25) + (i ? rnd(-2, 2) : 0), g.z + g.vz * (0.5 + i * 0.25) + (i ? rnd(-2, 2) : 0), 0.95 + i * 0.32, 2.5, 15, 11); } },
  quake: { wind: 0.7, // Don Bulldozer: revienta el suelo en línea recta
    start(g, e) { aim(g, e, 0.2); }, go(g, e, o) { for (const w of o.rage ? [-0.42, 0, 0.42] : [-0.2, 0.2]) for (let i = 1; i < 7; i++) g.wild.hit(e.x + Math.sin(e.a + w) * (1.4 + i * 2.3), e.z + Math.cos(e.a + w) * (1.4 + i * 2.3), 1.6, 0.3 + i * 0.13, 15, 11, 'quake'); g.shake = Math.max(g.shake, 0.5); audio.play('crash'); } },
  trunk: { wind: 0.7, say: '¡ALÉJATE!', // Doña Trompa: aspira y luego sopla
    go(g, e) { e.tt = 2.3; g.fx.mark(e.x, e.z, 6.2, 2.3); audio.play('wind'); },
    run(g, e, dt, o) {
      e.tt -= dt; e.a = angDamp(e.a, Math.atan2(o.dx, o.dz), 5, dt); e.amp = 0.4; const ux = o.dx / o.d, uz = o.dz / o.d;
      if (e.tt > 0) { const k = clamp(1.5 - o.d / 14, 0, 1) * 3.9 * dt; if (o.d > e.r + 1) { g.x -= ux * k; g.z -= uz * k; } for (let i = 0; i < 2; i++) { const a = Math.atan2(uz, ux) + rnd(-0.7, 0.7), r = rnd(4, 11); g.fx.glow.add({ x: e.x + Math.cos(a) * r, y: rnd(0.5, 3), z: e.z + Math.sin(a) * r, vx: -Math.cos(a) * 17, vy: 0, vz: -Math.sin(a) * 17, c: '#ffffff', s: 0.13, len: 9, ang: -a, g: 0, life: r / 24 }); } return; }
      g.fx.boom(e.x, 1, e.z, 6.2, '#ffffff'); g.fx.ring(e.x, e.z, 9, '#ff9cc4', 0.5); audio.play('boom'); g.shake = Math.max(g.shake, 0.5); if (o.d < 6.6) g.hurt(17, ux, uz, 15, 0.7, true); return true;
    } },
  beat: { wind: 0.6, say: '¡AL RITMO!', // DJ Búho: la pista se enciende a cuadros, primero unos y luego los otros
    go(g, e, o) { e.left = o.rage ? 5 : 4; e.tt = 0; e.bx = g.x; e.bz = g.z; },
    run(g, e, dt) {
      e.tt -= dt; e.amp = 1; e.ph += dt * 9; e.a += dt * 3; if (e.tt > 0) return; if (!e.left) return true; e.tt = e.left > 1 ? 0.8 : 0.95; const S = 4.3; for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) if (((i + j + e.left) & 1) === 0) { const x = e.bx + i * S, z = e.bz + j * S; if (hyp(x, z) < R + 1) g.wild.hit(x, z, 2.05, 0.8, 12, 9, 'beat'); } e.left--; audio.play('hit', 0.6);
    } },
  dive: { wind: 0.55, say: '¡QUE VIENE!', // Don Tiburón: bucea por el asfalto y salta a morder
    go(g, e, o) { e.hid = true; e.form = 'aleta'; e.y = 0; e.tt = o.rage ? 1.6 : 2.2; e.run = true; g.fx.smoke(e.x, 0.3, e.z, 10, '#dff6ff', 4, 0.9); audio.play('swoosh'); },
    run(g, e, dt, o) {
      e.tt -= dt; if (e.run) { e.amp = 0; const v = Math.min(8.8, o.d * 5); e.a = angDamp(e.a, Math.atan2(o.dx, o.dz), 6, dt); e.x += Math.sin(e.a) * v * dt; e.z += Math.cos(e.a) * v * dt; if (Math.random() < dt * 24) g.fx.smoke(e.x, 0.15, e.z, 1, '#dff6ff', 1.5, 0.6); if (e.tt < 0 || (o.d < 1.2 && e.tt < 1.2)) { e.run = false; e.tt = 0.72; g.fx.mark(e.x, e.z, 3.2, 0.72); audio.play('fuse'); } return; }
      if (e.tt > 0) return; plain(e); e.y = 0.2; e.vy = 12; g.fx.boom(e.x, 0.3, e.z, 3.4, '#dff6ff'); g.fx.burst(e.x, 0.4, e.z, 14, ['#dff6ff', '#8fc6e8', '#ffffff'], 9, 0.28); audio.play('crash'); g.shake = Math.max(g.shake, 0.6); if (o.d < 3.5) g.hurt(e.c.dmg, o.dx, o.dz, e.c.kick, 0.45, true); return true;
    } },
  beam: { wind: 0.7, say: '¡QUE NO TE PILLE LA LUZ!', // El Casero Cósmico: un foco que te persigue y se lleva el piso de arriba
    go(g, e) { e.tt = 3.4; e.bx = e.x + Math.sin(e.a) * 3; e.bz = e.z + Math.cos(e.a) * 3; e.lock = 0; audio.play('zap'); },
    run(g, e, dt, o) {
      e.tt -= dt; e.amp = 0.3; e.a = angDamp(e.a, Math.atan2(o.dx, o.dz), 6, dt); const dx = g.x - e.bx, dz = g.z - e.bz, d = hyp(dx, dz) || 1, v = Math.min(o.rage ? 5.9 : 5.2, d * 6) * dt; e.bx += dx / d * v; e.bz += dz / d * v; const on = d < 1.7; e.lock = on ? e.lock + dt : Math.max(0, e.lock - dt * 0.8); g.wild.light(e.bx, e.bz, clamp(e.lock / 0.95, 0, 1), Math.min(1, e.tt * 4));
      if (on && g.clock > (e.hit3 || 0)) { e.hit3 = g.clock + 0.45; g.hurt(4, dx, dz, 3, 1); } if (e.lock > 0.95) { e.lock = -0.6; if (g.n > 1) { g.collapse(g.n - 1); g.ui.shout(tr('¡ABDUCIDO!'), 'bad'); } audio.play('zap'); } return e.tt <= 0;
    } },
};

/* ---------- Lo que cae y lo que se queda en el suelo ---------- */
export class Wild {
  constructor(game) {
    this.g = game; const c = new T.CircleGeometry(1, 22); c.rotateX(-PI / 2); this.ink = new T.InstancedMesh(c, new T.MeshBasicMaterial({ color: '#2b1650', transparent: true, opacity: 0.84, depthWrite: false }), MIRE); this.ink.frustumCulled = false; this.ink.renderOrder = 3; game.scene.add(this.ink);
    const b = this.beam = new T.Group(), cone = new T.CylinderGeometry(0.7, 1.7, 15, 26, 1, true); this.ray = new T.Mesh(cone, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color('#5dffc0') }, a: { value: 0.5 } }, vertexShader: 'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float a;varying float h;void main(){gl_FragColor=vec4(c*a*(1.-h*.75),1.);}' })); this.ray.position.y = 7.5; this.ring = game.makeRing(); this.ring.scale.setScalar(1.9); this.ring.position.y = 0.09; this.ring.material.uniforms.c.value.set('#5dffc0'); this.ring.material.uniforms.w.value = 0.2; b.add(this.ray, this.ring); game.scene.add(b); this.reset();
  }
  reset() { this.hits = []; this.lobs = []; this.pools = []; this.ink.count = 0; this.ink.visible = this.beam.visible = false; this.cool = 0; this.g.bog = 0; }
  // Golpe que avisa en el suelo y cae 'wait' segundos después
  hit(x, z, r, wait, dmg, kick, kind) { const d = hyp(x, z), m = R + 0.5; if (d > m) { if (kind !== 'ink' && kind !== 'snow') return; x *= m / d; z *= m / d; } this.g.fx.mark(x, z, r, wait); const o = { x, z, r, t: wait, dmg, kick, kind }; this.hits.push(o); return o; }
  lob(kind, e, x, z, T2, r, dmg, kick) { const o = this.hit(x, z, r, T2, dmg, kick, kind); this.lobs.push({ kind, x0: e.x, y0: 2.2 * e.s, z0: e.z, x1: o.x, z1: o.z, x: e.x, y: 3, z: e.z, t: 0, T: T2, h: rnd(4, 6) }); audio.play('shot'); }
  light(x, z, k, a) { const u = this.ring.material.uniforms; this.beam.visible = true; this.beam.position.set(x, 0, z); this.ray.material.uniforms.a.value = (0.4 + 0.12 * Math.sin(this.g.clock * 30) + k * 0.35) * a; u.k.value = Math.max(0.001, k); u.f.value = 0.45 + k * 0.4; u.c.value.set(k > 0.6 ? '#ff5a48' : '#5dffc0'); }
  // Un bicho de los del barrio, o una fila entera si van en fila
  brood(k, x, z) { const g = this.g, n = ENEMIES[k].pack || 1; let l = g.spawn(k, x, z); const a = Math.atan2(l.z - g.z, l.x - g.x); for (let i = 1; i < n; i++) { const e = g.spawn(k, l.x + Math.cos(a) * 1.15, l.z + Math.sin(a) * 1.15); e.lead = l; l = e; } return l; }
  // El jefe llama a los suyos
  pets(e, rage) { const g = this.g, k = LANDS[g.land].wild[0][0], n = ENEMIES[k].pack ? rage ? 2 : 1 : rage ? 4 : 3; for (let i = 0; i < n; i++) { const a = i * 1.8 + e.a, s = this.brood(k, e.x + Math.cos(a) * 2.8, e.z + Math.sin(a) * 2.8); g.fx.smoke(s.x, 0.5, s.z, 3); } }

  update(dt) {
    const g = this.g, play = g.state === 'play'; this.beam.visible = false; g.bog = Math.max(0, g.bog - dt); if (!play) this.hits.length = this.lobs.length = 0;
    for (const h of this.hits) { if ((h.t -= dt) > 0) continue; h.done = true; const dx = g.x - h.x, dz = g.z - h.z, on = hyp(dx, dz) < h.r + 0.35, K = h.kind;
      if (K === 'ink') { g.fx.burst(h.x, 0.3, h.z, 10, ['#2b1650', '#5a2f9a', '#2b1650'], 7, 0.26); g.fx.ring(h.x, h.z, h.r * 1.2, '#5a2f9a', 0.35); this.pools.push({ x: h.x, z: h.z, r: h.r * 1.05, t: 0 }); if (this.pools.length > MIRE) this.pools.shift(); audio.play('thud'); }
      else if (K === 'snow') { g.fx.burst(h.x, 0.4, h.z, 14, ['#ffffff', '#cfe9ff'], 8, 0.34); g.fx.ring(h.x, h.z, h.r * 1.2, '#cfe9ff', 0.4); g.shake = Math.max(g.shake, 0.3); audio.play('crash'); if (on) g.bog = Math.max(g.bog, 1); }
      else if (K === 'beat') { g.fx.ring(h.x, h.z, h.r, pick(['#27f0e2', '#ff4fc4', '#ffe23d']), 0.35); g.fx.sparks(h.x, 0.3, h.z, 5, pick(['#27f0e2', '#ff4fc4']), 8); if (this.beatT !== g.clock) { this.beatT = g.clock; audio.play('boom'); g.shake = Math.max(g.shake, 0.22); } }
      else { g.fx.burst(h.x, 0.2, h.z, 7, ['#9a94a8', '#6f6a80', '#ffcf1f'], 7, 0.3); g.fx.ring(h.x, h.z, h.r, '#ffcf1f', 0.3); audio.play('thud'); g.shake = Math.max(g.shake, 0.25); }
      if (on && play && g.clock > this.cool) { this.cool = g.clock + 0.55; g.hurt(h.dmg, dx, dz, h.kick, 0.4, true); } }
    this.hits = this.hits.filter(h => !h.done);
    for (const l of this.lobs) { l.t += dt; const q = Math.min(1, l.t / l.T); l.x = lerp(l.x0, l.x1, q); l.z = lerp(l.z0, l.z1, q); l.y = lerp(l.y0, 0.3, q) + Math.sin(q * PI) * l.h; } this.lobs = this.lobs.filter(l => l.t < l.T);
    // charcos de tinta: mientras los pisas, corres menos
    let n = 0; for (const p of this.pools) { p.t += dt; const s = p.r * Math.min(1, p.t * 6) * clamp((7 - p.t) * 1.4, 0, 1); if (play && hyp(g.x - p.x, g.z - p.z) < s) g.bog = Math.max(g.bog, 0.15); O.position.set(p.x, 0.045 + n * 0.002, p.z); O.scale.set(Math.max(0.01, s), 1, Math.max(0.01, s)); O.updateMatrix(); this.ink.setMatrixAt(n++, O.matrix); }
    this.pools = this.pools.filter(p => p.t < 7); this.ink.count = n; this.ink.visible = n > 0; if (n) this.ink.instanceMatrix.needsUpdate = true;
  }
}
