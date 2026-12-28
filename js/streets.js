// El plano de tu ciudad: dónde cae cada sitio, por dónde van las calles, dónde hay casa y dónde acaba. Se anda por toda ella. Solo cuentas, nada de dibujo.
import { LANDS } from './lands.js';

const PI = Math.PI, hyp = Math.hypot, S = Math.SQRT1_2, CELL = 9.4;   // CELL: de una casa a la siguiente. Entre dos siempre queda un callejón por el que se cabe
export const RIM = 30;        // donde acaba la rotonda de un sitio y empieza la calle
export const HALF = 4.6;      // medio asfalto que nunca tapa una casa
export const WALL = 6.3, AVE = 8.4;   // del eje a las fachadas: en las calles y en las avenidas
export const ROAD = 4.12, WIDE = 5.5;   // y del eje al bordillo
export const ARCH = 9, ARM = 6.4;   // arco con el nombre de un sitio, medido desde el final de la calle, y lo que se abren sus pilares
export const CITY = { x0: -126, x1: 111, z0: -990, z1: 66 }, PASEO = 7;   // la ciudad es una isla: dentro de este cuadro, menos los últimos metros, van las calles y las casas; la costa entra y sale por fuera
export const spoke = k => k / 56 * PI * 2;   // la valla de una plaza tiene 56 tramos: el 42 mira al norte y el 14 al sur

// Calles de un sitio a otro: [de, tramo de valla por el que sale, a, tramo por el que entra]
const WAYS = [[0, 42, 1, 14], [1, 46, 2, 14], [1, 38, 3, 14], [2, 42, 4, 14], [3, 42, 5, 14], [4, 42, 6, 10], [5, 42, 6, 18], [6, 46, 7, 14], [6, 38, 8, 14], [7, 42, 9, 10], [8, 42, 9, 18]];
// Las cuatro avenidas en diagonal de la plaza de siempre: dos bajan al paseo y dos suben hasta la primera travesía. Y las travesías, con tráfico, entre cada fila de sitios
const CROSS = [-82, -237, -393, -549, -703, -858], DEAD = [[7, CITY.z1 - PASEO], [21, CITY.z1 - PASEO], [35, CROSS[0]], [49, CROSS[0]]];

const road = (P, o) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const X = P.map(p => p[0]), Z = P.map(p => p[1]); return { P, L, len: L[L.length - 1], box: [Math.min(...X) - 30, Math.max(...X) + 30, Math.min(...Z) - 30, Math.max(...Z) + 30], ...o }; };
// Punto a s metros del principio, con su dirección
export function spot(w, s) { const { P, L } = w; let i = 0; while (i < L.length - 2 && s > L[i + 1]) i++; const l = L[i + 1] - L[i], k = (s - L[i]) / l, tx = (P[i + 1][0] - P[i][0]) / l, tz = (P[i + 1][1] - P[i][1]) / l; return { x: P[i][0] + tx * l * k, z: P[i][1] + tz * l * k, tx, tz }; }
const out = (i, k, d) => { const [x, z] = LANDS[i].at, a = spoke(k); return [x + Math.cos(a) * d, z + Math.sin(a) * d]; };

export const ways = WAYS.map(([a, ka, b, kb], id) => {
  const A = out(a, ka, RIM), B = out(b, kb, RIM), h = hyp(A[0] - B[0], A[1] - B[1]) * 0.4, C = out(a, ka, RIM + h), D = out(b, kb, RIM + h), P = [];
  for (let i = 0; i <= 28; i++) { const t = i / 28, m = 1 - t; P.push([0, 1].map(q => m * m * m * A[q] + 3 * m * m * t * C[q] + 3 * m * t * t * D[q] + t * t * t * B[q])); }
  return road(P, { id, a, ka, b, kb, wall: WALL });
});
export const dead = DEAD.map(([k, z]) => { const l = Math.abs(z) / S - RIM; return road([0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => out(0, k, RIM + i * l / 8)), { ka: k, a: 0, wall: AVE }); });
export const cross = CROSS.map(z => road(Array.from({ length: 31 }, (_, i) => [CITY.x0 + PASEO + (CITY.x1 - CITY.x0 - PASEO * 2) * i / 30, z]), { z, wall: AVE }));
export const roads = [...cross, ...dead, ...ways];
// La costa: un cuadro algo mayor que la ciudad, de esquinas redondas, que hace calas y salientes. Tramos de unos dos metros y medio, en el sentido que deja la tierra a la derecha
export const coast = (() => {
  const { x0, x1, z0, z1 } = CITY, E = 7, Q = 24, L = [], P = [], line = (ax, az, bx, bz) => { const l = hyp(bx - ax, bz - az), n = Math.round(l / 2.5); for (let i = 0; i < n; i++) L.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n, (bz - az) / l, (ax - bx) / l]); }, turn = (cx, cz, a) => { for (let i = 0; i < 15; i++) { const b = a + i / 15 * PI / 2; L.push([cx + Math.cos(b) * Q, cz + Math.sin(b) * Q, Math.cos(b), Math.sin(b)]); } }, a = x0 - E, b = x1 + E, c = z0 - E, d = z1 + E;
  line(a + Q, c, b - Q, c); turn(b - Q, c + Q, -PI / 2); line(b, c + Q, b, d - Q); turn(b - Q, d - Q, 0); line(b - Q, d, a + Q, d); turn(a + Q, d - Q, PI / 2); line(a, d - Q, a, c + Q); turn(a + Q, c + Q, PI);
  L.forEach(([x, z, nx, nz], i) => { const t = i / L.length * PI * 2, k = 2.7 * Math.sin(t * 27 + 1) + 1.7 * Math.sin(t * 46 + 2.2) + 0.7 * Math.sin(t * 97); P.push([x + nx * k, z + nz * k]); }); P.push(P[0]); return road(P, {});
})();
const REEF = new Map(), reef = v => Math.floor(v / 16); coast.P.forEach(([x, z], i) => { if (!i) return; const k = reef(x) * 512 + reef(z); REEF.has(k) ? REEF.get(k).push(i) : REEF.set(k, [i]); });
// Metros hasta el agua (negativo: ya en el mar) y hacia dónde queda la tierra. Lejos de la costa no afina: 16
export function sea(x, z) {
  const o = { d: edge(x, z) > 0 ? 16 : -16, nx: 0, nz: 0 }; if (o.d > 0 && edge(x, z) > 12) return o; let m = 1e9; for (let i = reef(x) - 1; i <= reef(x) + 1; i++) for (let j = reef(z) - 1; j <= reef(z) + 1; j++) for (const k of REEF.get(i * 512 + j) || []) { const [ax, az] = coast.P[k - 1], ux = coast.P[k][0] - ax, uz = coast.P[k][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))), l = hyp(x - ax - ux * t, z - az - uz * t); if (l < m) { m = l; const q = hyp(ux, uz); o.nx = -uz / q; o.nz = ux / q; o.d = Math.min(16, l) * Math.sign((x - ax) * o.nx + (z - az) * o.nz || 1); } } return o;
}
// Por dónde pasa una calle a la altura z, y hacia dónde va
export function cut(w, z) { for (let i = 1; i < w.P.length; i++) { const [x0, z0] = w.P[i - 1], [x1, z1] = w.P[i]; if ((z0 - z) * (z1 - z) <= 0 && z0 !== z1) { const k = (z - z0) / (z1 - z0), l = hyp(x1 - x0, z1 - z0); return { x: x0 + (x1 - x0) * k, z, s: w.L[i - 1] + (w.L[i] - w.L[i - 1]) * k, tx: (x1 - x0) / l, tz: (z1 - z0) / l }; } } return null; }
// Donde una calle corta una travesía. end: no la cruza, muere en ella
export const joints = [...ways.flatMap(w => cross.flatMap(c => { const p = cut(w, c.z); return p ? [{ w, c, ...p }] : []; })), ...dead.slice(2).map(w => ({ w, c: cross[0], ...spot(w, w.len), s: w.len, end: true }))];
export const gates = i => [...ways.filter(w => w.a === i).map(w => w.ka), ...ways.filter(w => w.b === i).map(w => w.kb), ...(i ? [] : dead.map(w => w.ka))];

// Calle más cercana: distancia, metros recorridos y hacia dónde queda. Solo mira las que pasan cerca; con all, todas
export function nearest(x, z, list = roads, all) {
  let d = 1e9, r = null; for (const w of list) { const b = w.box; if (!all && (x < b[0] || x > b[1] || z < b[2] || z > b[3])) continue; for (let i = 1; i < w.P.length; i++) { const [ax, az] = w.P[i - 1], ux = w.P[i][0] - ax, uz = w.P[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))), dx = x - ax - ux * t, dz = z - az - uz * t, l = hyp(dx, dz); if (l < d) { d = l; r = { w, d: l, s: w.L[i - 1] + (w.L[i] - w.L[i - 1]) * t, nx: dx / (l || 1), nz: dz / (l || 1) }; } } }
  return r || { d: 1e9 };
}
// La red: qué paradas (sitios y cruces) hay en cada calle, ordenadas, y cuánto se tarda entre dos cualesquiera. Con ella la flecha sabe llegar a todas partes
export const stops = new Map(roads.map(w => [w, []]));
for (const w of ways) stops.get(w).push({ s: 0, n: w.a, i: w.a, k: w.ka }, { s: w.len, n: w.b, i: w.b, k: w.kb }); for (const w of dead) stops.get(w).push({ s: 0, n: 0, i: 0, k: w.ka }); joints.forEach((j, q) => { const n = LANDS.length + q; stops.get(j.w).push({ s: j.s, n }); stops.get(j.c).push({ s: j.x - j.c.P[0][0], n }); }); for (const L of stops.values()) L.sort((a, b) => a.s - b.s);
const NET = LANDS.length + joints.length, ROUND = 45; export const far = Array.from({ length: NET }, (_, i) => Array.from({ length: NET }, (_, j) => i === j ? 0 : 1e9));   // ROUND: lo que alarga pasar por una rotonda
for (const L of stops.values()) for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; far[a.n][b.n] = far[b.n][a.n] = Math.min(far[a.n][b.n], b.s - a.s + (a.k === undefined ? 0 : ROUND) + (b.k === undefined ? 0 : ROUND)); } for (let k = 0; k < NET; k++) for (let i = 0; i < NET; i++) for (let j = 0; j < NET; j++) far[i][j] = Math.min(far[i][j], far[i][k] + far[k][j]);
// Metros que quedan hasta la línea de fachadas más cercana
export const gap = (x, z) => Math.min(...roads.map(w => { const n = nearest(x, z, [w]); return n.d - w.wall; }));
// Anchura de una calle, del eje a la fachada: sale de la rotonda con la de una avenida y se estrecha enseguida
export const mouth = w => s => { if (w.wall === AVE) return AVE; const k = Math.max(0, 1 - Math.min(s, w.len - s) / 9); return WALL + (AVE - WALL) * k * k * (3 - 2 * k); };
export function site(x, z) { let i = 0, r = 1e9; LANDS.forEach((l, k) => { const d = hyp(x - l.at[0], z - l.at[1]); if (d < r) { r = d; i = k; } }); return { i, r }; }
// Cuánto manda cada sitio en lo que le rodea: 1 en la puerta, 0 en plena ciudad y, en medio, poco a poco
export function mood(x, z) { const o = site(x, z), k = Math.max(0, Math.min(1, (80 - o.r) / 40)); o.t = o.i ? k * k * (3 - 2 * k) : 0; return o; }

/* ---- Dónde se pone una casa ---- */
// Puntos del asfalto, en casillas de 16 m: por ahí ninguna casa tapa al jugador. En las aceras y los callejones sí puede, y entonces se ve su silueta
const FEET = new Map(), tile = v => Math.floor(v / 16), put = (x, z) => { const k = tile(x) * 512 + tile(z); FEET.has(k) ? FEET.get(k).push([x, z]) : FEET.set(k, [[x, z]]); };
LANDS.forEach(({ at: [x, z] }) => { for (let i = 0; i < 40; i++) { const a = i * PI / 20; put(x + Math.cos(a) * RIM, z + Math.sin(a) * RIM); } }); for (const w of roads) for (let s = 0; s < w.len; s += 3) { const p = spot(w, s); for (const q of [-HALF, 0, HALF]) put(p.x - p.tz * q, p.z + p.tx * q); } for (let x = CITY.x0; x < CITY.x1; x += 3) put(x, CITY.z0 + 4);
// Altura que puede tener algo de medio ancho h sin tapar a quien pase por detrás
export function roof(x, z, h = 4.3) { let m = 99; const w = h + 0.5; for (let i = tile(x - w); i <= tile(x + w); i++) for (let j = tile(z - 20); j <= tile(z); j++) for (const [a, b] of FEET.get(i * 512 + j) || []) { const d = z - b, u = Math.abs(a - x); if (d > 0 && d < 20 && u < w) m = Math.min(m, Math.max(0, d - Math.max(0, h - u)) * 0.95 + 1); } return m; }   // las casas van giradas 45°: por las esquinas tapan menos
export function edge(x, z) { return Math.min(x - CITY.x0, CITY.x1 - x, z - CITY.z0, CITY.z1 - z); }   // metros hasta el borde del cuadro

const INLAND = PASEO + 4.8;   // centro de la casa más cercana al agua
const arms = ways.flatMap(w => { const p = spot(w, w.len - ARCH); return [-ARM, ARM].map(e => [p.x - p.tz * e, p.z + p.tx * e]); }), arm = (x, z, d) => arms.some(p => hyp(p[0] - x, p[1] - z) < d);   // pilares de los arcos: ahí no va una casa
// Primera fila: casas a los dos lados de cada calle, esquina con esquina. Por detrás rellena la misma rejilla en diagonal de los niveles
const FRONT = 4.3, ROW = new Map(), about = (x, z, d) => { const l = d / S, L = []; for (let i = tile(x - l); i <= tile(x + l); i++) for (let j = tile(z - l); j <= tile(z + l); j++) for (const o of ROW.get(i * 512 + j) || []) if ((Math.abs(o.x - x) + Math.abs(o.z - z)) * S < d) L.push(o); return L; }, by = (x, z, d) => about(x, z, d).length > 0;   // casas de la primera fila a menos de d. Medido como están ellas, giradas 45°
const U = (x, z) => (x - z) * S, V = (x, z) => (x + z) * S; export const X = (u, v) => (u + v) * S, Z = (u, v) => (v - u) * S;   // la rejilla de las casas: sus ejes van en diagonal
// Caminos principales: una fila de parcelas de cada cuatro, y en el otro sentido una de cada ocho, no lleva casas sino un camino ancho entre árboles que serpentea y sale a la calle
export const HALFWAY = 2.15; const main = (n, m) => ((n % m) + m) % m === 0, mains = (p, q) => [main(p, 4), main(q, 8)], off = (a, m) => { const c = a / CELL - 0.5; return Math.abs(c - Math.round(c / m) * m) * CELL; }, onway = (x, z, d) => off(U(x, z), 4) < d || off(V(x, z), 8) < d;
const hash = (a, b, c = 0) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const bend = (n, t) => (n + 0.5) * CELL + 1.65 * Math.sin(t * 0.19 + n * 1.7) + 0.75 * Math.sin(t * 0.41 + n * 2.9);   // por dónde va el camino principal n a la altura t
const hub = (p, q) => { let u = bend(p, (q + 0.5) * CELL), v = bend(q, u); u = bend(p, v); v = bend(q, u); return [u, v]; };   // y dónde se cruzan dos: una glorieta con un árbol en medio
// Se hace una vez, al entrar por primera vez en la ciudad
export function survey() {
  if (ROW.size) return; const far = 100 * CELL; for (const [m, at] of [[4, (c, t) => [X(c, t), Z(c, t)]], [8, (c, t) => [X(t, c), Z(t, c)]]]) for (let n = -96; n < 96; n += m) for (let t = -far; t < far; t += 2.8) { const [x, z] = at((n + 0.5) * CELL, t); if (edge(x, z) > PASEO && site(x, z).r > 34) put(x, z); }   // y que ninguna casa los tape
  for (const w of [...ways, ...dead, ...cross]) for (const e of [-1, 1]) for (let s = 5; s < w.len - 3; s += 0.7) {
    const p = spot(w, s), N = w.wall + FRONT, x = p.x - p.tz * e * N, z = p.z + p.tx * e * N; if (by(x, z, CELL) || site(x, z).r < 37.5 || edge(x, z) < INLAND || arm(x, z, 5.2) || onway(x, z, 7.6) || gap(x, z) < FRONT - 0.5 || roof(x, z) < 3.4) continue;
    const k = tile(x) * 512 + tile(z), o = { x, z, d: FRONT, k: 0 }; ROW.has(k) ? ROW.get(k).push(o) : ROW.set(k, [o]); s += 7; }
}
const memo = new Map();
const BED = CELL / 2 - 0.95, HALL = CELL / 2;   // media parcela, y de una casa al centro del camino que la rodea
// Parcela de la rejilla · k = 1: no cabe una casa, pero sí un árbol
function lot(p, q) {
  const key = p * 4096 + q; if (memo.has(key)) return memo.get(key); const u = (p + 0.5) * CELL, v = (q + 0.5) * CELL; let x = X(u, v), z = Z(u, v), o = null; const r = site(x, z).r, e = edge(x, z);
  if (e > PASEO && r > 34 && !mains(p, q).some(Boolean)) {
    const bed = [u - BED, u + BED, v - BED, v + BED], m = HALL + 0.95; for (const n of about(x, z, CELL)) { const a = U(n.x, n.z), b = V(n.x, n.z); if (Math.abs(a - u) > Math.abs(b - v)) a > u ? bed[1] = Math.min(bed[1], a - m) : bed[0] = Math.max(bed[0], a + m); else b > v ? bed[3] = Math.min(bed[3], b - m) : bed[2] = Math.max(bed[2], b + m); }
    const w = Math.min(bed[1] - bed[0], bed[3] - bed[2]), d = gap(x, z), k = d < FRONT || e < INLAND || r < 37.5 || arm(x, z, 5.2) || by(x, z, CELL - 0.2) ? 1 : 0; if (k) { const a = (bed[0] + bed[1]) / 2, b = (bed[2] + bed[3]) / 2; x = X(a, b); z = Z(a, b); } if (!k || (w > 2 && r > 37.5 && !arm(x, z, 2.4))) o = { x, z, d: k ? gap(x, z) : d, k };
  }
  memo.set(key, o); return o;
}
// Parcelas cuyo centro cae en el cuadro [x0, x0 + l) × [z0, z0 + l)
export function plots(x0, z0, l) { const L = [], c = (x0 + l / 2 - z0 - l / 2) * S / CELL, d = (x0 + l / 2 + z0 + l / 2) * S / CELL, n = Math.ceil(l * S / CELL) + 1; for (let p = Math.floor(c) - n; p <= c + n; p++) for (let q = Math.floor(d) - n; q <= d + n; q++) { const a = (p + 0.5) * CELL, b = (q + 0.5) * CELL, x = X(a, b), z = Z(a, b); if (x < x0 || x >= x0 + l || z < z0 || z >= z0 + l) continue; const o = lot(p, q); if (o) L.push({ ...o, seed: (p * 7919 + q * 104729) | 0 }); } for (const [, A] of ROW) for (const o of A) if (o.x >= x0 && o.x < x0 + l && o.z >= z0 && o.z < z0 + l) L.push({ ...o, seed: Math.round(o.x * 7919 + o.z * 104729) }); return L; }
/* ---- Caminos entre las casas ---- */
// De qué esquina de la rejilla sale camino hacia la siguiente. k = 0: a lo largo de u, 1: de v. No hay en todas partes, y se podan los que no llevan a ningún lado: n es cuántas veces se repasa
const TRACK = new Map();
function track(p, q, k, n = 4) {
  const key = ((p + 512) * 1024 + q + 512) * 16 + n * 2 + k; if (TRACK.has(key)) return TRACK.get(key); const [a, b] = mains(p, q), h = hash(p, q); let on = k ? !(a || main(p - 1, 4)) && h > 0.36 : !(b || main(q - 1, 8)) && (h < 0.46 || h > 0.66);   // junto a un camino principal no hay otro: hay césped
  if (on && n) { const busy = (p, q) => track(p, q, 0, n - 1) + track(p, q, 1, n - 1) + track(p - 1, q, 0, n - 1) + track(p, q - 1, 1, n - 1) > 1; on = busy(p, q) && busy(p + 1 - k, q + k); } TRACK.set(key, on); return on;
}
// Donde una avenida acaba en el paseo, sigue a pie hasta el agua
const quays = [...cross.flatMap(w => [[w, 0, -1], [w, w.len, 1]]), ...dead.slice(0, 2).map(w => [w, w.len, 1])].map(([w, s, e]) => { const p = spot(w, s); return [[p.x, p.z], [p.x + p.tx * e * 18, p.z + p.tz * e * 18]]; });
// Los que pasan por el cuadro: [puntos, medio ancho, es principal], y las glorietas [x, z]. Al llegar a una casa de primera fila le dan la vuelta
export function trails(x0, z0, l) {
  const L = [], hubs = [], ROUND = 4.75, W = 0.92, c = U(x0 + l / 2, z0 + l / 2) / CELL, d = V(x0 + l / 2, z0 + l / 2) / CELL, n = Math.ceil(l * S / CELL) + 1;
  // Se aparta de las casas de primera fila que tenga delante: hacia el lado del que ya venía y sin quiebros
  const dodge = (a, b, k, line) => { let m = b; for (const o of about(k ? X(b, a) : X(a, b), k ? Z(b, a) : Z(a, b), ROUND + 3)) { const h = [U(o.x, o.z), V(o.x, o.z)], t = clamp01((ROUND + 2.4 - Math.abs(a - h[k])) / 2.4), e = Math.sign(line - h[1 - k]) || 1, need = ROUND - (b - h[1 - k]) * e; if (need > 0) m += e * need * t * t * (3 - 2 * t); } return m; };
  // Se curva hacia donde no hay casa; entre dos, va casi recto: justo cabe una persona
  const open = (p, q) => lot(p, q)?.k === 0 ? 0 : 1, curve = (h, m, M) => { const w = 0.12 + M * 0.95, v = 0.12 + m * 0.95; return h * (w + v) - v; };
  // Camino de una esquina a otra a lo largo de un eje (k = 0: u, 1: v), de a0 a a1. b0 y b1: dónde empieza y acaba en el otro. m y M: si hay hueco a cada lado
  const lane = (k, line, a0, b0, a1, b1, h, m, M) => { const P = [], w1 = curve(h, m, M), w2 = (h * 7 % 1 - 0.5) * (m && M ? 0.9 : 0.16); for (let i = 0; i <= 8; i++) { const t = i / 8, a = a0 + (a1 - a0) * t, b = dodge(a, b0 + (b1 - b0) * t * t * (3 - 2 * t) + w1 * Math.sin(PI * t) + w2 * Math.sin(2 * PI * t), k, line); P.push(k ? [X(b, a), Z(b, a)] : [X(a, b), Z(a, b)]); } L.push([P, W + (h - 0.5) * 0.24, false]); };
  const node = (p, q) => { const f = [open(p - 1, q - 1), open(p, q - 1), open(p - 1, q), open(p, q)], g = (i, j) => (f[i] + f[j]) / 2; return [p * CELL + curve(hash(p, q, 1), g(0, 2), g(1, 3)) * 0.8, q * CELL + curve(hash(p, q, 2), g(0, 1), g(2, 3)) * 0.8]; };
  for (let p = Math.floor(c) - n; p <= c + n; p++) for (let q = Math.floor(d) - n; q <= d + n; q++) {
    const [a, b] = mains(p, q), N = node(p, q), su = [open(p, q - 1), open(p, q)], sv = [open(p - 1, q), open(p, q)];   // al cruzar uno principal, cada lado sigue solo si por ahí continúa
    if (track(p, q, 0)) { const E = node(p + 1, q); if (!a) lane(0, q * CELL, ...N, ...E, hash(p, q, 3), ...su); else { const m = bend(p, q * CELL); if (track(p - 1, q, 0)) lane(0, q * CELL, ...N, m, q * CELL, hash(p, q, 3), ...su); if (track(p + 1, q, 0)) lane(0, q * CELL, m, q * CELL, ...E, hash(p, q, 4), ...su); } }
    if (track(p, q, 1)) { const E = node(p, q + 1); if (!b) lane(1, p * CELL, N[1], N[0], E[1], E[0], hash(p, q, 6), ...sv); else { const m = bend(q, p * CELL); if (track(p, q - 1, 1)) lane(1, p * CELL, N[1], N[0], m, p * CELL, hash(p, q, 6), ...sv); if (track(p, q + 1, 1)) lane(1, p * CELL, m, p * CELL, E[1], E[0], hash(p, q, 8), ...sv); } }
    for (const k of [0, 1]) if (k ? a : b) { const P = [], o = (k ? q : p) * CELL; for (let i = 0; i <= 6; i++) { const t = o + CELL * i / 6, m = bend(k ? p : q, t); P.push(k ? [X(m, t), Z(m, t)] : [X(t, m), Z(t, m)]); } L.push([P, HALFWAY, true]); } if (a && b) { const [u, v] = hub(p, q); hubs.push([X(u, v), Z(u, v)]); }
  } for (const P of quays) if (Math.abs(P[1][0] - x0 - l / 2) < l && Math.abs(P[1][1] - z0 - l / 2) < l) L.push([P, 3.4, true]); return { L, hubs };
}
const clamp01 = v => Math.max(0, Math.min(1, v));
export const inland = (x, z) => 4.7 + 1.2 * Math.sin(x * 0.09 + z * 0.12);   // lo que se mete el paseo tierra adentro
// Árboles, farolas y bancos a los lados de los caminos principales: [x, z, qué es, hacia dónde mira]
export function* avenue() {
  const c = [CITY.x0, CITY.x1].flatMap(x => [CITY.z0, CITY.z1].map(z => [U(x, z) / CELL, V(x, z) / CELL])), lim = i => [Math.floor(Math.min(...c.map(p => p[i]))), Math.ceil(Math.max(...c.map(p => p[i])))], [p0, p1] = lim(0), [q0, q1] = lim(1), fits = (x, z) => edge(x, z) > 1 && site(x, z).r > 36 && gap(x, z) > 1 && !arm(x, z, 2.6) && !by(x, z, HALL + 0.5);
  for (let p = p0; p < p1; p++) for (let q = q0; q < q1; q++) { const [a, b] = mains(p, q); if (!a && !b) continue; if (a && b) { const [u, v] = hub(p, q), x = X(u, v), z = Z(u, v); if (fits(x, z)) yield [x, z, 'planta', 0]; continue; }
    const m = a ? p : q, o = ((a ? q : p) + 0.5) * CELL; for (const e of [-1, 1]) for (const g of [-1, 1]) { const h = hash(p, q, 20 + e + g * 3), t = o + g * 1.8 + (h - 0.5) * 0.9, w = bend(m, t), room = CELL - 3.4 - e * (w - (m + 0.5) * CELL) - HALFWAY; if (room < 1.7) continue; const s = w + e * (HALFWAY + 0.85 + h * (room - 1.7) * 0.6), x = a ? X(s, t) : X(t, s), z = a ? Z(s, t) : Z(t, s), k = (a ? q : p) * 2 + (g + 1) / 2 + (e + 1) / 2; if (!fits(x, z)) continue; const D = a ? [-e, 0] : [0, -e]; yield [x, z, k % 2 ? 'planta' : k % 4 ? 'banco' : 'luz', Math.atan2(X(...D), Z(...D))]; } }
}
