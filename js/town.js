// Tu ciudad: los sitios que vas ganando, repartidos por una ciudad que se anda. Las calles y las casas están en blocks.js y el plano, en streets.js.
import * as T from '../lib/three.module.min.js';
import { B, mesh, alive, canvasTex, shared, rng, clamp } from './gfx.js';
import { World, R, dress, clutter, paintSky, wipeOut } from './world.js';
import { PLACES } from './places.js';
import { City, Cross } from './city.js';
import { paintGround, SIZE } from './ground.js';
import { floorGeo, roofGeo, ITEM_GEO } from './models.js';
import { FLOOR_H } from './tower.js';
import { LANDS, unpack, bank, cap } from './lands.js';
import { ways, roads, cross, stops, far, gates, spoke, spot, nearest, site, mood, RIM, ARCH, ARM, CITY } from './streets.js';
import { SIDE, streets, paving, water, mantle, block, furnish, forget } from './blocks.js';
import { foot, slide } from './solid.js';
import { t as tr } from './text.js';

const PI = Math.PI, hyp = Math.hypot, CIUDAD = PLACES[0].kit, FONT = 'px Bungee, "Arial Black", Impact, sans-serif';
export const PLANT = [-6.4, -8.6], PILE = [-2.5, -9.4], RISE = [-6.6, -3.6];   // torre plantada, sus billetes y el círculo para subirla, dentro de cada plaza
const TALL = 1.25;   // tamaño de la torre plantada
const KEEP = [[...PLANT, 2.4], [...PILE, 1.6], [...RISE, 1.8], [0, 0, 2]];
const AHEAD = [30, 100, 90], LATER = 1000;   // desde el mapa se adelanta también lo que queda justo fuera de la vista (a los lados, al norte y al sur), detrás de todo lo urgente: así el barrio vecino ya está montado cuando se toca
const wide = () => innerWidth < innerHeight ? 34 : 62;   // metros de ciudad que hacen falta a cada lado
const IN = R + 0.9, OUT = 24.8, GATE = 3.3, DOOR = 24.1, SHUT = 24.75, LOT = 26.2;   // valla de una plaza: hasta dónde se llega por dentro y por fuera, y medio hueco de sus entradas · puerta de las que aún no son tuyas, hasta dónde deja llegar y el círculo para pagarla, sobre el paso de cebra
const seaOf = th => th.sea || '#45b4dc';

// Junta los pisos de una torre en una sola pieza: veinte pisos, un solo dibujo
function weld(parts) {
  const join = list => { const g = new T.BufferGeometry(); for (const k of ['position', 'normal', 'color', 'aFx']) { const n = list.reduce((a, p) => a + p.geo.attributes[k].array.length, 0), out = new Float32Array(n); let o = 0; for (const p of list) { const a = p.geo.attributes[k].array; if (k === 'position' || k === 'normal') { const c = Math.cos(p.ry), s = Math.sin(p.ry), y = k === 'position' ? p.y : 0; for (let i = 0; i < a.length; i += 3) { out[o + i] = a[i] * c + a[i + 2] * s; out[o + i + 1] = a[i + 1] + y; out[o + i + 2] = a[i + 2] * c - a[i] * s; } } else out.set(a, o); o += a.length; } g.setAttribute(k, new T.BufferAttribute(out, 3)); } return g; };
  const g = join(parts), h = parts.filter(p => p.geo.userData.hull).map(p => ({ ...p, geo: p.geo.userData.hull })); if (h.length) g.userData.hull = join(h); return g;
}

/* ---- Mezcla de dos ambientes: k va de 0 (a) a 1 (b) ---- */
const A1 = new T.Color(), A2 = new T.Color(), mixC = (a, b, k) => '#' + A1.set(a).lerp(A2.set(b), k).getHexString(), mixN = (a, b, k) => a + (b - a) * k, glowOf = th => th.glow ?? (th.night ? 1.3 : 0.5);
const blend = (a, b, k) => k <= 0 ? a : { sky: mixC(a.sky, b.sky, k), haze: mixC(a.haze, b.haze, k), rim: mixC(a.rim, b.rim, k), rimK: mixN(a.rimK, b.rimK, k), glow: mixN(glowOf(a), glowOf(b), k), sway: mixN(a.sway, b.sway, k), hemi: [mixC(a.hemi[0], b.hemi[0], k), mixC(a.hemi[1], b.hemi[1], k), mixN(a.hemi[2], b.hemi[2], k)], sun: [mixC(a.sun[0], b.sun[0], k), mixN(a.sun[1], b.sun[1], k), a.sun[2].map((v, i) => mixN(v, b.sun[2][i], k))] };

export class Town extends World {
  constructor(scene) { super(scene); this.zones = []; this.light = null; this.pace = 1.35; this.high = null; this.rush = 0; this.first = -1; this.moving = false; }   // vista desde el mapa: high, metros que se ven (w a los lados, n al norte, s al sur); rush, milésimas por fotograma para montar; first, el sitio que corre más prisa; moving, la cámara va de camino
  at(i) { return LANDS[i].at; }
  get next() { return this.d.built ? -1 : this.n < LANDS.length ? this.n : -1; }   // sitio en venta
  get front() { return this.d.built ? this.n : -1; }                                // sitio pagado, con el jefe dentro
  from(j) { return Math.max(...ways.filter(w => w.b === j).map(w => w.a)); }          // a un sitio nuevo se llega desde el último que ganaste
  // ¿Se puede entrar en la plaza i? Por las calles se anda desde el primer día; las plazas se abren al ganarlas. En plena batalla, ninguna, y la primera vez hay que esperar a que caiga tu torre
  opened(i) { return this.arena < 0 && i < this.m && !this.locked; }

  /* ---- Montaje ---- */
  // d: la ciudad guardada · near: sitio donde empieza el jugador. Lo que se ve se monta ya; lo demás, poco a poco
  open(d, near, drop) {
    this.close(); furnish(); const root = this.group = new T.Group(); this.scene.add(root); this.d = d; this.zones = []; this.jobs = []; this.blocks = new Map(); this.work = null; this.lot = null; this.arena = -1; this.live = []; this.pop = this.fly = null; this.mixT = -1;
    this.sky = canvasTex(4, 256, () => {}); this.scene.background?.dispose?.(); this.scene.background = this.sky; this.scene.fog = new T.Fog('#ffffff', 46, 118);
    root.add(paving(), streets(), this.sea = water()); this.traffic = new Cross(root);
    this.bills = new T.InstancedMesh(ITEM_GEO.bill(), new T.MeshLambertMaterial({ vertexColors: true }), LANDS.length * 40); this.bills.frustumCulled = false; this.bills.count = 0; root.add(this.bills); this.shown = '';
    this.sync(near, drop);
  }
  close() { this.drop(); forget(); this.zones = []; this.jobs = []; this.blocks = new Map(); this.work = null; }
  // drop: la torre de ese sitio se acaba de ganar y cae del cielo; la primera vez, la valla espera cerrada a que caiga
  sync(near = 0, drop = '') {
    this.locked = drop === 'first'; this.n = this.d.z.length; this.m = this.n + (this.d.built ? 1 : 0); const [x, z] = this.at(near); this.raise(near); this.plot(); this.fit(); this.tower(near, !!drop); for (const q of this.zones) if (q && q.i !== near) this.tower(q.i); this.fill(x, z, true);
  }
  // Un sitio con lo suyo. Se hace una vez, esté comprado o no: desde fuera ya se ve lo que hay detrás de la puerta. Por pasos, como las manzanas
  * assemble(i) {
    const l = LANDS[i], th = l.th, K = { ...CIUDAD, ...th.kit }, id = th.id ?? PLACES.indexOf(th), r = rng(1500 + i * 97), r2 = rng(5500 + i * 31), g = new T.Group(), [X, Z] = l.at, spots = [], live = [], mine = gates(i), z = { i, X, Z, g, live, doors: [], gates: [], hard: [] }; g.position.set(X, 0, Z);
    const put = o => { if (!o.p.length) return null; const m = alive(o.build(), false); m.receiveShadow = false; g.add(m); return m; }, near = new B(), b = new B({ lines: false });
    yield* dress({ b, near, g, th, r, r2, spots, chim: [], live, signs: null }, K, { ways: mine.map(spoke), gates: mine, hard: (from, x, y, a, top) => z.hard.push(...foot(near, from, x, y, a, top)) }); near.at(); put(near); yield; K.aire?.(b, r); b.at(); yield; put(b); yield;
    for (const k of mine) { const o = new B(); for (const q of [-1, 0, 1]) { const a = spoke(k + q); o.at(Math.cos(a) * 24.1, 0, Math.sin(a) * 24.1, -a); K.valla(o, k + q + 56, r2); } o.at(); z.gates.push({ k, m: put(o) }); yield; }
    Object.assign(z, clutter(g, K, th, rng(9000 + i * 97), 8, spots, KEEP)); spots.push([...PLANT, 3.4, 0.4]); yield; z.city = new City(g, th.night, [], K.flota, th.puff, 3); yield;
    for (const w of ways) { if (w.b === i) { z.doors.push(this.arch(w, l, g, X, Z, z.hard)); yield; } } if (i) { g.add(yield* mantle(i)); yield; }
    const m = z.ground = new T.Mesh(new T.PlaneGeometry(SIZE, SIZE, 9, 9).rotateX(-PI / 2), new T.MeshLambertMaterial({ map: paintGround({ ...th, tint: null }, id, spots, { px: 1280, gates: mine.map(spoke) }), transparent: true, depthWrite: false })); m.receiveShadow = true; m.renderOrder = i - 100; g.add(m); for (const f of live) f(0, shared.uTime.value); yield;
    this.zones[i] = z; this.group.add(g); this.fit(); this.tower(i); this.shown = '';
  }
  raise(i) { if (this.work?.i === i) this.lay(1e9); if (!this.zones[i]) for (const _ of this.assemble(i)); return this.zones[i]; }
  // Entrada de un sitio: un arco con su nombre al final de la calle y, en la valla de la plaza, dos hojas que saltan por los aires al pagar
  arch(w, l, g, X, Z, hard) {
    const p = spot(w, w.len - ARCH), ry = Math.atan2(-p.tx, -p.tz), b = new B(), o = new T.Group(), kit = l.th.kit, [c1, c2] = l.arco || ['#7d5236', '#ffe9a8'], text = (W, H, draw) => canvasTex(W, H, x => { x.textAlign = 'center'; x.textBaseline = 'middle'; draw(x, (s, y, size, c) => { x.font = size + FONT; const q = x.measureText(s).width; if (q > W - 60) x.font = size * (W - 60) / q + FONT; x.fillStyle = c; x.fillText(s, W / 2, y); }); }, { aniso: 8 });
    o.position.set(p.x - X, 0, p.z - Z); o.rotation.y = ry; o.scale.setScalar(ARM / 7); for (const s of [-1, 1]) hard.push({ x: p.x - X + Math.cos(ry) * s * ARM, z: p.z - Z - Math.sin(ry) * s * ARM, r: 0.9 }); if (kit.puerta) kit.puerta(b); else { for (const s of [-1, 1]) { b.box(1.9, 0.7, 1.9, c2, s * 7, 0.35, 0, { c: 0.1 }); b.box(1.4, 5.8, 1.4, c1, s * 7, 3.2, 0, { c: 0.1 }); for (let k = 0; k < 4; k++) b.box(1.46, 0.34, 1.46, c2, s * 7, 1.4 + k * 1.25, 0, { c: 0.03, line: false }); b.sph(0.72, c2, s * 7, 6.7, 0, { seg: 12, glow: 0.5 }); } b.box(13.2, 0.9, 0.8, c1, 0, 6, 0, { c: 0.1 }); for (let k = 0; k < 11; k++) b.sph(0.18, '#fff6c9', -6 + k * 1.2, 5.5, 0.42, { seg: 7, glow: 1, line: false, limb: [0, 1 + (k % 2) * 0.5] }); }
    b.at(0, 7.3, 0.25, 0, 1, -0.42); b.box(8.6, 2.2, 0.3, c1, 0, 0, 0, { c: 0.08 }); b.at(); const m = alive(b.build(), true); m.receiveShadow = false; o.add(m);
    const name = new T.Mesh(new T.PlaneGeometry(8.2, 1.85), new T.MeshLambertMaterial({ map: text(768, 172, (x, put) => { x.fillStyle = c2; x.fillRect(0, 0, 768, 172); put(tr(l.th.name).toUpperCase(), 92, 112, '#2a1a1f'); }) })); name.rotation.x = -0.42; name.position.set(0, 7.36, 0.42); o.add(name); g.add(o);
    const a = spoke(w.kb), u = Math.cos(a), v = Math.sin(a), D = new T.Group(), q = new B(); D.position.set(u * DOOR, 0, v * DOOR); D.rotation.y = Math.atan2(u, v); for (const s of [-1, 1]) { q.box(0.8, 3.9, 0.9, c1, s * 4.3, 1.95, 0.3, { c: 0.08 }); q.box(1, 0.3, 1.1, c2, s * 4.3, 3.95, 0.3, { c: 0.06 }); hard.push({ x: u * (DOOR + 0.3) + v * s * 4.3, z: v * (DOOR + 0.3) - u * s * 4.3, c: Math.cos(D.rotation.y), s: Math.sin(D.rotation.y), w: 0.4, d: 0.45, r: 0.61 }); } const post = mesh(q.build()); post.receiveShadow = false; D.add(post);
    const wood = ['#b5763f', '#a56835', '#c08548'], leaves = [-1, 1].map(s => { const q = new B(); for (let k = 0; k < 5; k++) q.box(0.8, 3.2 + (k % 3) * 0.22, 0.24, wood[k % 3], -s * (0.39 + k * 0.78), 1.7, 0, { c: 0.05 }); for (const y of [0.8, 2.6]) q.box(3.9, 0.34, 0.2, '#6b4226', -s * 1.95, y, 0.2, { c: 0.04 }); const h = mesh(q.build()), e = new T.Group(); h.position.x = s * 3.9; e.add(h); e.userData.s = s; D.add(e); return e; });
    const [sale, lock] = [['Se vende', '#ff3b30'], ['Bloqueado', '#4a4152']].map(([s, c]) => { const m = new T.Mesh(new T.PlaneGeometry(5.4, 1.7), new T.MeshLambertMaterial({ map: text(640, 200, (x, put) => { x.fillStyle = c; x.fillRect(0, 0, 640, 200); x.strokeStyle = '#fff6dc'; x.lineWidth = 12; x.strokeRect(12, 12, 616, 176); put(tr(s).toUpperCase(), 106, 104, '#fff6dc'); }) })); m.position.set(0, 1.9, 0.36); D.add(m); return m; }); g.add(D); return { w, leaves, sale, lock };
  }
  // Vallas y puertas, según lo que tengas
  fit() {
    for (const z of this.zones) { if (!z) continue; const mine = z.i < this.m, open = this.opened(z.i); for (const o of z.gates) o.m.visible = this.arena === z.i || (!open && (mine || !z.doors.some(d => d.w.kb === o.k))); for (const o of z.doors) { if (this.fly?.z === z) continue; for (const e of o.leaves) e.visible = !mine; o.sale.visible = !mine && z.i === this.next; o.lock.visible = !mine && z.i !== this.next; } }
    this.zone(this.arena);
  }

  /* ---- El sitio en venta ---- */
  plot() { const i = this.next; this.lot = null; if (i < 0) return; const j = this.from(i), w = ways.find(w => w.a === j && w.b === i), a = spoke(w.kb), u = Math.cos(a), v = Math.sin(a), [X, Z] = this.at(i); this.lot = { i, j, w, x: X + u * LOT, z: Z + v * LOT, dx: -u, dz: -v }; }   // delante de la puerta de la plaza
  unlock() { this.locked = false; this.fit(); }
  // Pagado: la puerta salta por los aires
  build() { const i = this.next, z = this.raise(i), o = z.doors.find(o => o.w === this.lot.w); this.d.built = true; this.m = this.n + 1; this.lot = null; this.fly = { z, o, t: 0 }; this.fit(); for (const q of z.doors) if (q !== o) for (const e of [...q.leaves, q.sale, q.lock]) e.visible = false; return z; }

  /* ---- Torres plantadas ---- */
  tower(i, drop = false) {
    const z = this.zones[i], d = this.d.z[i]; if (!z || !d) return; const list = unpack(d.t), sig = d.t, fall = body => { this.pop = { b: body, h: 30, v: 0, wait: 0.75 }; body.position.y = 60; }; if (z.sig === sig) { if (drop) fall(z.tw.userData.body); return z.tw; } z.sig = sig;
    if (z.tw) { z.g.remove(z.tw); wipeOut(z.tw); } const g = z.tw = new T.Group(), b = new B(), n = Math.min(list.length, 40), parts = list.slice(0, n).map(([k, l], q) => ({ geo: floorGeo(k, l), y: q * FLOOR_H, ry: PI / 4 })); if (n) parts.push({ geo: roofGeo(list[n - 1][0]), y: n * FLOOR_H, ry: PI / 4 });
    b.cyl(1.75, 1.95, 0.42, '#cfc6d8', 0, 0.21, 0, { seg: 20 }); b.cyl(1.5, 1.5, 0.1, '#ffd21f', 0, 0.46, 0, { seg: 20, glow: 0.3, line: false }); g.add(mesh(b.build())); const body = g.userData.body = new T.Group(); if (parts.length) body.add(mesh(weld(parts))); body.scale.setScalar(TALL); body.position.y = 0.5; g.add(body); g.position.set(PLANT[0], 0, PLANT[1]); g.userData.top = 0.5 + n * FLOOR_H * TALL; z.g.add(g);
    if (!z.solids.some(s => s.plant)) { z.solids.push({ x: PLANT[0], z: PLANT[1], r: 1.95, plant: true }); this.zone(this.arena); } if (drop) fall(body); return g;
  }
  top(i) { const d = this.d.z[i], q = this.tops ||= []; if (q[i]?.s !== d.t) q[i] = { s: d.t, h: 0.5 + Math.min(40, unpack(d.t).length) * FLOOR_H * TALL }; return q[i].h; }   // altura de la torre plantada, esté montada o no
  // Billetes al pie de cada torre, tantos como dinero haya dentro
  piles() {
    const k = this.d.z.map((z, i) => this.zones[i] ? Math.ceil(bank(z) / Math.max(1, cap(z)) * 36) : 0), sig = k.join(); if (sig === this.shown) return; this.shown = sig; const O = new T.Object3D(); let n = 0;
    k.forEach((q, i) => { const [X, Z] = this.at(i); for (let j = 0; j < q; j++) { const s = j % 4, y = j >> 2; O.position.set(X + PILE[0] + (s % 2 - 0.5) * 0.92 + Math.sin(j * 7) * 0.06, 0.12 + y * 0.17, Z + PILE[1] + ((s >> 1) - 0.5) * 0.7 + Math.cos(j * 5) * 0.05); O.rotation.set(0, Math.sin(j * 3.1) * 0.25, 0); O.scale.setScalar(1.25); O.updateMatrix(); this.bills.setMatrixAt(n++, O.matrix); } }); this.bills.count = n; this.bills.visible = n > 0; this.bills.instanceMatrix.needsUpdate = true;
  }

  /* ---- Paseo y batalla ---- */
  // Batalla en el sitio i: su plaza pasa a ser el centro del mundo y se cierra la valla. Con -1, ciudad abierta
  fight(i) { this.arena = i; const [X, Z] = i < 0 ? [0, 0] : this.at(i); if (i >= 0) this.raise(i); this.group.position.set(-X, 0, -Z); this.fit(); if (i >= 0) this.fill(X, Z, true); }
  zone(i) { const z = this.zones[i]; this.solids = z ? z.solids : []; this.rocks = z ? z.rocks : []; }   // en batalla, lo de esa plaza; andando, todo lo que haya cerca (collide)
  // Andando por la ciudad para todo lo que pisa el suelo: casas, árboles, farolas, bancos y coches, los aparcados y los que circulan
  collide(o, rad) {
    if (this.arena >= 0) return super.collide(o, rad); if (this.high) return null; const L = [], [p, q] = [o.x, o.z].map(v => Math.floor(v / SIDE)), add = (S, X = 0, Z = 0) => { for (const s of S) if (Math.abs(s.x + X - o.x) < 9 && Math.abs(s.z + Z - o.z) < 9) L.push(X || Z ? { ...s, x: s.x + X, z: s.z + Z } : s); };
    for (let i = p - 1; i <= p + 1; i++) for (let j = q - 1; j <= q + 1; j++) add(this.blocks.get(i + ',' + j)?.solids || []); for (const z of this.zones) if (z && hyp(z.X - o.x, z.Z - o.z) < 46) { add(z.solids, z.X, z.Z); add(z.hard, z.X, z.Z); add(z.city.boxes, z.X, z.Z); } add(this.traffic.boxes);
    const w = this.was; return slide(o, rad, L, w && hyp(w[0] - o.x, w[1] - o.z) < 2 ? w : null);
  }
  // Por dónde se anda: por toda la ciudad, hasta la barandilla del mar. A una plaza se entra por sus huecos, y solo si es tuya. Si te sales, te devuelve al borde y da la normal del choque
  hold(o) {
    const s = site(o.x, o.z), [X, Z] = this.at(s.i), M = 0.95, x0 = o.x, z0 = o.z; this.pace = s.r > 32 ? 1.6 : 1.35; let n = null;   // por la calle se corre un poco más
    if (s.r < 32) {
      let best = 1e9, bx = 0, bz = 0; const x = o.x - X, z = o.z - Z, r = s.r || 1, take = (out, a, b, u, v) => { if (out < best) { best = out; bx = a; bz = b; n = [u, v]; } }, ks = gates(s.i), side = k => { const a = spoke(k), u = Math.cos(a), v = Math.sin(a); return { u, v, l: x * u + z * v, t: z * u - x * v }; };
      if (s.i < this.m) take(r - IN, x / r * IN, z / r * IN, x / r, z / r); take(OUT - r, x / r * OUT, z / r * OUT, -x / r, -z / r); if (this.opened(s.i)) for (const k of ks) { const { u, v, l, t } = side(k); if (l > IN - 4 && l < OUT + 4) { const e = Math.sign(t) * GATE; take(Math.abs(t) - GATE, u * l - v * e, v * l + u * e, -v * Math.sign(t), u * Math.sign(t)); } }
      if (best > 0) { o.x = X + bx; o.z = Z + bz; } else n = null;
      if (s.i >= this.m) for (const w of ways) if (w.b === s.i) { const { u, v, l, t } = side(w.kb); if (l > 20 && l < SHUT && Math.abs(t) < 4) { o.x += u * (SHUT - l); o.z += v * (SHUT - l); n = [-u, -v]; } }   // la puerta es recta: delante de ella no se resbala hacia los lados
    }
    if (this.locked && s.i === 0 && s.r > IN) { o.x = X + (x0 - X) / s.r * IN; o.z = Z + (z0 - Z) / s.r * IN; n = [(x0 - X) / s.r, (z0 - Z) / s.r]; }
    if (o.x < CITY.x0 + M) { o.x = CITY.x0 + M; n = [-1, 0]; } if (o.x > CITY.x1 - M) { o.x = CITY.x1 - M; n = [1, 0]; } if (o.z < CITY.z0 + M) { o.z = CITY.z0 + M; n = [0, -1]; } if (o.z > CITY.z1 - M) { o.z = CITY.z1 - M; n = [0, 1]; }
    this.was = [o.x, o.z]; return n;
  }
  // Hacia dónde ir para llegar a (tx, tz) por las calles: un punto del camino, unos metros por delante
  toward(px, pz, tx, tz) {
    const at = (x, z) => { const o = site(x, z); if (o.r < RIM + 2) return { n: o.i, r: o.r }; const q = nearest(x, z, roads, true); return o.r < 37 && q.d > q.w.wall ? { n: o.i, r: o.r } : { ...q, x, z }; }, P = at(px, pz), Q = at(tx, tz), near = q => { const L = stops.get(q.w), i = L.findIndex(k => k.s > q.s); return i < 0 ? L.slice(-1) : L.slice(Math.max(0, i - 1), i + 1); };
    const left = n => Q.w ? Math.min(...near(Q).map(k => far[n][k.n] + Math.abs(k.s - Q.s))) : far[n][Q.n], best = L => L.reduce((a, b) => b.c < a.c ? b : a, { c: 1e9 });
    // Lo que se puede hacer desde una parada: hacia la siguiente o la anterior de cada calle que pasa por ella, o directo si el destino está en ese tramo
    const exits = n => roads.flatMap(w => { const L = stops.get(w), i = L.findIndex(k => k.n === n); if (i < 0) return []; const me = L[i], out = [L[i - 1], L[i + 1]].filter(Boolean).map(to => ({ w, me, to, c: Math.abs(to.s - me.s) + left(to.n) })); if (Q.w === w && near(Q).includes(me)) out.push({ w, me, to: { s: Q.s, end: true }, c: Math.abs(Q.s - me.s) }); return out; });
    const go = (w, s, to, d) => { for (let i = 0; i < 6; i++) { const l = Math.abs(to.s - s); if (l > d || to.i !== undefined) { if (l < d) { const a = spoke(to.k), [X, Z] = this.at(to.i); return [X + Math.cos(a) * 28, Z + Math.sin(a) * 28]; } const p = spot(w, s + Math.sign(to.s - s) * d); return [p.x, p.z]; } if (to.end) return [tx, tz]; d -= l; const e = best(exits(to.n)); if (!e.w) break; w = e.w; s = e.me.s; to = e.to; } return [tx, tz]; };
    if (P.w) { if (P.d > P.w.wall + 0.5) { const p = spot(P.w, P.s); return [p.x, p.z]; } if (Q.w === P.w && (near(P).some(k => near(Q).includes(k)) || Math.abs(P.s - Q.s) < 12)) return go(P.w, P.s, { s: Q.s, end: true }, 11); const k = best(near(P).map(to => ({ to, c: Math.abs(to.s - P.s) + left(to.n) }))); return go(P.w, P.s, k.to, 11); }   // en un callejón, primero a la calle
    // En un sitio: por dentro, a la salida que toca; por la rotonda, siguiendo la curva
    const [X, Z] = this.at(P.n), me = Math.atan2(pz - Z, px - X), turn = a => Math.atan2(Math.sin(a - me), Math.cos(a - me)), ring = P.r > DOOR, on = (a, d) => [X + Math.cos(a) * d, Z + Math.sin(a) * d], door = a => gates(P.n).map(spoke).reduce((b, c) => Math.abs(Math.atan2(Math.sin(c - a), Math.cos(c - a))) < Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) ? c : b); let to, end;
    if (!Q.w && Q.n === P.n) { const inn = Q.r < DOOR, a = Math.atan2(tz - Z, tx - X); if (inn && !ring) return [tx, tz]; if (inn) { to = door(me); end = on(to, 19); } else { to = ring ? a : door(a); end = ring ? [tx, tz] : on(to, 28); } }
    else { const e = best(exits(P.n)); if (!e.w) return [tx, tz]; to = spoke(e.me.k); end = go(e.w, e.me.s, e.to, 4); }
    if (ring) return Math.abs(turn(to)) > 0.2 ? on(me + Math.sign(turn(to)) * 0.4, 28) : end; const l = (px - X) * Math.cos(to) + (pz - Z) * Math.sin(to), t = Math.abs((pz - Z) * Math.cos(to) - (px - X) * Math.sin(to)); return t > GATE - 0.6 && l < IN + 1 ? on(to, 20) : end;
  }

  /* ---- Lo que hace falta montar alrededor del jugador ---- */
  // now: de golpe lo que se ve al entrar; si no, solo apunta lo que falta. Desde el mapa bastan manzanas ligeras (far); al bajar a la calle se van cambiando por las completas sin que falte ninguna mientras tanto, y al revés
  fill(x, z, now) {
    const h = this.high, far = !!h, W = h?.w || wide(), N = h?.n || 92, S = h?.s || 22, [mx, mn, ms] = h ? AHEAD : [0, 0, 0], need = []; for (let p = Math.floor((x - W - mx) / SIDE); p <= Math.floor((x + W + mx) / SIDE); p++) for (let q = Math.floor((z - N - mn) / SIDE); q <= Math.floor((z + S + ms) / SIDE); q++) {
      const k = p + ',' + q, old = this.blocks.get(k); if (old?.far === far || (this.work?.k === k && this.work.far === far)) continue; const X = (p + 0.5) * SIDE - x, Z = (q + 0.5) * SIDE - z, seen = Math.abs(X) < W + 18 && Z > -N - 18 && Z < S + 18; need.push({ k, p, q, far, old: !!old, later: old || !seen, d: Math.max(0, Math.abs(X) - 14) + Math.abs(Z + 12) * 0.8 + (seen ? 0 : LATER) + (old && far ? LATER * 2 : 0) }); }
    need.sort((a, b) => a.d - b.d); this.need = need; if (now) { while (this.work) this.lay(1e9); for (const o of need.filter(o => !o.old && (o.q + 1) * SIDE > z - 52)) { this.start(o); this.lay(1e9); } this.need = need.filter(o => this.blocks.get(o.k)?.far !== far); } this.lack = this.need.filter(o => !o.later).length;
    for (const [k, o] of this.blocks) { const [p, q] = k.split(',').map(Number), X = Math.abs((p + 0.5) * SIDE - x), Z = (q + 0.5) * SIDE - z; if (X > W + mx + (h ? 24 : 50) || Z > S + ms + (h ? 40 : 52) || Z < -N - mn - (h ? 40 : 58)) { this.group.remove(o.g); wipeOut(o.g); this.blocks.delete(k); } }
  }
  start(o) { this.work = { k: o.k, far: o.far, it: block(o.p, o.q, o.far) }; }
  // Sigue con la manzana o el sitio a medias durante 'ms' milésimas
  lay(ms) { const t = performance.now(), w = this.work; for (;;) { const n = w.it.next(); if (n.done) { if (w.k) { const old = this.blocks.get(w.k); if (old) { this.group.remove(old.g); wipeOut(old.g); } this.blocks.set(w.k, n.value); this.group.add(n.value.g); } this.work = null; return; } if (performance.now() - t > ms) return; } }
  // Los sitios se preparan de lejos, para que no haya tirones al llegar
  prepare(x, z) { let b = 215, i = -1; LANDS.forEach((l, k) => { const d = hyp(l.at[0] - x, l.at[1] - z); if (!this.zones[k] && d < b) { b = d; i = k; } }); if (i >= 0) this.work = { i, it: this.assemble(i) }; }

  // Luz, cielo y niebla: los de la ciudad y, según te acercas a un sitio, los suyos
  tone(x, z) {
    const o = this.arena < 0 ? mood(x, z) : { i: this.arena, t: this.arena ? 1 : 0 }, k = o.i + o.t; if (Math.abs(k - this.mixT) < (this.moving ? 0.12 : 0.004)) return;   // con el mapa en marcha, a saltitos: repintar el cielo y la página en cada imagen costaba más que mover la cámara
    this.mixT = k; const th = blend(PLACES[0], LANDS[o.i].th, o.t);
    paintSky(this.sky.userData.x, th.sky, th.haze); this.sky.needsUpdate = true; this.scene.fog.color.set(th.haze); shared.uRim.value.set(th.rim); shared.uRimK.value = th.rimK; shared.uGlow.value = glowOf(th); this.sway = th.sway; this.sea.material.color.set(mixC(seaOf(PLACES[0]), seaOf(LANDS[o.i].th), o.t)); this.light?.(th, 1);
  }
  update(rdt, g) {
    super.update(rdt, g); const [ox, oz] = this.arena < 0 ? [0, 0] : this.at(this.arena), X = g.x + ox, Z = g.z + oz, dt = rdt * (g.ts ?? 1), calm = this.arena < 0;
    this.tone(X, Z); this.sea.userData.go(X, Z, shared.uTime.value);
    if ((this.fillT = (this.fillT || 0) - rdt) <= 0) { this.fillT = 0.25; this.fill(X, Z); for (const q of this.zones) if (q) { const v = this.high ? Math.abs(q.X - X) < this.high.w + 45 && q.Z > Z - this.high.n - 40 && q.Z < Z + this.high.s + 40 : hyp(q.X - X, q.Z - Z) < 118 && q.Z < Z + 58; if (!v && (q.g.visible || q.warm)) { q.warm = !!this.high && Math.abs(q.Z - Z) < 420; if (!q.warm) q.ground.material.map.dispose(); } q.g.visible = v; } }
    // Un trozo por fotograma; desde el mapa, todos los que quepan, y primero el sitio que se ha elegido
    for (let ms = this.rush || 3, t0 = performance.now(), left = ms; left > 0; left = this.rush ? ms - (performance.now() - t0) : 0) { if (!this.work) { const o = this.need?.[0], near = o && o.d < LATER; if (this.first >= 0 && !this.zones[this.first]) this.work = { i: this.first, it: this.assemble(this.first) }; else { if (!near) this.prepare(X, Z); if (!this.work && o) { this.start(this.need.shift()); if (!o.later) this.lack--; } } } if (!this.work) break; this.lay(left); }
    for (const z of this.zones) if (z?.g.visible) { z.city.update(dt, this.dance, calm ? [X - z.X, Z - z.Z] : null); for (const f of z.live) f(dt, shared.uTime.value); } for (const [, o] of this.blocks) for (const f of o.live) f(dt, shared.uTime.value);
    this.traffic.update(dt, cross.reduce((a, b) => Math.abs(b.z - Z + 20) < Math.abs(a.z - Z + 20) ? b : a), X, calm ? Z : 1e9);   // la travesía que se ve: hacia el norte se ve más lejos
    if (calm && (this.pileT = (this.pileT || 0) - rdt) <= 0) { this.pileT = 0.4; this.piles(); }
    const f = this.fly; if (f) { f.t += rdt; const t = f.t; for (const e of f.o.leaves) { const s = e.userData.s; e.position.set(s * t * 9, Math.max(-6, t * 13 - 15 * t * t), -t * 12); e.rotation.set(-t * 5, s * t * 3, -s * t * 4); } f.o.sale.position.set(0, 2.1 + t * 16 - 15 * t * t, 0.4 + t * 6); f.o.sale.rotation.x = t * 7; if (t > 1.3) { this.fly = null; for (const e of f.o.leaves) { e.position.set(0, 0, 0); e.rotation.set(0, 0, 0); } this.fit(); } }
    const p = this.pop; if (p && (p.wait -= rdt) <= 0) { p.v += 60 * rdt; p.h -= p.v * rdt; if (p.h <= 0) { this.pop = null; p.b.position.y = 0.5; p.done?.(); this.squash = { b: p.b, t: 0 }; } else p.b.position.y = 0.5 + p.h; }
    const q = this.squash; if (q) { q.t += rdt; const a = Math.max(0, 1 - q.t / 0.7), w = Math.sin(q.t * 22) * a * 0.16; q.b.scale.set(TALL * (1 + w * 0.5), TALL * (1 - w), TALL * (1 + w * 0.5)); if (!a) { q.b.scale.setScalar(TALL); this.squash = null; } }
  }
}
