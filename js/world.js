// Monta cada nivel: suelo, casas, obstáculos y luz. Lo que hay en cada sitio está en places.js y los suelos, en ground.js.
import * as T from '../lib/three.module.min.js';
import { B, mesh, alive, canvasTex, shared, rng, damp } from './gfx.js';
import { City } from './city.js';
import { Signs } from './signs.js';
import { rockGeo } from './models.js';
import { paintGround, SIZE } from './ground.js';
import { placeOf, STREET, SOLID, cone, PLACES } from './places.js';

export const R = 22;               // radio de la plaza
const PI = Math.PI, CIUDAD = PLACES[0].kit;
const CALM = matchMedia('(prefers-reduced-motion: reduce)');   // sin balanceos si el sistema pide menos movimiento
// Semilla del reparto de obstáculos y piedras de los nueve primeros niveles: cambiar el decorado no los mueve de sitio
const DEAL = [1070019337, -1466728958, 111488255, -313957806, -2075835437, -1520677376, 317878155, -2042199149, 792113104];

// Cielo en degradado, con nubes de juguete al fondo
export const paintSky = (x, top, haze) => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, top); g.addColorStop(0.75, haze); g.addColorStop(1, haze); x.fillStyle = g; x.fillRect(0, 0, 4, 256); };
const sky = th => canvasTex(4, 256, x => paintSky(x, th.sky, th.haze));
export const wipeOut = g => g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.dispose?.(); if (!o.material.userData.shared) { o.material.map?.dispose(); o.material.dispose(); } } });   // libera la memoria de un escenario

/* Lo que rodea una plaza. Lo comparten los niveles y los sitios de tu ciudad (town.js), que dejan libres las calles que llegan. ways: hacia dónde salen (ángulos) · gates: qué tramos de valla se abren · hard: apunta lo que ocupa cada cosa, porque allí se anda por la acera */
// Va por pasos (yield) para poder repartirlo entre fotogramas
export function* dress(c, K, city) {
  const { near, r, r2, th, spots } = c, gap = !!city, mark = () => near.p.length, busy = (x, z) => city.ways.some(a => { const u = Math.cos(a), v = Math.sin(a); return x * u + z * v > 0 && Math.abs(z * u - x * v) < 9; });
  for (let i = 0; i < 30; i++) { const a = i / 30 * PI * 2, front = Math.sin(a) > 0.35; if (!gap && (Math.abs(((a + PI / 4) % (PI / 2)) - 0) < 0.2 || Math.abs(((a + PI / 4) % (PI / 2)) - PI / 2) < 0.2)) continue; const a2 = a + (r2() - 0.5) * 0.09, d2 = 33.7 - r2() * 1.1, x = Math.cos(a2) * d2, zz = Math.sin(a2) * d2; if (gap && busy(x, zz)) continue; const m = mark(); if (i % 3 === 0 && !front) { K.farola(near, x, zz, th); spots.push([x, zz, 0.8]); } else { const k = front ? 0.55 + r() * 0.2 : 0.9 + r() * 0.5; K.planta(near, x, zz, k, r2, front, th); spots.push([x, zz, 1.9 * k, 0.36]); } city?.hard(m, x, zz, PI / 4, 0.9); yield; }
  // vallas del borde
  for (let i = 0; i < 56; i++) {
    const a = i / 56 * PI * 2; if (city?.gates.some(k => Math.abs(i - k) < 2)) continue; if (i % 7 < 2 && !gap) { if (th.cones && i % 7 === 0 && r2() < 0.6) cone(near, Math.cos(a) * 24.2, Math.sin(a) * 24.2, r2() < 0.25); continue; } const d = 24.1 + (r2() - 0.5) * 0.22; near.at(Math.cos(a) * d, 0, Math.sin(a) * d, -a + (r2() - 0.5) * 0.2);
    K.valla(near, i, r2); spots.push([Math.cos(a) * 24.1, Math.sin(a) * 24.1, 1.1, 0.26]); yield;
  }
  // Mobiliario de la acera de enfrente, repartido sin compás
  { const P = K.trastos || Object.values(STREET), n0 = r2() * P.length | 0; for (let i = 0; i < 13; i++) { const a = (i + 0.2 + r2() * 0.6) / 13 * PI * 2, w = ((a + PI / 4) % (PI / 2)) * 2 / PI; if (!gap && Math.abs(w - 0.5) > 0.36) continue; const X = Math.cos(a) * 31, Z = Math.sin(a) * 31; if (gap && busy(X, Z)) continue; const ry = -a - PI / 2 + (r2() - 0.5) * 0.12, m = mark(); near.at(X, 0, Z, ry); P[(n0 + i * 5) % P.length](near, r2, th.night); city?.hard(m, X, Z, ry, 1.7); spots.push([X, Z, 1.5, 0.3]); yield; } }
}
// Obstáculos sólidos y piedras traicioneras. 'keep' son sitios que hay que dejar libres: [x, z, radio]
export function clutter(g, K, th, q, n, spots, keep = []) {
  const solids = [], rocks = [], s = new B(), free = (x, zz, d) => solids.every(s => Math.hypot(s.x - x, s.z - zz) > s.r + d) && rocks.every(s => Math.hypot(s.x - x, s.z - zz) > d + 0.6) && keep.every(k => Math.hypot(k[0] - x, k[1] - zz) > k[2] + 1);
  th.solids.forEach((k, i) => { const a = PI / 4 + i * PI / 2 + (q() - 0.5) * 0.7, d = 10.5 + q() * 4, x = Math.cos(a) * d, zz = Math.sin(a) * d; if (keep.length && i === 2) return; /* en la ciudad, ahí va la torre plantada */ s.at(x, 0, zz, PI / 4); const rad = (K.solidos?.[k] || SOLID[k])(s); solids.push({ x, z: zz, r: rad }); spots.push([x, zz, rad * 1.75, 0.5]); });
  s.at(); g.add(alive(s.build())); const rg = rockGeo();
  for (let t = 0; rocks.length < n && t < 300; t++) { const a = q() * PI * 2, d = 6.5 + q() * 13, x = Math.cos(a) * d, zz = Math.sin(a) * d; if (!free(x, zz, 3)) continue; const m = mesh(rg.clone()); m.position.set(x, 0, zz); m.rotation.y = q() * 6; m.scale.setScalar(1.05 + q() * 0.3); g.add(m); rocks.push({ x, z: zz, r: 0.62, cd: 0, m }); spots.push([x, zz, 1.05, 0.4]); }
  return { solids, rocks };
}

export class World {
  constructor(scene) { this.scene = scene; this.group = null; this.solids = []; this.rocks = []; this.live = []; }
  build(z) {
    const zi = z % 9, th = placeOf(z), K = { ...CIUDAD, ...th.kit }, r = rng(1000 + z * 97), r2 = rng(5000 + z * 31), q = rng(DEAL[z] ?? 9000 + z * 97), chim = [];   // q: obstáculos · r y r2: decorado
    this.drop();
    const g = this.group = new T.Group(); this.theme = th; this.solids = []; this.rocks = []; this.live = [];
    this.scene.background?.dispose?.(); this.scene.background = sky(th); this.scene.fog = new T.Fog(th.haze, 46, 118);
    shared.uRim.value.set(th.rim); shared.uRimK.value = th.rimK; shared.uGlow.value = th.glow ?? (th.night ? 1.3 : 0.5);
    const spots = [];   // sombras de contacto que se pintan en el suelo
    const far = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshLambertMaterial({ color: new T.Color(th.sea || th.out).multiply(new T.Color(th.tint || '#ffffff')) })); far.rotation.x = -PI / 2; far.position.y = th.deep ?? -0.05; g.add(far);
    // Ciudad: rejilla girada 45°. Solo al fondo y a los lados, para no tapar al jugador.
    const b = new B({ lines: false }), near = new B(), cell = 8.4, signs = new Signs(zi, r2);   // 'near' es lo que rodea la plaza: lleva contorno
    const c = { b, near, g, th, r, r2, signs, spots, chim, live: this.live };
    for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) {
      const cx = (i + 0.5) * cell, cz = (j + 0.5) * cell, x = (cx + cz) * Math.SQRT1_2, zz = (cz - cx) * Math.SQRT1_2, dist = Math.hypot(x, zz);
      if (dist < 37.5 || dist > 84 || zz > 12 || Math.abs(x) > 62 || (Math.abs(cx) < 9 || Math.abs(cz) < 9) || K.hueco?.(x, zz)) continue;
      Object.assign(c, { x, z: zz, dist }); if (K.lejos && dist > 60) { if (r() < 0.42) K.lejos(c); continue; }
      if (th.tall) c.h = (th.tall[0] + r() * th.tall[1]) * (0.8 + Math.min(0.8, (dist - 37) / 50)) * (zz > -4 ? 0.7 : 1);
      K.casa(c);
    }
    K.fondo?.(c);
    for (const _ of dress(c, K));
    if (th.clouds) for (let i = 0; i < 9; i++) { const x = -96 + i * 24 + r() * 8, y = 34 + r() * 16, k = 2.6 + r() * 2.4; b.at(); for (let q = -2; q <= 2; q++) b.sph(k * (1.15 - Math.abs(q) * 0.26), th.clouds, x + q * k * 0.85, y - Math.abs(q) * k * 0.1, -104, { seg: 10, glow: 0.5, sz: 0.5, sy: 0.72, limb: [3 + i * 0.105, 0] }); }
    K.aire?.(b, r); b.at(); g.add(signs.build()); near.at(); for (const o of [b, near]) { const m = alive(o.build(), false); m.receiveShadow = false; m.matrixAutoUpdate = false; g.add(m); }
    Object.assign(this, clutter(g, K, th, q, 7 + Math.min(5, z), spots)); this.city = new City(g, th.night, chim, K.flota, th.puff); this.sway = th.sway;
    const ground = new T.Mesh(new T.PlaneGeometry(SIZE, SIZE), new T.MeshLambertMaterial({ map: paintGround(th, zi, spots), alphaTest: th.deep ? 0.5 : 0 })); ground.rotation.x = -PI / 2; ground.receiveShadow = true; g.add(ground);
    for (const f of this.live) f(0, shared.uTime.value);
    this.scene.add(g); return th;
  }
  drop() { if (this.group) { this.scene.remove(this.group); wipeOut(this.group); this.group = null; } }
  // La ciudad se mueve sola y reacciona: salta con los golpes, se dobla con el viento y baila al ganar
  update(rdt, g) {
    const dt = rdt * (g.ts ?? 1), w = g.sim?.wind, s = g.shake || 0, calm = CALM.matches; shared.uTime.value += dt;
    this.dance = damp(this.dance ?? 1, g.state === 'won' ? 3 : 1, 3, rdt); if (s > (this.last || 0) + 0.15) this.vel = (this.vel || 0) + s * 11; this.last = s; this.vel = ((this.vel || 0) - (this.jump || 0) * 170 * rdt) * Math.exp(-5 * rdt); this.jump = (this.jump || 0) + this.vel * rdt;
    shared.uDance.value = calm ? 0 : this.dance; shared.uHouse.value = calm ? 0 : Math.min(this.dance, 2.2) * this.sway; shared.uThump.value = calm ? 0 : this.jump; const v = shared.uWind.value; v.x = damp(v.x, calm || !w ? 0 : w.x / 60, 3, rdt); v.y = damp(v.y, calm || !w ? 0 : w.z / 60, 3, rdt);
    this.city?.update(dt, this.dance); for (const f of this.live) f(dt, shared.uTime.value);
  }
  // Empuja un círculo fuera de los obstáculos. Devuelve la normal del choque si lo hay.
  collide(o, rad) {
    let hit = null;
    for (const s of this.solids) { const dx = o.x - s.x, dz = o.z - s.z, d = Math.hypot(dx, dz), m = s.r + rad; if (d < m && d > 1e-4) { o.x = s.x + dx / d * m; o.z = s.z + dz / d * m; hit = [dx / d, dz / d]; } }
    return hit;
  }
  clear(x, z, d) { return this.solids.every(s => Math.hypot(s.x - x, s.z - z) > s.r + d) && this.rocks.every(s => Math.hypot(s.x - x, s.z - z) > d); }
}
