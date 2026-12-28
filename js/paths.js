// El suelo entre las casas de tu ciudad: césped con caminos que serpentean, se juntan, rodean las casas y se abren al llegar a la acera o al paseo. En cada barrio, de lo suyo: tierra en la selva, arena en la playa, nieve pisada en la sierra. De un barrio a otro se pasa poco a poco.
// Cada manzana lleva un dibujo muy pequeño que no guarda colores sino metros: lo que le falta a cada punto para llegar al borde del camino. Con eso el borde sale curvo y nítido de cerca y de lejos.
import * as T from '../lib/three.module.min.js';
import { canvasTex, rng, clamp } from './gfx.js';
import { LANDS } from './lands.js';
import { mood, trails, plots, roads, coast, mouth, inland, edge, AVE, CITY } from './streets.js';

// [césped, bordillo, camino, 0 losas de piedra … 1 tierra suelta], por sitios
const LOOK = [['#8fcc68', '#fff6e6', '#f3e2c6', 0], ['#4d9a45', '#86754a', '#c79458', 1], ['#c5652f', '#9a5b34', '#efb983', 1], ['#f6d592', '#fff3d6', '#d9a86c', 0.7], ['#ffffff', '#c9d8ea', '#a7b9d4', 0.8], ['#8d9ea6', '#ffc928', '#dbe2e5', 0], ['#74c978', '#ff8fb8', '#fff0cf', 0.2], ['#33276e', '#5ff2ff', '#8d7dd6', 0], ['#5fb08c', '#fff1d6', '#efe4d8', 0], ['#7b81a0', '#5ff2ff', '#c9cde0', 0.5]].map(L => [...L.slice(0, 3).map(c => new T.Color(c)), L[3]]);
const LONG = 7.2, STEP = 0.6, PAD = 4, KERB = 0.16;   // lo que mide el dibujo de la hierba y las piedras antes de repetirse · metros por punto · puntos de más alrededor

/* ---- Hierba, piedras y tierra, en grises: el color lo pone cada barrio ---- */
let grain = null;
function* weave() {
  if (grain) return grain; const n = 256, r = rng(515), K = 8, SX = new Float32Array(K * K), SY = new Float32Array(K * K), ID = new Float32Array(K * K), D = new Uint8Array(n * n * 4), g = canvasTex(n, n, x => { x.fillStyle = '#f2f2f2'; x.fillRect(0, 0, n, n); x.lineCap = 'round'; for (let i = 0; i < 120; i++) { const a = r() * n, b = r() * n; x.strokeStyle = i % 3 ? '#cbcbcb' : '#ffffff'; x.lineWidth = 1.6; for (const X of [a - n, a, a + n]) for (const y of [b - n, b, b + n]) { x.beginPath(); for (const q of [-3, 0, 3]) { x.moveTo(X + q * 0.5, y); x.lineTo(X + q * 1.5, y - 4.5 - i % 3); } x.stroke(); } } }), G = g.image.getContext('2d').getImageData(0, 0, n, n).data; g.dispose();
  for (let i = 0; i < K * K; i++) { SX[i] = 0.12 + r() * 0.76; SY[i] = 0.12 + r() * 0.76; ID[i] = r(); } yield;
  const lump = k => { const L = new Float32Array(k * k).map(() => r()), q = (i, j) => L[(j === k ? 0 : j) * k + (i === k ? 0 : i)]; return (x, y) => { const a = x * k, b = y * k, i = a | 0, j = b | 0, u = a - i, v = b - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; }; }, l1 = lump(6), l2 = lump(17), l3 = lump(60);
  for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) {
    const x = i / n, y = j / n, l = l2(x, y), a = x * K + (l - 0.5) * 0.35, b = y * K + (l2(y, x) - 0.5) * 0.35, p = Math.floor(a), q = Math.floor(b); let m = 9, m2 = 9, id = 0; for (let d = q - 1; d <= q + 1; d++) for (let c = p - 1; c <= p + 1; c++) { const e = (d + K & K - 1) * K + (c + K & K - 1), u = a - c - SX[e], v = b - d - SY[e], h = u * u + v * v; if (h < m) { m2 = m; m = h; id = ID[e]; } else if (h < m2) m2 = h; }
    const joint = clamp((Math.sqrt(m2) - Math.sqrt(m) - 0.03) / 0.07, 0, 1), k = (j * n + i) * 4; D[k] = G[k]; D[k + 1] = 255 * (0.74 + joint * (0.13 + id * 0.12)); D[k + 2] = 255 * (l1(x, y) * 0.4 + l * 0.35 + l3(x, y) * 0.25); D[k + 3] = 255; } if (j % 12 === 11) yield; }
  grain = new T.DataTexture(D, n, n); grain.wrapS = grain.wrapT = T.RepeatWrapping; grain.magFilter = T.LinearFilter; grain.minFilter = T.LinearMipmapLinearFilter; grain.generateMipmaps = true; grain.anisotropy = 8; grain.needsUpdate = true; return grain;
}
function skin(map) {
  const m = new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false });
  m.onBeforeCompile = s => { s.uniforms.grain = { value: grain };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 lawn, kerb; attribute vec4 way; attribute vec2 spot; varying vec3 vLawn, vKerb; varying vec4 vWay; varying vec2 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLawn = lawn; vKerb = kerb; vWay = way; vSpot = spot;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D grain; varying vec3 vLawn, vKerb; varying vec4 vWay; varying vec2 vSpot;').replace('#include <map_fragment>', `
      vec2 far = texture2D(map, vMapUv).rg * 4.0 - 2.0; vec3 g = texture2D(grain, vSpot / ${LONG.toFixed(1)}).rgb; vec2 px = fwidth(vSpot); float w = max(0.012, (px.x + px.y) * 0.4), d = far.x + vWay.a * (g.b - 0.5) * 0.5;
      float grass = smoothstep(-w, w, d), rim = grass * (1.0 - smoothstep(${KERB} - w, ${KERB} + w, d)) * (1.0 - vWay.a * 0.45);
      vec3 road = vWay.rgb * mix(g.g, 0.8 + g.b * 0.34, vWay.a) * (1.0 - 0.17 * smoothstep(-0.4, 0.0, d)), turf = vLawn * g.r * (0.86 + 0.14 * smoothstep(${KERB}, 0.7, d));
      diffuseColor.rgb = mix(mix(road, turf, grass), vKerb, rim); diffuseColor.a *= smoothstep(-w, w, far.y);`); };
  m.customProgramCacheKey = () => 'suelo'; return m;
}

/* ---- Una manzana ---- */
export function* pave(x0, z0, side) {
  const { x0: a, x1: b, z0: c, z1: d } = CITY; if (x0 > b + 14 || x0 + side < a - 14 || z0 > d + 14 || z0 + side < c - 14) return null; yield* weave();
  const N = Math.round(side / STEP) + 1, M = N + PAD * 2, X0 = x0 - PAD * STEP, Z0 = z0 - PAD * STEP, grid = v => new Float32Array(M * M).fill(v), small = grid(9), big = grid(9), street = grid(9), shore = grid(99);
  // Apunta en 'to' lo que hay de cada punto a una línea de medio ancho w0 → w1, si queda a menos de 'reach'. end: acaba en seco, sin redondear
  const line = (to, [ax, az], [bx, bz], w0, w1, reach, sign, end) => {
    const R = Math.max(w0, w1) + reach, i0 = Math.max(0, Math.ceil((Math.min(ax, bx) - R - X0) / STEP)), i1 = Math.min(M - 1, (Math.max(ax, bx) + R - X0) / STEP), j0 = Math.max(0, Math.ceil((Math.min(az, bz) - R - Z0) / STEP)), j1 = Math.min(M - 1, (Math.max(az, bz) + R - Z0) / STEP), ux = bx - ax, uz = bz - az, q = ux * ux + uz * uz || 1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X0 + i * STEP - ax, z = Z0 + j * STEP - az, t = clamp((x * ux + z * uz) / q, 0, 1), e = x - ux * t, f = z - uz * t, k = j * M + i; let l = Math.sqrt(e * e + f * f) - w0 - (w1 - w0) * t; if (end) { const o = (x * ux + z * uz) / q, m = Math.sqrt(q); l = Math.max(Math.abs(x * uz - z * ux) / m - w0, -o * m, (o - 1) * m); } if (sign) { if (l < Math.abs(to[k])) to[k] = z * ux - x * uz >= 0 ? l : -l; } else if (l < to[k]) to[k] = l; }
  };
  const { L, hubs } = trails(x0, z0, side); for (const [P, w, main] of L) for (let i = 1; i < P.length; i++) line(main ? big : small, P[i - 1], P[i], w, w, 2.6); yield;
  for (const w of roads) { const [p, q, r, s] = w.box; if (x0 > q || x0 + side < p || z0 > s || z0 + side < r) continue; const h = mouth(w); for (let i = 1; i < w.P.length; i++) { const n = w.wall === AVE || w.L[i] - w.L[i - 1] < 2.5 ? 1 : 3, on = k => [0, 1].map(j => w.P[i - 1][j] + (w.P[i][j] - w.P[i - 1][j]) * k), m = k => h(w.L[i - 1] + (w.L[i] - w.L[i - 1]) * k); for (let k = 0; k < n; k++) line(street, on(k / n), on((k + 1) / n), m(k / n), m((k + 1) / n), 6, false, w.wall === AVE && k === 0 && (i === 1 || i === w.P.length - 1)); } yield; }
  if (edge(x0 + side / 2, z0 + side / 2) < side * 0.75 + 18) for (let i = 1; i < coast.P.length; i++) { const [p, q] = coast.P[i]; if (p > x0 - 20 && p < x0 + side + 20 && q > z0 - 20 && q < z0 + side + 20) line(shore, coast.P[i - 1], coast.P[i], 0, 0, 14, true); }
  yield; let F = grid(0), any = false; const homes = plots(x0 - 6, z0 - 6, side + 12).filter(o => !o.k), rings = LANDS.map(l => l.at).filter(([x, z]) => Math.hypot(x - x0 - side / 2, z - z0 - side / 2) < 72); yield;
  for (let j = 0; j < M; j++) { const z = Z0 + j * STEP; for (let i = 0; i < M; i++) {
    const x = X0 + i * STEP, k = j * M + i; let v = street[k]; for (const [a, b] of rings) v = Math.min(v, Math.sqrt((x - a) * (x - a) + (z - b) * (z - b)) - 33); const e = shore[k] > 90 ? edge(x, z) > 0 ? 99 : -99 : shore[k]; street[k] = Math.min(v, e - 0.25); if (street[k] < -2.6) { F[k] = -2.6; continue; } if (street[k] > 0) any = true;
    const p = e > 20 ? 99 : e - inland(x, z), m = Math.min(v, p), open = m > 9 ? 0 : Math.exp(-Math.max(0, m) / 2.1); let f = Math.min(small[k] - 0.5 * open, big[k] - 1.5 * open); for (const [a, b] of hubs) { const l = Math.sqrt((x - a) * (x - a) + (z - b) * (z - b)); if (l < 9) f = Math.max(Math.min(f, l - 4.3), 1.75 - l); } F[k] = Math.min(f, m); } if (j % 20 === 19) yield; }
  if (!any) return null; yield;
  for (const o of homes) { const i0 = Math.max(0, Math.ceil((o.x - 6 - X0) / STEP)), i1 = Math.min(M - 1, (o.x + 6 - X0) / STEP), j0 = Math.max(0, Math.ceil((o.z - 6 - Z0) / STEP)), j1 = Math.min(M - 1, (o.z + 6 - Z0) / STEP); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X0 + i * STEP - o.x, z = Z0 + j * STEP - o.z, k = j * M + i; F[k] = Math.max(F[k], Math.min(street[k], 3.5 - Math.max(Math.abs(x - z), Math.abs(x + z)) * Math.SQRT1_2)); } } yield;
  // Un poco de desenfoque: redondea las esquinas y funde los cruces
  { let O = new Float32Array(M * M); for (let n = 0; n < 3; n++) { for (const d of [1, M]) { O.set(F); for (let k = M; k < M * M - M; k++) O[k] = (F[k - d] + F[k] * 2 + F[k + d]) / 4; [F, O] = [O, F]; } yield; } }
  const D = new Uint8Array(N * N * 2); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (j + PAD) * M + i + PAD, o = (j * N + i) * 2; D[o] = clamp(F[k] / 4 + 0.5, 0, 1) * 255; D[o + 1] = clamp(street[k] / 4 + 0.5, 0, 1) * 255; }
  const map = new T.DataTexture(D, N, N, T.RGFormat); map.unpackAlignment = 1; map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true; yield;
  // El color, en una malla de tres metros: la frontera entre dos barrios se mete y se sale
  const n = 12, A = { position: [3], normal: [3], uv: [2], lawn: [3], kerb: [3], way: [4], spot: [2] }, I = [], C = new T.Color(); for (const k in A) A[k].push([]);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = x0 + side * i / n, z = z0 + side * j / n, m = mood(x + 5 * Math.sin(z * 0.21) + 3 * Math.sin(z * 0.47 + x * 0.2), z + 5 * Math.sin(x * 0.19 + 1) + 3 * Math.sin(x * 0.43 - z * 0.17)), t = clamp(m.t * 1.9 - 0.12, 0, 1), k = t * t * (3 - 2 * t), a = LOOK[0], b = LOOK[m.i], mix = q => { C.copy(a[q]).lerp(b[q], k); return [C.r, C.g, C.b]; };
    A.position[1].push(x, 0, z); A.normal[1].push(0, 1, 0); A.uv[1].push((i / n * (N - 1) + 0.5) / N, (j / n * (N - 1) + 0.5) / N); A.lawn[1].push(...mix(0)); A.kerb[1].push(...mix(1)); A.way[1].push(...mix(2), a[3] + (b[3] - a[3]) * k); A.spot[1].push(side * i / n, side * j / n); if (i < n && j < n) { const o = j * (n + 1) + i, p = o + n + 1; I.push(o, p, o + 1, o + 1, p, p + 1); } if (j % 4 === 3 && i === n) yield; }
  const g = new T.BufferGeometry(); for (const k in A) g.setAttribute(k, new T.Float32BufferAttribute(A[k][1], A[k][0])); g.setIndex(I); const m = new T.Mesh(g, skin(map)); m.renderOrder = -80; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
}
