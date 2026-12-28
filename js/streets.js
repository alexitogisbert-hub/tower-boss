// El plano de tu ciudad: dónde cae cada sitio, por dónde van las calles, dónde hay casa y dónde acaba. Se anda por toda ella. Solo cuentas, nada de dibujo.
import { LANDS } from './lands.js';

const PI = Math.PI, hyp = Math.hypot, S = Math.SQRT1_2, CELL = 9.4;   // CELL: de una casa a la siguiente. Entre dos siempre queda un callejón por el que se cabe
export const RIM = 30;        // donde acaba la rotonda de un sitio y empieza la calle
export const HALF = 4.6;      // medio asfalto que nunca tapa una casa
export const WALL = 6.3, AVE = 8.4;   // del eje a las fachadas: en las calles y en las avenidas
export const ROAD = 4.12, WIDE = 5.5;   // y del eje al bordillo
export const ARCH = 9, ARM = 6.4;   // arco con el nombre de un sitio, medido desde el final de la calle, y lo que se abren sus pilares
export const CITY = { x0: -126, x1: 111, z0: -990, z1: 66 }, PASEO = 7;   // la ciudad es una isla: hasta dónde llega el muelle y lo que mide el paseo que la rodea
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
export const shore = (({ x0, x1, z0, z1 }, i) => road([[x0 + i, z1 - i], [x0 + i, z0 + i], [x1 - i, z0 + i], [x1 - i, z1 - i], [x0 + i, z1 - i]], {}))(CITY, PASEO / 2);   // el paseo que da la vuelta a la isla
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
export const edge = (x, z) => Math.min(x - CITY.x0, CITY.x1 - x, z - CITY.z0, CITY.z1 - z);   // metros hasta el agua

const INLAND = PASEO + 4.8;   // centro de la casa más cercana al agua
const arms = ways.flatMap(w => { const p = spot(w, w.len - ARCH); return [-ARM, ARM].map(e => [p.x - p.tz * e, p.z + p.tx * e]); }), arm = (x, z, d) => arms.some(p => hyp(p[0] - x, p[1] - z) < d);   // pilares de los arcos: ahí no va una casa
// Primera fila: casas a los dos lados de cada calle, esquina con esquina. Por detrás rellena la misma rejilla en diagonal de los niveles
const FRONT = 4.3, ROW = new Map(), about = (x, z, d) => { const l = d / S, L = []; for (let i = tile(x - l); i <= tile(x + l); i++) for (let j = tile(z - l); j <= tile(z + l); j++) for (const o of ROW.get(i * 512 + j) || []) if ((Math.abs(o.x - x) + Math.abs(o.z - z)) * S < d) L.push(o); return L; }, by = (x, z, d) => about(x, z, d).length > 0;   // casas de la primera fila a menos de d. Medido como están ellas, giradas 45°
const U = (x, z) => (x - z) * S, V = (x, z) => (x + z) * S; export const X = (u, v) => (u + v) * S, Z = (u, v) => (v - u) * S;   // la rejilla de las casas: sus ejes van en diagonal
// Caminos principales: una fila de parcelas de cada cuatro, y en el otro sentido una de cada ocho, no lleva casas sino un camino ancho entre árboles que sale a la calle
export const HALFWAY = 2.25; const  main = (n, m) => ((n % m) + m) % m === 0, mains = (p, q) => [main(p, 4), main(q, 8)], off = (a, m) => { const c = a / CELL - 0.5; return Math.abs(c - Math.round(c / m) * m) * CELL; }; export const onway = (x, z, d) => off(U(x, z), 4) < d || off(V(x, z), 8) < d;
// Se hace una vez, al entrar por primera vez en la ciudad
export function survey() {
  if (ROW.size) return; const far = 100 * CELL; for (const [m, at] of [[4, (c, t) => [X(c, t), Z(c, t)]], [8, (c, t) => [X(t, c), Z(t, c)]]]) for (let n = -96; n < 96; n += m) for (let t = -far; t < far; t += 2.8) { const [x, z] = at((n + 0.5) * CELL, t); if (edge(x, z) > PASEO && site(x, z).r > 34) put(x, z); }   // y que ninguna casa los tape
  for (const w of [...ways, ...dead, ...cross]) for (const e of [-1, 1]) for (let s = 5; s < w.len - 3; s += 0.7) {
    const p = spot(w, s), N = w.wall + FRONT, x = p.x - p.tz * e * N, z = p.z + p.tx * e * N; if (by(x, z, CELL) || site(x, z).r < 37.5 || edge(x, z) < INLAND || arm(x, z, 5.2) || onway(x, z, 7.6) || gap(x, z) < FRONT - 0.5 || roof(x, z) < 3.4) continue;
    const k = tile(x) * 512 + tile(z), o = { x, z, d: FRONT, k: 0 }; ROW.has(k) ? ROW.get(k).push(o) : ROW.set(k, [o]); s += 7; }
}
const memo = new Map();
const BED = CELL / 2 - 0.95, HALL = CELL / 2;   // media parcela, y de una casa al centro del camino que la rodea
// Parcela de la rejilla. beds: sus trozos de suelo [u0, u1, v0, v1], sin pisar los caminos de la primera fila · k = 1: no cabe una casa, pero sí un árbol · 2: solo suelo
function lot(p, q) {
  const key = p * 4096 + q; if (memo.has(key)) return memo.get(key); const u = (p + 0.5) * CELL, v = (q + 0.5) * CELL; let x = X(u, v), z = Z(u, v), o = null; const r = site(x, z).r, e = edge(x, z);
  if (e > PASEO && r > 34) {
    const [a, b] = mains(p, q), G = CELL - BED, bed = [u - (a ? G : BED), u + (a ? G : BED), v - (b ? G : BED), v + (b ? G : BED)], m = HALL + 0.95; for (const n of about(x, z, CELL)) { const a = U(n.x, n.z), b = V(n.x, n.z); if (Math.abs(a - u) > Math.abs(b - v)) a > u ? bed[1] = Math.min(bed[1], a - m) : bed[0] = Math.max(bed[0], a + m); else b > v ? bed[3] = Math.min(bed[3], b - m) : bed[2] = Math.max(bed[2], b + m); }
    const w = Math.min(bed[1] - bed[0], bed[3] - bed[2]), d = gap(x, z); if (w > 1.2) { const cut2 = (c, e, on) => on ? [[c, Math.min(e, (c + e) / 2 - HALFWAY)], [Math.max(c, (c + e) / 2 + HALFWAY), e]] : [[c, e]]; if (a || b) { o = { x, z, d, k: 2, beds: cut2(u - (a ? G : BED), u + (a ? G : BED), a).flatMap(I => cut2(v - (b ? G : BED), v + (b ? G : BED), b).map(J => [Math.max(I[0], bed[0]), Math.min(I[1], bed[1]), Math.max(J[0], bed[2]), Math.min(J[1], bed[3])])).filter(([a, b, c, d]) => b - a > 0.8 && d - c > 0.8) }; if (a && b) o.beds.push([u - 1.2, u + 1.2, v - 1.2, v + 1.2]); memo.set(key, o); return o; } const k = d < FRONT || e < INLAND || r < 37.5 || arm(x, z, 5.2) || by(x, z, CELL - 0.2) ? 1 : 0; if (k) { const a = (bed[0] + bed[1]) / 2, b = (bed[2] + bed[3]) / 2; x = X(a, b); z = Z(a, b); } o = { x, z, d: k ? gap(x, z) : d, k: k && (w < 2 || r < 37.5 || arm(x, z, 2.4)) ? 2 : k, beds: [bed] }; }
  }
  memo.set(key, o); return o;
}
// Parcelas cuyo centro cae en el cuadro [x0, x0 + l) × [z0, z0 + l)
export function plots(x0, z0, l) { const L = [], c = (x0 + l / 2 - z0 - l / 2) * S / CELL, d = (x0 + l / 2 + z0 + l / 2) * S / CELL, n = Math.ceil(l * S / CELL) + 1; for (let p = Math.floor(c) - n; p <= c + n; p++) for (let q = Math.floor(d) - n; q <= d + n; q++) { const a = (p + 0.5) * CELL, b = (q + 0.5) * CELL, x = X(a, b), z = Z(a, b); if (x < x0 || x >= x0 + l || z < z0 || z >= z0 + l) continue; const o = lot(p, q); if (o) L.push({ ...o, seed: (p * 7919 + q * 104729) | 0 }); } for (const [, A] of ROW) for (const o of A) if (o.x >= x0 && o.x < x0 + l && o.z >= z0 && o.z < z0 + l) L.push({ ...o, beds: [[U(o.x, o.z) - BED, U(o.x, o.z) + BED, V(o.x, o.z) - BED, V(o.x, o.z) + BED]], seed: Math.round(o.x * 7919 + o.z * 104729) }); return L; }
/* ---- Caminos entre las casas ---- */
// Tramos cuyo centro cae en el cuadro: [u0, u1, v0, v1, hacia dónde va]. Siguen la rejilla y, donde hay una casa de primera fila, le dan la vuelta. Hacia dónde: 0 a lo largo de u, 1 a lo largo de v, 2 cruce de caminos
export function trails(x0, z0, l) {
  const L = [], H = 0.95, W = HALL - H, inn = (u, v) => { const x = X(u, v), z = Z(u, v); return x >= x0 && x < x0 + l && z >= z0 && z < z0 + l; };
  // Le quita a un tramo lo que cae dentro de la vuelta de otra casa y lo guarda
  const add = (u, v, k, m, not) => {
    if (!inn(u, v)) return; const R = about(X(u, v), Z(u, v), HALL * 2 + 1).filter(o => o !== not).map(o => [U(o.x, o.z), V(o.x, o.z)]); if (k === 2) { if (!R.some(([a, b]) => Math.max(Math.abs(a - u), Math.abs(b - v)) < m)) L.push([u - H - 0.6, u + H + 0.6, v - H - 0.6, v + H + 0.6, 2]); return; }
    const c = k ? v : u, t = k ? u : v; let I = [[c - W, c + W]]; for (const o of R) { const a = o[k], b = o[1 - k]; if (Math.abs(b - t) < m) I = I.flatMap(([p, q]) => [[p, Math.min(q, a - m)], [Math.max(p, a + m), q]].filter(([p, q]) => q - p > 0.1)); } for (const [p, q] of I) L.push(k ? [u - H, u + H, p, q, 1] : [p, q, v - H, v + H, 0]);
  };
  const c = U(x0 + l / 2, z0 + l / 2) / CELL, d = V(x0 + l / 2, z0 + l / 2) / CELL, n = Math.ceil(l * S / CELL) + 1; for (let p = Math.floor(c) - n; p <= c + n; p++) for (let q = Math.floor(d) - n; q <= d + n; q++) { const u = p * CELL, v = q * CELL, a = main(p, 4) || main(p - 1, 4), b = main(q, 8) || main(q - 1, 8), m = HALL + 0.4; if (!b) add(u + HALL, v, 0, m); if (!a) add(u, v + HALL, 1, m); if (!a || !b) add(u, v, 2, m); }   // junto a un camino principal no hay callejón: hay césped
  for (let p = Math.floor(c) - n; p <= c + n; p++) for (let q = Math.floor(d) - n; q <= d + n; q++) { const [a, b] = mains(p, q), u = (p + 0.5) * CELL, v = (q + 0.5) * CELL, G = HALFWAY; if ((a || b) && inn(u, v)) { if (a) L.push([u - G, u + G, v - HALL, v + HALL, 1], [u - G - 0.6, u + G + 0.6, v - HALL - 1.6, v - HALL + 1.6, 2]); if (b) L.push([u - HALL, u + HALL, v - G, v + G, 0], [u - HALL - 1.6, u - HALL + 1.6, v - G - 0.6, v + G + 0.6, 2]); if (a && b) L.push([u - G - 0.6, u + G + 0.6, v - G - 0.6, v + G + 0.6, 2]); } }
  for (const [, A] of ROW) for (const o of A) if (Math.abs(o.x - x0 - l / 2) < l && Math.abs(o.z - z0 - l / 2) < l) { const u = U(o.x, o.z), v = V(o.x, o.z); for (const e of [-HALL, HALL]) { add(u, v + e, 0, HALL - 0.3, o); add(u + e, v, 1, HALL - 0.3, o); for (const g of [-HALL, HALL]) add(u + e, v + g, 2, HALL - 0.3, o); } } return L.sort((a, b) => (b[4] === 2) - (a[4] === 2));   // los cruces, debajo: asoman por las esquinas cortadas de las parcelas
}
// Árboles, farolas y bancos a los lados de los caminos principales: [x, z, qué es, hacia dónde mira]
export function* avenue() {
  const c = [CITY.x0, CITY.x1].flatMap(x => [CITY.z0, CITY.z1].map(z => [U(x, z) / CELL, V(x, z) / CELL])), lim = i => [Math.floor(Math.min(...c.map(p => p[i]))), Math.ceil(Math.max(...c.map(p => p[i])))], [p0, p1] = lim(0), [q0, q1] = lim(1), T = HALFWAY + 0.95;
  for (let p = p0; p < p1; p++) for (let q = q0; q < q1; q++) { const [a, b] = mains(p, q); if (!a && !b) continue; const u = (p + 0.5) * CELL, v = (q + 0.5) * CELL; if (a && b) { yield [X(u, v), Z(u, v), 'planta', 0]; continue; }
    for (const e of [-1, 1]) for (const g of [-1, 1]) { const m = g * 1.9, i = a ? u + e * T : u + m, j = a ? v + m : v + e * T, x = X(i, j), z = Z(i, j), k = (a ? q : p) * 2 + (g + 1) / 2 + (e + 1) / 2; if (edge(x, z) < PASEO + 1 || site(x, z).r < 36 || gap(x, z) < 1 || arm(x, z, 2.6) || by(x, z, HALL + 0.9)) continue; const D = a ? [-e, 0] : [0, -e]; yield [x, z, k % 2 ? 'planta' : k % 4 ? 'banco' : 'luz', Math.atan2(X(...D), Z(...D))]; } }
}
// Rectas que separan las manzanas de las calles, las rotondas y el paseo cerca de (x, z): [nx, nz, k], se está dentro si nx·x + nz·z > k
export function hems(x, z, far) {
  const L = [], add = (nx, nz, px, pz) => L.push([nx, nz, nx * px + nz * pz]), o = site(x, z), [a, b] = LANDS[o.i].at, { x0, x1, z0, z1 } = CITY; for (const w of roads) { const n = nearest(x, z, [w]); if (n.w) { const h = mouth(w)(n.s); if (n.d < h + far) add(n.nx, n.nz, x + n.nx * (h - n.d), z + n.nz * (h - n.d)); } }
  if (o.r < 33 + far) { const nx = (x - a) / o.r, nz = (z - b) / o.r; add(nx, nz, a + nx * 33, b + nz * 33); } if (x - x0 < PASEO + far) add(1, 0, x0 + PASEO, 0); if (x1 - x < PASEO + far) add(-1, 0, x1 - PASEO, 0); if (z - z0 < PASEO + far) add(0, 1, 0, z0 + PASEO); if (z1 - z < PASEO + far) add(0, -1, 0, z1 - PASEO); return L;
}
