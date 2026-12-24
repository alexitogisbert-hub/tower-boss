// Vida de la ciudad: tráfico en la rotonda y en las avenidas, y humo de las chimeneas.
import * as T from '../lib/three.module.min.js';
import { B, mesh, instanced, canvasTex, rnd, clamp, angDamp } from './gfx.js';

const PI = Math.PI, IN = 26.3, OUT = 28.6, LANE = 2.75, FAR = 54, JOIN = 0.27, LAP = OUT * PI * 2;   // carriles, avenidas y ángulo de incorporación
const O = new T.Object3D(), mod = (a, n) => (a % n + n) % n;

/* ---- Vehículos: miran hacia +z ---- */
const wheels = (b, w, zs) => { for (const s of [-1, 1]) for (const z of zs) { b.cyl(0.38, 0.38, 0.26, '#2a1a1f', s * w, 0.38, z, { rz: PI / 2 }); b.cyl(0.18, 0.18, 0.04, '#e9eef4', s * (w + 0.14), 0.38, z, { rz: PI / 2, seg: 10, line: false }); } };
const lights = (b, w, y, z0, z1) => { for (const s of [-1, 1]) { b.sph(0.19, '#fff6c9', s * w, y, z0, { glow: 0.9, sz: 0.5, seg: 9, line: false }); b.box(0.34, 0.18, 0.08, '#ff3b30', s * w, y, z1, { glow: 0.7, line: false }); } };
const GLASS = '#9fe6f7';
function car(b, c) {
  b.box(1.8, 0.66, 3.4, c, 0, 0.66, 0, { c: 0.26, gloss: 0.5 }); b.box(1.5, 0.72, 1.85, c, 0, 1.22, -0.15, { c: 0.28, gloss: 0.5 }); b.box(1.26, 0.42, 1.9, GLASS, 0, 1.2, -0.15, { c: 0.1, glow: 0.2, line: false }); b.box(1.54, 0.42, 1.3, GLASS, 0, 1.2, -0.15, { c: 0.1, glow: 0.2, line: false }); b.box(1.84, 0.16, 3.5, '#ffffff', 0, 0.44, 0, { c: 0.06, line: false });
  wheels(b, 0.82, [-1.08, 1.08]); lights(b, 0.55, 0.78, 1.66, -1.7);
  if (c === '#ffcf1f') { b.box(0.7, 0.22, 0.26, '#ffffff', 0, 1.68, -0.15, { c: 0.06, glow: 0.5 }); for (let i = 0; i < 6; i++) b.box(1.86, 0.1, 0.24, i % 2 ? '#2a1a1f' : '#ffffff', 0, 0.68, -0.75 + i * 0.26, { c: 0, line: false }); }
  return 3.5;
}
function bus(b) {
  b.box(2.05, 2.05, 6.2, '#ff7a3c', 0, 1.42, 0, { c: 0.3, gloss: 0.5 }); b.box(2.1, 0.3, 6.25, '#ffffff', 0, 0.98, 0, { c: 0.08, line: false }); b.box(1.6, 0.14, 4.6, '#ffffff', 0, 2.48, -0.2, { c: 0.05 });
  for (let i = 0; i < 5; i++) b.box(2.1, 0.62, 0.78, GLASS, 0, 1.82, -2.2 + i * 1.02, { c: 0.02, glow: 0.25, line: false }); b.box(1.66, 0.82, 0.1, GLASS, 0, 1.78, 3.07, { c: 0.02, glow: 0.25, line: false }); b.box(1.3, 0.26, 0.12, '#ffe66b', 0, 2.3, 3.06, { c: 0.02, glow: 0.8, line: false });
  wheels(b, 0.94, [-1.9, 1.9]); lights(b, 0.7, 0.82, 3.08, -3.1); return 6.3;
}
function ice(b) {
  b.box(1.95, 1.75, 2.7, '#ffffff', 0, 1.32, -0.55, { c: 0.2, gloss: 0.5 }); b.box(1.85, 1.0, 1.3, '#ff8fb8', 0, 0.94, 1.35, { c: 0.24, gloss: 0.5 }); b.box(1.6, 0.6, 0.9, GLASS, 0, 1.56, 1.0, { c: 0.14, glow: 0.25 }); b.box(2.0, 0.34, 2.75, '#ff8fb8', 0, 0.7, -0.55, { c: 0.08, line: false });
  for (const s of [-1, 1]) { b.box(0.06, 0.6, 1.3, '#5b2b1a', s * 0.98, 1.5, -0.6, { c: 0.02, line: false }); for (let i = 0; i < 5; i++) b.box(0.55, 0.07, 0.3, i % 2 ? '#ffffff' : '#ff5a8a', s * 1.18, 1.9, -1.2 + i * 0.3, { c: 0, rz: -s * 0.4, line: false }); }
  b.cone(0.42, 0.95, '#f0b060', 0, 2.6, -0.55, { rx: PI, seg: 10 }); b.sph(0.46, '#ff9ec4', 0, 3.16, -0.55, { seg: 11 }); b.sph(0.34, '#fff3d6', 0, 3.6, -0.55, { seg: 10 }); b.sph(0.13, '#ff3b30', 0, 3.98, -0.55, { seg: 8, line: false });
  wheels(b, 0.88, [-1.2, 1.25]); lights(b, 0.6, 0.82, 2.0, -1.92); return 4.1;
}

/* ---- Recorridos: listas de puntos con su distancia acumulada ---- */
const path = P => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, L, len: L[L.length - 1] }; };
const LOOP = path(Array.from({ length: 121 }, (_, i) => { const a = -i / 120 * PI * 2; return [Math.cos(a) * IN, Math.sin(a) * IN]; }));
// Entra por la avenida 'a', gira por el carril exterior y sale 'k' avenidas después
function route(a, k) {
  const A = PI / 4 + a * PI / 2, E = A - k * PI / 2, P = [], t = (OUT * Math.sin(JOIN) - LANE) / Math.cos(JOIN), at = (g, r) => [Math.cos(g) * r, Math.sin(g) * r], add = (p, u, q) => [p[0] + u[0] * q, p[1] + u[1] * q];
  const curve = (p, c, q) => { for (let i = 1; i <= 9; i++) { const s = i / 9, m = 1 - s; P.push([m * m * p[0] + 2 * m * s * c[0] + s * s * q[0], m * m * p[1] + 2 * m * s * c[1] + s * s * q[1]]); } }, tan = g => [Math.sin(g), -Math.cos(g)];
  const uA = at(A, 1), J = at(A - JOIN, OUT), cJ = add(J, tan(A - JOIN), -t), sJ = add(cJ, uA, t); P.push(add(at(A, FAR), [Math.sin(A), -Math.cos(A)], LANE), sJ); const n0 = P.length - 1; curve(sJ, cJ, J); const n1 = P.length - 1;
  const from = A - JOIN, to = E + JOIN, n = Math.ceil((from - to) * OUT); for (let i = 1; i <= n; i++) P.push(at(from + (to - from) * i / n, OUT)); const n2 = P.length - 1;
  const uE = at(E, 1), X = at(to, OUT), cX = add(X, tan(to), t); curve(X, cX, add(cX, uE, t)); const n3 = P.length - 1; P.push(add(at(E, FAR), [-Math.sin(E), Math.cos(E)], LANE));
  const r = path(P); return Object.assign(r, { stop: r.L[n0], join: r.L[n1], leave: r.L[n2], out: r.L[n3], J: from });
}

export class City {
  // night: faros sobre el asfalto · chim: chimeneas [x, y, z]
  constructor(group, night, chim) {
    this.t = 0; this.cars = []; this.routes = [0, 1, 2, 3].map(a => [1, 2, 3].map(k => route(a, k)));
    const mat = mesh(new T.BufferGeometry()).material, geo = {}, make = kind => { if (!geo[kind]) { const b = new B(), len = kind === 'bus' ? bus(b) : kind === 'ice' ? ice(b) : car(b, kind); geo[kind] = { g: b.build(), len }; } const m = mesh(geo[kind].g, false, mat); m.receiveShadow = false; m.rotation.order = 'YXZ'; group.add(m); return { m, len: geo[kind].len, ph: rnd(6), x: 0, z: 0, hx: 0, hz: 1, v: 0, s: 0, i: 0, wait: 0, turn: 0, on: true }; };
    ['#ffcf1f', '#8a5cff', 'bus', '#ff3b30', '#36c26e', '#ffffff'].forEach((k, i) => { const c = make(k); c.loop = true; c.r = LOOP; c.base = 5.2; c.s = LOOP.len * (i + 0.3) / 6; c.v = c.base; this.place(c, 1); this.cars.push(c); });
    ['#00b3a4', '#4f7dff', '#ff7ab0', 'ice', '#ffcf1f', '#ffffff'].forEach((k, i) => { const c = make(k); c.base = k === 'ice' ? 5.4 : 6.6; this.cars.push(c); this.enter(c, i % 4); c.s = c.r.join + (i * 0.37 % 1) * (c.r.leave - c.r.join) * (i < 4 ? 0.8 : 0); if (i > 3) c.s = 2 + i; this.place(c, 1); });
    const n = this.cars.length, flat = (w, h) => new T.PlaneGeometry(w, h).rotateX(-PI / 2), inst = (g, map, extra) => { const m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, ...extra }), n); m.frustumCulled = false; group.add(m); return m; };
    this.blob = inst(flat(1, 1), canvasTex(64, 64, x => { const g = x.createRadialGradient(32, 32, 8, 32, 32, 32); g.addColorStop(0, 'rgba(40,18,40,.62)'); g.addColorStop(0.6, 'rgba(40,18,40,.4)'); g.addColorStop(1, 'rgba(40,18,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }));
    if (night) this.beam = inst(flat(1, 1).translate(0, 0, 0.5), canvasTex(64, 64, x => { const g = x.createLinearGradient(0, 64, 0, 0); g.addColorStop(0, 'rgba(255,240,180,0)'); g.addColorStop(1, 'rgba(255,240,180,.75)'); x.fillStyle = g; x.beginPath(); x.moveTo(22, 0); x.lineTo(42, 0); x.lineTo(64, 64); x.lineTo(0, 64); x.fill(); }), { blending: T.AdditiveBlending });
    // Humo: cinco bolas por chimenea, en las más cercanas a la plaza
    this.chim = chim.sort((a, b) => Math.hypot(a[0], a[2]) - Math.hypot(b[0], b[2])).slice(0, 10); const s = new B({ lines: false }); s.sph(0.5, night ? '#8f7fd0' : '#fff6ee', 0, 0, 0, { seg: 9, gloss: 0, glow: 0.35 }); this.smoke = instanced(s.build(), Math.max(1, this.chim.length * 5), false); this.smoke.count = this.chim.length * 5; group.add(this.smoke); this.update(0.001, 1);
  }
  enter(c, a = Math.random() * 4 | 0) { c.r = this.routes[a][Math.random() * 3 | 0]; c.s = 0; c.i = 0; c.v = c.base; c.on = true; c.m.visible = true; this.place(c, 1); }
  // Coloca el coche en su punto del recorrido
  place(c, snap, dt = 0) {
    const { P, L } = c.r; if (c.s < L[c.i]) c.i = 0; while (c.i < L.length - 2 && c.s > L[c.i + 1]) c.i++; const p = P[c.i], q = P[c.i + 1], l = L[c.i + 1] - L[c.i], k = (c.s - L[c.i]) / l; c.x = p[0] + (q[0] - p[0]) * k; c.z = p[1] + (q[1] - p[1]) * k; c.hx = (q[0] - p[0]) / l; c.hz = (q[1] - p[1]) / l;
    const y = Math.atan2(c.hx, c.hz), m = c.m, r0 = m.rotation.y; m.rotation.y = snap ? y : angDamp(r0, y, 9, dt); if (!snap && dt) { let w = m.rotation.y - r0; if (w > PI) w -= PI * 2; if (w < -PI) w += PI * 2; c.turn += (w / dt - c.turn) * Math.min(1, dt * 6); }
  }
  // ¿Viene alguien por la rotonda hacia el punto donde se incorpora 'c'?
  busy(c) { for (const o of this.cars) { if (o === c || o.loop || !o.on || o.s < o.r.stop || o.s > o.r.leave) continue; const d = mod(Math.atan2(o.z, o.x) - c.r.J, PI * 2) * OUT; if (o.r.leave - o.s < d - 3) continue; if (d < 17 + (c.base - c.v) * 1.7 || d > LAP - 6) return true; } return false; }
  update(dt, dance) {
    this.t += dt; let n = 0;
    for (const c of this.cars) {
      if (!c.on) { if ((c.wait -= dt) > 0) continue; const a = Math.random() * 4 | 0, p = this.routes[a][0].P[0]; if (this.cars.some(o => o.on && Math.hypot(o.x - p[0], o.z - p[1]) < 9)) { c.wait = 0.5; continue; } this.enter(c, a); }
      const r = c.r, bend = !c.loop && ((c.s > r.stop - 3 && c.s < r.join) || (c.s > r.leave - 3 && c.s < r.out)); let want = c.base * (bend ? 0.66 : 1);
      for (const o of this.cars) { if (o === c || !o.on) continue; const dx = o.x - c.x, dz = o.z - c.z, f = dx * c.hx + dz * c.hz, gap = (c.len + o.len) / 2 + 1; if (f > 0 && f < gap + 6 && Math.abs(dz * c.hx - dx * c.hz) < 1.7 && c.hx * o.hx + c.hz * o.hz > 0.2) want = Math.min(want, Math.max(0, (f - gap) * 1.6)); }
      if (!c.loop) { const q = r.stop - c.len / 2 - c.s; if (q > -0.6 && q < 7 && this.busy(c)) want = Math.min(want, Math.max(0, q * 1.5)); }
      const v0 = c.v; c.v += clamp(want - c.v, -13 * dt, 4.5 * dt); c.s += c.v * dt;
      if (c.s >= r.len) { if (c.loop) { c.s -= r.len; c.i = 0; } else { c.on = false; c.m.visible = false; c.wait = rnd(0.4, 3); continue; } }
      this.place(c, 0, dt); const m = c.m, k = c.loop ? 1 : clamp(Math.min(c.s, r.len - c.s) / 3 + 0.02, 0.02, 1), run = c.v / c.base, hop = Math.abs(Math.sin(this.t * 7 + c.ph)); m.position.set(c.x, hop * (0.05 * run + 0.16 * (dance - 1)), c.z); m.rotation.z = clamp(c.turn * 0.09, -0.13, 0.13); m.rotation.x += (clamp((v0 - c.v) / Math.max(dt, 0.004) * 0.012, -0.05, 0.12) - m.rotation.x) * Math.min(1, dt * 8); m.scale.set(k, k * (1 + (hop - 0.5) * 0.035 * run), k);
      O.rotation.set(0, m.rotation.y, 0); O.position.set(c.x, 0.03, c.z); O.scale.set(2.7 * k, 1, (c.len + 1) * k); O.updateMatrix(); this.blob.setMatrixAt(n, O.matrix); if (this.beam) { O.position.set(c.x + c.hx * c.len * 0.46, 0.05, c.z + c.hz * c.len * 0.46); O.scale.set(4 * k, 1, 6 * k); O.updateMatrix(); this.beam.setMatrixAt(n, O.matrix); } n++;
    }
    this.blob.count = n; this.blob.instanceMatrix.needsUpdate = true; if (this.beam) { this.beam.count = n; this.beam.instanceMatrix.needsUpdate = true; }
    this.chim.forEach((h, i) => { for (let j = 0; j < 5; j++) { const q = mod(this.t * 0.26 + i * 0.37 + j / 5, 1), s = Math.min(1, q * 5) * Math.min(1, (1 - q) * 3) * (0.55 + q * 1.1); O.rotation.set(0, 0, 0); O.position.set(h[0] + Math.sin(q * 4 + i) * 0.35 + q * 0.7, h[1] + q * 3.2, h[2]); O.scale.setScalar(Math.max(0.001, s)); O.updateMatrix(); this.smoke.setMatrixAt(i * 5 + j, O.matrix); } }); this.smoke.instanceMatrix.needsUpdate = true;
  }
}
