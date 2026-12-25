// Tu ciudad: las plazas que vas ganando, una al lado de otra en el mismo mapa. Cada zona se construye una vez y se queda montada.
import * as T from '../lib/three.module.min.js';
import { B, mesh, alive, canvasTex, shared, rng } from './gfx.js';
import { World, R, STEP, dress, clutter, paintSky, wipeOut } from './world.js';
import { PLACES, cone } from './places.js';
import { City } from './city.js';
import { Signs } from './signs.js';
import { paintGround, SIZE } from './ground.js';
import { floorGeo, roofGeo, ITEM_GEO } from './models.js';
import { FLOOR_H } from './tower.js';
import { LANDS, unpack, bank, cap } from './lands.js';
import { t as tr } from './text.js';

const PI = Math.PI, hyp = Math.hypot, AVE = STEP / Math.SQRT2, CELL = AVE / 5, DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]], CIUDAD = PLACES[0].kit;
export const PLANT = [-6.4, -8.6], PILE = [-2.5, -9.4], RISE = [-6.6, -3.6];   // torre plantada, sus billetes y el círculo para subirla, dentro de cada plaza
const TALL = 1.25, PAD = 38;   // tamaño de la torre plantada · distancia de la plaza al círculo del solar
const KEEP = [[...PLANT, 2.4], [...PILE, 1.6], [...RISE, 1.8], [0, 0, 2]];
const FADE = 2.6, SEG = 9;   // donde se tocan dos zonas, el suelo de la nueva se difumina sobre el de la vieja
// Suelo de una zona: e = hasta dónde llega por el este, sur, oeste y norte; soft = en qué lados se difumina
const slab = map => { const g = new T.PlaneGeometry(1, 1, SEG, SEG); g.setAttribute('color', new T.BufferAttribute(new Float32Array(4 * (SEG + 1) ** 2).fill(1), 4)); const m = new T.Mesh(g, new T.MeshLambertMaterial({ map, vertexColors: true, transparent: true, depthWrite: false })); m.receiveShadow = true; return m; };
function lay(m, e, soft) {
  // malla en trozos pequeños: un suelo de dos triángulos enormes pierde precisión al pasar por debajo de la cámara
  const A = m.geometry.attributes, cut = (a, b) => Array.from({ length: SEG + 1 }, (_, i) => i === 0 ? -a - FADE : i === SEG ? b + FADE : -a + FADE + (a + b - 2 * FADE) * (i - 1) / (SEG - 2)), X = cut(e[2], e[0]), Z = cut(e[3], e[1]);
  for (let j = 0; j <= SEG; j++) for (let i = 0; i <= SEG; i++) { const k = j * (SEG + 1) + i, x = X[i], z = Z[j]; A.position.setXYZ(k, x, 0, z); A.normal.setXYZ(k, 0, 1, 0); A.uv.setXY(k, x / SIZE + 0.5, 0.5 - z / SIZE); A.color.setW(k, (i === SEG && soft[0]) || (j === SEG && soft[1]) || (i === 0 && soft[2]) || (j === 0 && soft[3]) ? 0 : 1); }
  for (const k in A) A[k].needsUpdate = true; m.geometry.computeBoundingSphere();
}
const eases = q => { const a = q - 1; return 1 + 2.7 * a * a * a + 1.7 * a * a; };

// Junta los pisos de una torre en una sola pieza: veinte pisos, un solo dibujo
function weld(parts) {
  const join = list => { const g = new T.BufferGeometry(); for (const k of ['position', 'normal', 'color', 'aFx']) { const n = list.reduce((a, p) => a + p.geo.attributes[k].array.length, 0), out = new Float32Array(n); let o = 0; for (const p of list) { const a = p.geo.attributes[k].array; if (k === 'position' || k === 'normal') { const c = Math.cos(p.ry), s = Math.sin(p.ry), y = k === 'position' ? p.y : 0; for (let i = 0; i < a.length; i += 3) { out[o + i] = a[i] * c + a[i + 2] * s; out[o + i + 1] = a[i + 1] + y; out[o + i + 2] = a[i + 2] * c - a[i] * s; } } else out.set(a, o); o += a.length; } g.setAttribute(k, new T.BufferAttribute(out, 3)); } return g; };
  const g = join(parts), h = parts.filter(p => p.geo.userData.hull).map(p => ({ ...p, geo: p.geo.userData.hull })); if (h.length) g.userData.hull = join(h); return g;
}

export class Town extends World {
  constructor(scene) { super(scene); this.zones = []; this.light = null; }
  at(i) { return [LANDS[i].at[0] * STEP, LANDS[i].at[1] * STEP]; }
  find(x, z) { return LANDS.findIndex(l => l.at[0] === x && l.at[1] === z); }
  get next() { return this.d.built ? -1 : this.n < LANDS.length ? this.n : -1; }   // solar en venta
  get front() { return this.d.built ? this.n : -1; }                                // zona levantada con el jefe dentro
  used(x, z) { const i = this.find(x, z); return i >= 0 && i < this.m || (i >= 0 && i === this.next); }

  /* ---- Montaje ---- */
  // d: la ciudad guardada · near: zona donde empieza el jugador. Las de alrededor se montan ya; las demás, poco a poco
  open(d, near, drop) {
    this.close(); const root = this.group = new T.Group(); this.scene.add(root); this.d = d; this.zones = []; this.jobs = []; this.lot = null; this.arena = -1; this.live = []; this.pop = null;
    this.sky = canvasTex(4, 256, () => {}); this.scene.background?.dispose?.(); this.scene.background = this.sky; this.scene.fog = new T.Fog('#ffffff', 46, 118);
    this.far = new T.Mesh(new T.PlaneGeometry(900, 900), new T.MeshLambertMaterial({ transparent: true, depthWrite: false })); this.far.renderOrder = -200; this.far.rotation.x = -PI / 2; this.far.position.y = -0.06; root.add(this.far);
    this.bills = new T.InstancedMesh(ITEM_GEO.bill(), new T.MeshLambertMaterial({ vertexColors: true }), LANDS.length * 40); this.bills.frustumCulled = false; this.bills.count = 0; root.add(this.bills); this.shown = '';
    this.sync(near, drop); this.tone(LANDS[near].th, 1);
  }
  close() { this.drop(); this.zones = []; this.jobs = []; }
  // drop: la torre de esa zona se acaba de ganar y cae del cielo; la valla del solar espera cerrada a que caiga
  sync(near = 0, drop = '') {
    this.locked = drop === 'first';
    this.n = this.d.z.length; this.m = this.n + (this.d.built ? 1 : 0); const [a, b] = LANDS[near].at, far = i => hyp(LANDS[i].at[0] - a, LANDS[i].at[1] - b);
    for (const i of [...Array(this.m).keys()].sort((p, q) => far(p) - far(q))) { if (far(i) < 1.5) { this.raise(i); this.homes(i); } else this.jobs.push(() => this.raise(i), () => this.homes(i)); }
    this.plot(); this.jobs.push(() => this.next >= 0 && this.raise(this.next)); this.fit();   // la siguiente se deja preparada y escondida: al pagarla sube sin tirones
    for (let i = 0; i < this.n; i++) this.jobs.push(() => this.tower(i)); this.tower(near, !!drop);
  }
  // Una plaza con lo suyo. Solo se hace una vez
  raise(i) {
    if (this.zones[i]) { this.zones[i].g.visible = i < this.m; return this.zones[i]; } const l = LANDS[i], th = l.th, K = { ...CIUDAD, ...th.kit }, id = th.id ?? PLACES.indexOf(th), r = rng(1500 + i * 97), r2 = rng(5500 + i * 31), g = new T.Group(), [X, Z] = this.at(i), spots = [], live = [];
    g.position.set(X, 0, Z); const near = new B(), b = new B({ lines: false }), c = { b, near, g, th, r, r2, spots, chim: [], live, signs: null };
    dress(c, K, k => (k + 1) % 14 < 3); K.aire?.(b, r); b.at(); near.at();
    for (const o of [b, near]) if (o.p.length) { const m = alive(o.build(), false); m.receiveShadow = false; g.add(m); }
    // las cuatro salidas: valla puesta o quitada según haya algo al otro lado
    const gates = DIRS.map((_, q) => { const o = new B(); for (const k of [-1, 0, 1]) { const a = (q * 14 + k) / 56 * PI * 2; o.at(Math.cos(a) * 24.1, 0, Math.sin(a) * 24.1, -a); K.valla(o, q * 14 + k + 56, r2); } o.at(); const m = alive(o.build(), false); m.receiveShadow = false; g.add(m); return m; });
    const { solids, rocks } = clutter(g, K, th, rng(9000 + i * 97), 8, spots, KEEP); spots.push([...PLANT, 3.4, 0.4]);
    const city = new City(g, th.night, [], K.flota, th.puff, 3), ground = slab(paintGround(th, id, spots, { px: 1280, cross: AVE, out: th.floor === 'arena' || th.floor === 'luna' ? 'tierra' : th.floor }));
    ground.renderOrder = i - 100; g.add(ground); for (const f of live) f(0, shared.uTime.value);
    const z = this.zones[i] = { i, X, Z, g, gates, solids, rocks, city, ground, live, up: 1 }; g.visible = i < this.m; this.group.add(g); return z;
  }
  // Casas de alrededor: solo donde no hay ni habrá plaza, y nunca delante del jugador
  homes(i) {
    const z = this.zones[i]; if (!z) return; const [a, b0] = LANDS[i].at, key = [-1, 0, 1].flatMap(x => [-1, 0, 1].map(y => +this.used(a + x, b0 + y))).join(''); if (z.key === key) return; z.key = key;
    if (z.homes) { z.g.remove(z.homes); wipeOut(z.homes); } const h = z.homes = new T.Group(), l = LANDS[i], th = l.th, K = { ...CIUDAD, ...th.kit }, r = rng(1700 + i * 97), r2 = rng(5700 + i * 31), b = new B({ lines: false }), near = new B(), signs = new Signs(th.id ?? PLACES.indexOf(th), r2), live = [], N = [];
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) if ((x || y) && this.used(a + x, b0 + y)) N.push([x * STEP, y * STEP]);
    const c = { b, near, g: h, th, r, r2, signs, spots: [], chim: [], live };
    for (let p = -9; p < 9; p++) for (let q = -9; q < 9; q++) {
      const cx = (p + 0.5) * CELL, cz = (q + 0.5) * CELL, x = (cx + cz) * Math.SQRT1_2, zz = (cz - cx) * Math.SQRT1_2, dist = hyp(x, zz), off = v => Math.abs(v - Math.round(v / AVE) * AVE) < 9; r();
      if (dist < 37.5 || dist > 76 || zz > 12 || off(cx) || off(cz) || N.some(n => hyp(x - n[0], zz - n[1]) < Math.max(37.5, dist))) continue;   // cada casa es de la plaza que le pilla más cerca
      Object.assign(c, { x, z: zz, dist }); if (K.lejos && dist > 60) { if (r() < 0.42) K.lejos(c); continue; } if (th.tall) c.h = (th.tall[0] + r() * th.tall[1]) * (0.8 + Math.min(0.8, (dist - 37) / 50)) * (zz > -4 ? 0.7 : 1); K.casa(c);
    }
    b.at(); near.at(); if (signs.p.length) h.add(signs.build()); for (const o of [b, near]) if (o.p.length) { const m = alive(o.build(), false); m.receiveShadow = false; h.add(m); } h.userData.live = live; z.g.add(h);
  }
  // Suelo y vallas al tamaño justo: donde hay vecino, la mitad del camino; donde no, hasta las casas
  fit() {
    for (const z of this.zones) { if (!z) continue; const [a, b] = LANDS[z.i].at, near = DIRS.map(([x, y]) => this.used(a + x, b + y)); lay(z.ground, near.map(o => o ? STEP / 2 : SIZE / 2 - FADE), DIRS.map(([x, y], k) => !(this.find(a + x, b + y) > z.i && this.find(a + x, b + y) < this.m)));
      DIRS.forEach(([x, y], q) => { z.gates[q].visible = !this.way(z.i, a + x, b + y); }); }
    this.zone(this.arena);
  }
  // ¿Se puede pasar de la zona i a la casilla de al lado? En plena batalla, no
  way(i, x, y) { if (this.arena >= 0) return false; const j = this.find(x, y); if (j < 0) return false; return j < this.m || (j === this.next && !this.locked && this.from(j) === i); }
  from(j) { const [a, b] = LANDS[j].at; for (let i = 0; i < j; i++) if (Math.abs(LANDS[i].at[0] - a) + Math.abs(LANDS[i].at[1] - b) === 1) return i; return 0; }

  /* ---- El solar en venta ---- */
  plot() {
    if (this.lot) { this.group.remove(this.lot.g); wipeOut(this.lot.g); this.lot = null; } const i = this.next; if (i < 0) return; const j = this.from(i), [X, Z] = this.at(i), [px, pz] = this.at(j), dx = (X - px) / STEP, dz = (Z - pz) / STEP, g = new T.Group(), r = rng(300 + i), b = new B(), spots = [];
    g.position.set(X, 0, Z); const e = DIRS.map(([x, y]) => this.used(LANDS[i].at[0] + x, LANDS[i].at[1] + y) ? STEP / 2 : SIZE / 2 - FADE), th = { ...LANDS[j].th, tint: null }, box = (x, z, f, s = 1.4) => { if (hyp(x + dx * 22, z + dz * 22) < 7 || (Math.abs(x + dx * 21) < 6.5 && Math.abs(z + dz * 22 + 6.6) < 3)) return; b.at(x, 0, z, r() * 6); f(); spots.push([x, z, s, 0.3]); };
    // obra parada: cinta de balizar, montones de arena, ladrillos y el cartel
    for (let k = 0; k < 40; k++) { const a = k / 40 * PI * 2, x = Math.cos(a) * 22.5, z = Math.sin(a) * 22.5; if (hyp(x + dx * 22, z + dz * 22) < 6) continue; b.at(x, 0, z, -a); b.cyl(0.09, 0.11, 1.15, k % 2 ? '#ff7a2f' : '#ffffff', 0, 0.58, 0, { seg: 7 }); b.box(0.05, 0.2, 3.5, k % 2 ? '#ffd21f' : '#ff3b30', 0, 0.92, 1.76, { c: 0, line: false, limb: [2 + r() * 0.9, 0] }); }
    for (const [x, z, k] of [[-9, -9, 1.3], [11, -5, 1], [6, 11, 0.8], [-12, 7, 0.9]]) box(x, z, () => { b.sph(1.7 * k, '#e2bd7c', 0, 0, 0, { sy: 0.72, seg: 12, gloss: 0 }); b.sph(1.1 * k, '#d6ae6a', 1.3 * k, 0, 0.5, { sy: 0.66, seg: 10, gloss: 0 }); b.cyl(0.05, 0.05, 1.7, '#9a5a2c', 0.4, 1.5 * k, 0, { rz: -0.35, seg: 6 }); b.box(0.42, 0.52, 0.06, '#8a93a0', 0.16, 0.8 * k + 0.2, 0, { rz: -0.35, c: 0.03 }); }, 2.6 * k);
    for (const [x, z] of [[8, -12], [-5, 12], [14, 5]]) box(x, z, () => { for (let y = 0; y < 3; y++) for (let q = 0; q < 3; q++) b.box(0.62, 0.32, 1.3, (y + q) % 2 ? '#d2603a' : '#c2512f', (q - 1) * 0.66, 0.34 + y * 0.35, 0, { c: 0.03 }); b.box(2.1, 0.16, 1.5, '#b87a45', 0, 0.09, 0, { c: 0.02 }); }, 1.9);
    box(3, -4, () => { b.cyl(0.62, 0.5, 1.15, '#ff9f1f', 0, 1.25, 0, { rx: 0.9, seg: 12 }); b.cone(0.5, 0.5, '#ff9f1f', 0, 1.72, 0.62, { rx: 0.9, seg: 12 }); for (const s of [-1, 1]) { b.box(0.12, 1, 0.9, '#33343f', s * 0.66, 0.62, 0, { c: 0.03 }); b.cyl(0.3, 0.3, 0.14, '#2a1a1f', s * 0.8, 0.3, -0.3, { rz: PI / 2, seg: 11 }); } }, 1.5);
    for (let k = 0; k < 7; k++) box((r() - 0.5) * 30, (r() - 0.5) * 30, () => cone(b, b.base.elements[12], b.base.elements[14], r() < 0.3), 0.8);
    // cartel de «se vende» detrás del círculo, mirando a la cámara
    const sx = -dx * 21, sz = -dz * 22 - 6.6; b.at(sx, 0, sz); for (const s of [-1, 1]) b.box(0.34, 5.4, 0.34, '#9a5a2c', s * 3.3, 2.7, 0, { c: 0.05 }); b.box(8.4, 3.4, 0.26, '#fff6dc', 0, 4.3, 0.2, { c: 0.08 }); b.box(8.7, 0.3, 0.34, '#ff3b30', 0, 6, 0.2, { c: 0.05 }); b.box(8.7, 0.3, 0.34, '#ff3b30', 0, 2.6, 0.2, { c: 0.05 }); b.at();
    const m = alive(b.build(), true); m.receiveShadow = false; g.add(m); const tex = canvasTex(768, 288, (x, w, h) => { x.fillStyle = '#fff6dc'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; const put = (s, y, size, c) => { x.font = `${size}px Bungee, "Arial Black", Impact, sans-serif`; const q = x.measureText(s).width; if (q > w - 50) x.font = `${size * (w - 50) / q}px Bungee, "Arial Black", Impact, sans-serif`; x.fillStyle = c; x.fillText(s, w / 2, y); }; put(tr('Se vende'), 98, 118, '#ff3b30'); put(tr(LANDS[i].th.name), 218, 82, '#2a1a1f'); }, { aniso: 8 });
    const s = new T.Mesh(new T.PlaneGeometry(8.1, 3.04), new T.MeshLambertMaterial({ map: tex })); s.position.set(sx, 4.3, sz + 0.36); g.add(s);
    const ground = slab(paintGround(th, 40 + i, spots, { px: 1024, cross: AVE, bare: true, out: 'solar' })); ground.renderOrder = -120; lay(ground, e, DIRS.map(([x, y]) => !this.used(LANDS[i].at[0] + x, LANDS[i].at[1] + y))); g.add(ground); this.group.add(g);
    this.lot = { i, j, g, ground, x: px + dx * PAD, z: pz + dz * PAD, dx, dz };
  }
  gate(i, j) { const [a, b] = LANDS[i].at, [x, y] = LANDS[j].at, z = this.zones[i]; return [z.X + (x - a) * 24, z.Z + (y - b) * 24]; }
  unlock() { this.locked = false; this.fit(); }
  // Pagado: la zona sube del suelo
  build() { const i = this.next; this.d.built = true; const z = this.raise(i); this.m = this.n + 1; z.up = 0; z.g.visible = true; if (this.lot) { this.group.remove(this.lot.g); wipeOut(this.lot.g); this.lot = null; } this.homes(i); for (const o of this.zones) if (o && o.i !== i) this.jobs.push(() => this.homes(o.i)); this.fit(); return z; }

  /* ---- Torres plantadas ---- */
  tower(i, drop = false) {
    const z = this.zones[i], d = this.d.z[i]; if (!z || !d) return; const list = unpack(d.t), sig = d.t; if (z.sig === sig) return z.tw; z.sig = sig;
    if (z.tw) { z.g.remove(z.tw); wipeOut(z.tw); } const g = z.tw = new T.Group(), b = new B(), n = Math.min(list.length, 40), parts = list.slice(0, n).map(([k, l], q) => ({ geo: floorGeo(k, l), y: q * FLOOR_H, ry: PI / 4 })); if (n) parts.push({ geo: roofGeo(list[n - 1][0]), y: n * FLOOR_H, ry: PI / 4 });
    b.cyl(1.75, 1.95, 0.42, '#cfc6d8', 0, 0.21, 0, { seg: 20 }); b.cyl(1.5, 1.5, 0.1, '#ffd21f', 0, 0.46, 0, { seg: 20, glow: 0.3, line: false }); g.add(mesh(b.build())); const body = g.userData.body = new T.Group(); if (parts.length) body.add(mesh(weld(parts))); body.scale.setScalar(TALL); body.position.y = 0.5; g.add(body); g.position.set(PLANT[0], 0, PLANT[1]); g.userData.top = 0.5 + n * FLOOR_H * TALL; z.g.add(g);
    if (!z.solids.some(s => s.plant)) { z.solids.push({ x: PLANT[0], z: PLANT[1], r: 1.95, plant: true }); this.zone(this.arena); } if (drop) { this.pop = { b: body, h: 30, v: 0, wait: 0.75 }; body.position.y = 60; } return g;
  }
  // Billetes al pie de cada torre, tantos como dinero haya dentro
  piles() {
    const k = this.d.z.map((z, i) => this.zones[i] ? Math.ceil(bank(z) / Math.max(1, cap(z)) * 36) : 0), sig = k.join(); if (sig === this.shown) return; this.shown = sig; const O = new T.Object3D(); let n = 0;
    k.forEach((q, i) => { const [X, Z] = this.at(i); for (let j = 0; j < q; j++) { const s = j % 4, y = j >> 2; O.position.set(X + PILE[0] + (s % 2 - 0.5) * 0.92 + Math.sin(j * 7) * 0.06, 0.12 + y * 0.17, Z + PILE[1] + ((s >> 1) - 0.5) * 0.7 + Math.cos(j * 5) * 0.05); O.rotation.set(0, Math.sin(j * 3.1) * 0.25, 0); O.scale.setScalar(1.25); O.updateMatrix(); this.bills.setMatrixAt(n++, O.matrix); } }); this.bills.count = n; this.bills.visible = n > 0; this.bills.instanceMatrix.needsUpdate = true;
  }

  /* ---- Paseo y batalla ---- */
  // Batalla en la zona i: esa plaza pasa a ser el centro del mundo y se cierra la valla. Con -1, ciudad abierta
  fight(i) { this.arena = i; const [X, Z] = i < 0 ? [0, 0] : this.at(i); this.group.position.set(-X, 0, -Z); this.fit(); }
  // El camino al solar acaba en su círculo: corriendo recto te quedas dentro
  zone(i) {
    const Q = i < 0 ? this.zones.filter(z => z && z.i < this.m) : [this.zones[i]], o = i < 0; if (!Q[0]) return;
    this.solids = Q.flatMap(z => z.solids.map(s => ({ x: s.x + (o ? z.X : 0), z: s.z + (o ? z.Z : 0), r: s.r }))); this.rocks = o ? [] : Q[0].rocks; this.ways = [];
    if (o) for (const z of Q) { const [a, b] = LANDS[z.i].at; for (const [x, y] of DIRS) if (this.way(z.i, a + x, b + y)) { const j = this.find(a + x, b + y); if (j < this.m) { if (j > z.i) this.ways.push([z.X, z.Z, ...this.at(j), 3.3]); } else if (this.lot && !this.locked) this.ways.push([z.X, z.Z, this.lot.x - this.lot.dx * 2.2, this.lot.z - this.lot.dz * 2.2, 3.3]); } }
  }
  // No deja salir de las plazas y los pasos entre ellas. Devuelve la normal si ha chocado
  hold(o) {
    let best = 1e9, nx = 0, nz = 0, bx = 0, bz = 0; const go = (cx, cz, r) => { const dx = o.x - cx, dz = o.z - cz, d = hyp(dx, dz), out = d - r; if (out < best) { best = out; nx = dx / (d || 1); nz = dz / (d || 1); bx = cx + nx * r; bz = cz + nz * r; } };
    for (const z of this.zones) if (z && z.i < this.m) go(z.X, z.Z, R + 0.4); for (const [ax, az, x, z, r] of this.ways) { const ux = x - ax, uz = z - az, q = ux * ux + uz * uz, t = q ? Math.max(0, Math.min(1, ((o.x - ax) * ux + (o.z - az) * uz) / q)) : 0; go(ax + ux * t, az + uz * t, r); }
    if (best <= 0) return null; o.x = bx; o.z = bz; return [nx, nz];
  }
  // Lo que queda lejos o detrás de la cámara no se dibuja, y su suelo se suelta de la memoria gráfica hasta que vuelva a hacer falta
  cull(x, z, p) { const sees = (q, a, b) => hyp(q.X - a, q.Z - b) < 108 && q.Z < b + 62; for (const q of this.zones) if (q && q.i < this.m) { const v = sees(q, x, z) || (!!p && sees(q, p.x, p.z)); if (q.g.visible && !v) q.ground.material.map.dispose(); q.g.visible = v; } }
  here(x, z) { let b = 0, d = 1e9; for (const q of this.zones) if (q && q.i < this.m) { const l = hyp(x - q.X, z - q.Z); if (l < d) { d = l; b = q.i; } } return b; }

  // Luz, cielo y niebla de la zona donde estás. Al cruzar de una a otra cambian poco a poco
  tone(th, k) {
    this.theme = th; const c = this.mix ||= { sky: new T.Color(), haze: new T.Color(), out: new T.Color(), rim: new T.Color(), C: new T.Color() }, to = (n, v) => c[n].lerp(c.C.set(v), k); to('sky', th.sky); to('haze', th.haze); to('out', th.out); to('rim', th.rim);
    const { x } = this.sky.userData; paintSky(x, '#' + c.sky.getHexString(), '#' + c.haze.getHexString()); this.sky.needsUpdate = true; this.scene.fog.color.copy(c.haze); this.far.material.color.copy(c.out); shared.uRim.value.copy(c.rim); const g = th.glow ?? (th.night ? 1.3 : 0.5); shared.uRimK.value += (th.rimK - shared.uRimK.value) * k; shared.uGlow.value += (g - shared.uGlow.value) * k; this.sway = th.sway; this.light?.(th, k, '#' + c.sky.getHexString());
  }
  update(rdt, g) {
    super.update(rdt, g); const [ox, oz] = this.arena < 0 ? [0, 0] : this.at(this.arena), X = g.x + ox, Z = g.z + oz, dt = rdt * (g.ts ?? 1);
    if (this.jobs.length && (this.tick = (this.tick || 0) + 1) >= (g.input.m > 0.1 ? 26 : 5)) { this.tick = 0; this.jobs.shift()(); this.fit(); }
    const th = LANDS[this.arena < 0 ? this.here(X, Z) : this.arena].th; if (th !== this.goal) { this.goal = th; this.toneT = 0; } if (this.toneT < 2.4) { this.toneT += rdt; this.tone(th, 1 - Math.exp(-2.6 * rdt)); }
    for (const z of this.zones) { if (!z || z.i >= this.m) continue; if (z.up < 1) { z.up = Math.min(1, z.up + rdt / 1.1); z.g.scale.y = Math.max(0.01, eases(z.up)); } if (hyp(z.X - X, z.Z - Z) < 95) { z.city.update(dt, this.dance, this.arena < 0 ? [X - z.X, Z - z.Z] : null); for (const f of z.live) f(dt, shared.uTime.value); if (z.homes) for (const f of z.homes.userData.live) f(dt, shared.uTime.value); } }
    if ((this.cullT = (this.cullT || 0) - rdt) <= 0) { this.cullT = 0.25; this.cull(X, Z, this.arena < 0 ? g.stroll.peek : null); }
    if (this.arena < 0 && (this.pileT = (this.pileT || 0) - rdt) <= 0) { this.pileT = 0.4; this.piles(); }
    const p = this.pop; if (p && (p.wait -= rdt) <= 0) { p.v += 60 * rdt; p.h -= p.v * rdt; if (p.h <= 0) { this.pop = null; p.b.position.y = 0.5; p.done?.(); this.squash = { b: p.b, t: 0 }; } else p.b.position.y = 0.5 + p.h; }
    const q = this.squash; if (q) { q.t += rdt; const a = Math.max(0, 1 - q.t / 0.7), w = Math.sin(q.t * 22) * a * 0.16; q.b.scale.set(TALL * (1 + w * 0.5), TALL * (1 - w), TALL * (1 + w * 0.5)); if (!a) { q.b.scale.setScalar(TALL); this.squash = null; } }
  }
}
