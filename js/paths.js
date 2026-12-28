// Lo que hay entre las casas de tu ciudad: cada una con su parcela y su bordillo, y caminos de losas que las unen y salen a la acera. En cada barrio, de lo suyo: tierra en la selva, tablas en la playa, nieve pisada en la sierra.
import * as T from '../lib/three.module.min.js';
import { canvasTex, rng } from './gfx.js';
import { mood, trails, hems, X, Z } from './streets.js';

// [parcela, bordillo, camino], por sitios
const LOOK = [['#93cf6c', '#fff6e6', '#f8ead0'], ['#4d9a45', '#7f8f5c', '#c79458'], ['#c5652f', '#8a5a36', '#efb983'], ['#f6d592', '#fff6e2', '#c98f56'], ['#ffffff', '#b4c6de', '#a7b9d4'], ['#8d9ea6', '#ffc928', '#dbe2e5'], ['#74c978', '#ff8fb8', '#fff0cf'], ['#33276e', '#5ff2ff', '#8d7dd6'], ['#5fb08c', '#fff1d6', '#efe4d8'], ['#7b81a0', '#5ff2ff', '#c9cde0']].map(L => L.map(c => new T.Color(c)));
// Dibujo en tres columnas, que se repite a lo largo: hierba, losas y liso. En grises: el color lo pone cada barrio
const G = [0.01, 0.6], P = [0.63, 0.94], ONE = 0.98, LONG = 7.5; let mat = null;
const paint = () => mat ||= Object.assign(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, map: Object.assign(canvasTex(512, 512, x => {
  const r = rng(515), w = 512; x.fillStyle = '#fff'; x.fillRect(0, 0, w, w); x.lineCap = 'round'; x.save(); x.beginPath(); x.rect(0, 0, w * 0.615, w); x.clip(); x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, w, w);
  for (let i = 0; i < 70; i++) { const a = 14 + r() * 290, b = r() * w; x.strokeStyle = i % 3 ? '#cfcfcf' : '#ffffff'; x.lineWidth = 3; for (const y of [b - w, b, b + w]) { x.beginPath(); for (const q of [-6, 0, 6]) { x.moveTo(a + q * 0.5, y); x.lineTo(a + q * 1.5, y - 9 - i % 4); } x.stroke(); } } x.restore();
  for (let i = 0; i < 6; i++) { const a = w * 0.62, b = w * 0.33, y = i * w / 6, k = 0.36 + (i * 7 % 5) * 0.07; for (const [m, n, g] of [[0, k, i % 2 ? 246 : 232], [k, 1, i % 2 ? 236 : 250]]) { x.fillStyle = `rgb(${g},${g},${g})`; x.fillRect(a + b * m, y, b * (n - m), w / 6); x.strokeStyle = '#c4c4c4'; x.lineWidth = 3; x.strokeRect(a + b * m, y, b * (n - m), w / 6); } }
}, { aniso: 8 }), { wrapT: T.RepeatWrapping }) }), { userData: { shared: true } });

// Recorta un polígono [x, z, ...] por una recta. in: metros de más hacia dentro
const crop = (Q, [a, b, k], inn) => { const O = [], d = p => a * p[0] + b * p[1] - k - inn; Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length], m = d(p), n = d(q); if (m >= 0) O.push(p); if (m * n < 0) { const t = m / (m - n); O.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return O; };
const C = new T.Color(), tint = (x, z, k) => { const m = mood(x, z), t = Math.min(1, m.t * 1.7); return C.copy(LOOK[0][k]).lerp(LOOK[m.i][k], t); };
// Suelo de una manzana: 'lots' son sus parcelas. Todo en una sola malla
export function* pave(lots, x0, z0, side) {
  const o = { P: [], U: [], C: [], I: [] }, put = (Q, uv, k) => { if (Q.length < 3) return; const n = o.P.length / 3; for (const [x, z] of Q) { o.P.push(x, 0, z); o.U.push(...uv(x, z)); const c = tint(x, z, k); o.C.push(c.r, c.g, c.b, 1); } for (let i = 1; i < Q.length - 1; i++) o.I.push(n, n + i + 1, n + i); }, flat = () => [ONE, 0.5];
  const box = (u0, u1, v0, v1, c = 0) => (c ? [[u0 + c, v0], [u1 - c, v0], [u1, v0 + c], [u1, v1 - c], [u1 - c, v1], [u0 + c, v1], [u0, v1 - c], [u0, v0 + c]] : [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]).map(([u, v]) => [X(u, v), Z(u, v)]);
  const trim = (Q, H, inn = 0) => { for (const h of H) Q = crop(Q, h, inn); return Q; }, U = (x, z) => (x - z) * Math.SQRT1_2, V = (x, z) => (x + z) * Math.SQRT1_2; let i = 0;
  for (const [u0, u1, v0, v1, k] of trails(x0, z0, side)) { const a = (u0 + u1) / 2, b = (v0 + v1) / 2, Q = trim(box(u0, u1, v0, v1), hems(X(a, b), Z(a, b), 5.5)); put(Q, k === 2 ? flat : (x, z) => { const [t, s] = k ? [(U(x, z) - u0) / (u1 - u0), V(x, z)] : [(V(x, z) - v0) / (v1 - v0), U(x, z)]; return [P[0] + (P[1] - P[0]) * t, s / LONG]; }, 2); if (++i % 12 === 0) yield; }
  for (const [u0, u1, v0, v1] of lots.flatMap(l => l.beds)) { const a = (u0 + u1) / 2, b = (v0 + v1) / 2, H = hems(X(a, b), Z(a, b), 5.5), w = 0.17, c = Math.min(0.6, (u1 - u0) / 4, (v1 - v0) / 4); put(trim(box(u0, u1, v0, v1, c), H), flat, 1); put(trim(box(u0 + w, u1 - w, v0 + w, v1 - w, c - 0.05), H, w), (x, z) => [G[0] + (G[1] - G[0]) * ((U(x, z) - u0) / LONG), V(x, z) / LONG], 0); if (++i % 8 === 0) yield; }
  if (!o.P.length) return null; const g = new T.BufferGeometry(), at = (k, L, n) => g.setAttribute(k, new T.Float32BufferAttribute(L, n)); at('position', o.P, 3); at('normal', o.P.map((_, i) => i % 3 === 1 ? 1 : 0), 3); at('uv', o.U, 2); at('color', o.C, 4); g.setIndex(o.I); const m = new T.Mesh(g, paint()); m.renderOrder = -80; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
}
