// Las calles de tu ciudad: asfalto, aceras, casas y coches aparcados entre un sitio y otro. Se montan por manzanas mientras caminas y, según te acercas a un sitio, se van volviendo selva, nieve o feria.
import * as T from '../lib/three.module.min.js';
import { B, mesh, toon, canvasTex, rng, clamp } from './gfx.js';
import { PLACES, STREET, building } from './places.js';
import { Signs } from './signs.js';
import { park } from './city.js';
import { LANDS } from './lands.js';
import { paintTile, paintRoad, paintZebra, paintMask, TILE, LANE, REACH } from './ground.js';
import { ways, dead, cross, coast, sea, inland, joints, spot, cut, nearest, site, mood, mouth, plots, avenue, roof, survey, edge, AVE, ROAD, WIDE, CITY, PASEO } from './streets.js';
import { pave } from './paths.js';
import { foot } from './solid.js';

export const SIDE = 36;   // lado de una manzana
const PI = Math.PI, hyp = Math.hypot, BARRIO = PLACES[0], CIUDAD = BARRIO.kit, kits = LANDS.map(l => ({ ...CIUDAD, ...l.th.kit })), idOf = th => th.id ?? PLACES.indexOf(th);
const AUTOS = ['auto:#ffcf1f', 'auto:#ff3b30', 'auto:#4f7dff', 'auto:#36c26e', 'auto:#ffffff', 'auto:#8a5cff', 'ice', 'auto:#ff7ab0'];

/* ---- Suelo ---- */
const lam = o => new T.MeshLambertMaterial({ transparent: true, depthWrite: false, ...o });
const flat = (P, U, I, mat, order, C) => { const g = new T.BufferGeometry(), at = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n)); at('position', P, 3); at('normal', P.map((_, i) => i % 3 === 1 ? 1 : 0), 3); at('uv', U, 2); if (C) at('color', C, 4); g.setIndex(I); const m = new T.Mesh(g, mat); m.renderOrder = order; m.receiveShadow = true; m.matrixAutoUpdate = false; return m; };
// Cinta que sigue una calle de s0 a s1. al: transparencia en cada punto
function ribbon(o, w, s0, s1, half, al, step = 3.5) {
  const n = Math.max(1, Math.ceil((s1 - s0) / step)), k0 = o.P.length / 3; for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, p = spot(w, s), h = typeof half === 'function' ? half(s) : half; for (const e of [-1, 0, 1]) { o.P.push(p.x - p.tz * e * h, 0, p.z + p.tx * e * h); o.U.push(0.5 + e * 0.5, o.fit ? i / n : s / LANE); if (o.C) o.C.push(1, 1, 1, al(p.x, p.z)); } }
  for (let i = 0; i < n; i++) for (const e of [0, 1]) { const a = k0 + i * 3 + e, b = a + 3; o.I.push(a, a + 1, b, a + 1, b + 1, b); }
}
const strip = () => ({ P: [], U: [], I: [] });
// Franja que sigue a la calle w entre las alturas z0 y z1, de l0 a l1 metros de su eje. Sus puntas van paralelas a la travesía: aunque la calle cruce torcida, todo casa con las aceras. turn: las rayas, a lo largo de la travesía
function band(o, w, z0, z1, l0, l1, turn, n = 1) {
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, p = cut(w, z0 + (z1 - z0) * a), q = cut(w, z0 + (z1 - z0) * b), u = Math.abs(p.tz), v = Math.abs(q.tz), k = o.P.length / 3; o.P.push(p.x + l0 / u, 0, p.z, p.x + l1 / u, 0, p.z, q.x + l1 / v, 0, q.z, q.x + l0 / v, 0, q.z); o.U.push(...(turn === 2 ? [0.04, 0.5, 0.04, 0.5, 0.04, 0.5, 0.04, 0.5] : turn ? [a, 0, a, 1, b, 1, b, 0] : [0, a, 1, a, 1, b, 0, b])); o.I.push(k, k + 3, k + 2, k, k + 2, k + 1); }
}
// Todo el asfalto de la ciudad. Las casas y lo demás van por manzanas
export function streets() {
  const g = new T.Group(), A = strip(), X = strip(), Z = strip(); for (const w of dead) ribbon(A, w, 0, w.len, AVE); for (const w of ways) ribbon(A, w, -1, w.len + 1, mouth(w), null, 2.5); for (const w of cross) ribbon(A, w, 0, w.len, AVE, null, 10);
  // Cruces: el asfalto corta la acera de la travesía y un paso de cebra la continúa; otros dos, a los lados de la calle, cruzan la travesía, cada uno con su línea de detención
  for (const { w, c: { z }, end } of joints) {
    if (end) { band(X, w, z + WIDE - 0.3, z + AVE + 0.1, -WIDE, WIDE); band(Z, w, z + 5.9, z + 8.2, -5.2, 5.2); continue; }
    band(X, w, z - AVE - 0.1, z + AVE + 0.1, -ROAD, ROAD, 0, 6); band(X, w, z - 5.3, z + 5.3, -8, 8); for (const e of [-1, 1]) { band(Z, w, z + e * 7.05 - 1.15, z + e * 7.05 + 1.15, 0.2 - ROAD, ROAD - 0.2); const l = [e * 4.5, e * 6.7].sort((a, b) => a - b), q = [e * 7.4, e * 7.8].sort((a, b) => a - b); band(Z, w, z - 5.25, z + 5.25, ...l, 1); band(Z, w, z + (e < 0 ? 0.35 : -5), z + (e < 0 ? 5 : -0.35), ...q, 2); }
  }
  g.add(flat(A.P, A.U, A.I, lam({ map: paintRoad(BARRIO) }), -190), flat(X.P, X.U, X.I, lam({ color: BARRIO.road }), -189), flat(Z.P, Z.U, Z.I, lam({ map: paintZebra(BARRIO) }), -188));
  return g;
}
// Suelo de toda la isla y, siguiendo la costa, el muro del muelle con su remate y su espuma
export function paving() {
  const P = coast.P, n = P.length - 1, g = new T.Group(), f = new T.ShapeGeometry(new T.Shape(P.slice(0, n).map(([x, z]) => new T.Vector2(x, -z)))).rotateX(-PI / 2).translate(0, -0.03, 0), p = f.attributes.position; for (let i = 0; i < p.count; i++) f.attributes.uv.setXY(i, p.getX(i) / TILE, -p.getZ(i) / TILE);
  const m = new T.Mesh(f, new T.MeshLambertMaterial({ map: paintTile({ ...BARRIO, out: '#f0dcba' }) })); m.receiveShadow = true; g.add(m); const V = [], N = [], C = [], I = [], c = new T.Color();
  for (const [a, y0, b, y1, col] of [[0.45, 0.07, -0.25, 0.07, '#fff3e2'], [-0.25, 0.07, -0.25, -1.7, '#b9a48c'], [-0.25, SEA + 0.05, -1.15, SEA + 0.04, '#c9eef6']]) { c.set(col); const k = V.length / 3; P.forEach(([x, z], i) => { const q = P[(i + 1) % n], o = P[(i - 1 + n) % n], l = hyp(q[0] - o[0], q[1] - o[1]), nx = (o[1] - q[1]) / l, nz = (q[0] - o[0]) / l; for (const [d, y] of [[a, y0], [b, y1]]) { V.push(x + nx * d, y, z + nz * d); y0 > 0 && y1 < 0 ? N.push(-nx, 0, -nz) : N.push(0, 1, 0); C.push(c.r, c.g, c.b); } if (i < n) { const o = k + i * 2; I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }); }
  const e = new T.BufferGeometry(); for (const [k, L] of [['position', V], ['normal', N], ['color', C]]) e.setAttribute(k, new T.Float32BufferAttribute(L, 3)); e.setIndex(I); g.add(new T.Mesh(e, new T.MeshLambertMaterial({ vertexColors: true }))); return g;
}
// El mar que rodea la ciudad: una lámina que va contigo, con las olas clavadas a su sitio y meciéndose
const SEA = -1.3; export function water() {
  const E = 260, tex = canvasTex(256, 256, x => { const r = rng(77); x.fillStyle = '#e9e9e9'; x.fillRect(0, 0, 256, 256); x.lineCap = 'round'; for (let i = 0; i < 34; i++) { const X = r() * 256, Y = r() * 256, l = 7 + r() * 13; x.strokeStyle = i % 3 ? '#ffffff' : '#d3d3d3'; x.lineWidth = 2.5; for (const a of [-256, 0, 256]) for (const c of [-256, 0, 256]) { x.beginPath(); x.moveTo(X + a - l, Y + c); x.quadraticCurveTo(X + a, Y + c - 6, X + a + l, Y + c); x.stroke(); } } }); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(E / 8, E / 8);
  const m = new T.Mesh(new T.PlaneGeometry(E * 2, E * 2).rotateX(-PI / 2), new T.MeshLambertMaterial({ map: tex })); m.position.y = SEA; m.frustumCulled = false; m.userData.go = (x, z, t) => { m.position.set(Math.round(x / 16) * 16, SEA, Math.round(z / 16) * 16); tex.offset.set(Math.sin(t * 0.5) * 0.06, t * 0.02 % 1); }; return m;
}
// El suelo de un sitio se come el de la ciudad: manchas cada vez más juntas y, al final, su propio camino
export function* mantle(i) {
  const l = LANDS[i], th = l.th, [X, Z] = l.at, n = 10, P = [], U = [], V = [], I = [], C = [], tex = paintTile(th); yield; const mask = paintMask(60 + i, (x, z) => { const o = nearest(x + X, z + Z); return o.w ? o.d - o.w.wall : 99; }, (x, z, r) => edge(x + X, z + Z) > r + 1); mask.channel = 1; yield;
  for (let j = 0; j <= n; j++) for (let k = 0; k <= n; k++) { const x = clamp((k / n - 0.5) * REACH, CITY.x0 - X, CITY.x1 - X), z = clamp((j / n - 0.5) * REACH, CITY.z0 - Z, CITY.z1 - Z); P.push(x, 0, z); U.push((x + X) / TILE, -(z + Z) / TILE); V.push(x / REACH + 0.5, 0.5 - z / REACH); if (j < n && k < n) { const a = j * (n + 1) + k, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
  const m = flat(P, U, I, lam({ map: tex, alphaMap: mask }), -150); m.geometry.setAttribute('uv1', new T.Float32BufferAttribute(V, 2));
  yield; const o = { ...strip(), C }, al = (x, z) => clamp((mood(x, z).t - 0.3) / 0.45, 0, 1); for (const w of ways) if (w.a === i) ribbon(o, w, -1, 48, mouth(w), al, 2.5); else if (w.b === i) ribbon(o, w, w.len - 48, w.len + 1, mouth(w), al, 2.5);
  const r = flat(o.P, o.U, o.I, lam({ map: paintRoad(th), vertexColors: true }), -140, C); r.position.set(-X, 0, -Z); r.updateMatrix(); const g = new T.Group(); g.add(m, r); return g;
}

/* ---- Aceras: farolas, árboles, bancos y coches aparcados. Se reparte una vez ---- */
let fur = null;
export function furnish() {
  if (fur) return; survey(); fur = new Map(); const put = o => { const k = Math.floor(o.x / SIDE) + ',' + Math.floor(o.z / SIDE); fur.has(k) ? fur.get(k).push(o) : fur.set(k, [o]); }, free = (w, s, m) => joints.every(j => j.w !== w || Math.abs(j.s - s) > m), side = (p, e, d) => ({ x: p.x - p.tz * e * d, z: p.z + p.tx * e * d, ry: Math.atan2(p.tz * e, -p.tx * e) });
  for (const w of ways) { const r = rng(4200 + w.id * 131);
    for (const e of [-1, 1]) {
      for (let s = e > 0 ? 9 : 5, n = 0; s < w.len - 9; s += 6 + r() * 2.6, n++) { const q = r(), seed = r() * 1e6 | 0; if (free(w, s, 10.6)) put({ ...side(spot(w, s), e, 5.5), k: n % 3 === 0 ? 'luz' : q < 0.55 ? 'planta' : 'trasto', seed }); }
      for (let s = e > 0 ? 13 : 23; s < w.len - 17; s += 20 + (r() - 0.5) * 3) { const q = r(), p = spot(w, s), o = side(p, e, 3.15); if (r() < 0.2) continue;   // a un lado y al otro, nunca enfrente: siempre queda paso
        if (!free(w, s, 14)) continue; put({ ...o, k: 'coche', ry: Math.atan2(-p.tx * e, -p.tz * e), q, seed: r() * 1e6 | 0 }); }
      for (let s = 4; s < w.len - 4; s += 1.6) { const p = spot(w, s), t = mood(p.x, p.z).t; if (r() < t * 0.75 && free(w, s, 9)) put({ ...side(p, e, 4.4 + r() * 2.2), k: 'mata', seed: r() * 1e6 | 0 }); }
    } }
  for (const w of [...cross, ...dead]) { const r = rng(5200 + w.P[0][1] | 0); for (const e of [-1, 1]) for (let s = 6, n = 0; s < w.len - 3; s += 8 + r() * 3, n++) { const o = side(spot(w, s), e, 7.3), q = r(); if (nearest(o.x, o.z, ways).d > 8.4 && site(o.x, o.z).r > 36 && [...cross, ...dead].every(c => c === w || nearest(o.x, o.z, [c]).d > AVE + 1)) put({ ...o, k: n % 3 === 0 ? 'luz' : q < 0.6 ? 'planta' : 'trasto', seed: r() * 1e6 | 0 }); } }
  for (const w of [...cross, ...dead.slice(0, 2)]) for (const [s, m] of w.z ? [[0, -0.8], [w.len, 0.8]] : [[w.len, 0.8]]) { const p = spot(w, s); for (let i = -2; i <= 2; i++) put({ x: p.x + p.tx * m - p.tz * i * 2.1, z: p.z + p.tz * m + p.tx * i * 2.1, k: 'bolardo', seed: 1 }); }   // donde una avenida acaba en el paseo, los coches no pasan
  { const r = rng(6400); for (let s = 5, n = 0; s < coast.len - 4; s += 7 + r() * 2, n++) { const p = spot(coast, s), q = side(p, 1, 1.35), b = inland(q.x, q.z), seed = r() * 1e6 | 0; if (n % 2) put({ ...side(p, 1, b + 0.7), k: r() < 0.6 ? 'trasto' : 'planta', sit: true, seed }); else put({ ...q, k: 'luz', seed }); const o = side(p, 1, b + 3 + r() * 5); if (edge(o.x, o.z) < PASEO - 1.5 && sea(o.x, o.z).d > b + 2) put({ ...o, k: 'planta', seed: seed + 1 }); } }   // el paseo: farolas junto al agua, bancos que la miran y árboles en los salientes
  { const r = rng(7300); for (const [x, z, k, ry] of avenue()) put({ x, z, ry, k: k === 'banco' ? 'trasto' : k, sit: k === 'banco', seed: r() * 1e6 | 0 }); }
}

/* ---- Una manzana ---- */
const MAT = toon(false, true); MAT.userData.shared = true; let sheets = {}, blot = null;
const sheet = zi => { if (!sheets[zi]) { sheets[zi] = Signs.sheet(zi, rng(700 + zi)); sheets[zi].userData.shared = true; } return sheets[zi]; };
export const forget = () => { for (const k in sheets) { sheets[k].map.dispose(); sheets[k].dispose(); } sheets = {}; };
const blobs = S => { blot ||= Object.assign(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(64, 64, x => { const g = x.createRadialGradient(32, 32, 10, 32, 32, 32); g.addColorStop(0, 'rgba(40,18,40,.42)'); g.addColorStop(1, 'rgba(40,18,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }) }), { userData: { shared: true } }); const P = [], U = [], I = []; S.forEach(([x, z, r, a = r], i) => { P.push(x - r, 0.012, z - a, x + r, 0.012, z - a, x + r, 0.012, z + a, x - r, 0.012, z + a); U.push(0, 1, 1, 1, 1, 0, 0, 0); I.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); }); const m = flat(P, U, I, blot, -50); m.receiveShadow = false; return m; };
// Se va montando a trozos: cada 'yield' es un buen momento para dejarlo y seguir en el siguiente fotograma
// far: versión ligera para el mapa, con una cuarta parte de los triángulos
export function* block(p, q, far) {
  const g = new T.Group(), b = new B({ lines: false, far }), near = new B({ far }), spots = [], live = [], S = {}, seed = p * 911 + q * 37, signs = zi => S[zi] ||= new Signs(zi, rng(seed + zi)), solids = [], hard = (x, z, a, top, go) => { const i = b.p.length, j = near.p.length; go(); solids.push(...foot(b, i, x, z, a, top), ...foot(near, j, x, z, a, top)); };   // hard: dibuja algo y apunta lo que ocupa
  const lots = plots(p * SIDE, q * SIDE, SIDE), soil = yield* pave(p * SIDE, q * SIDE, SIDE); if (soil) g.add(soil); yield;
  for (const o of lots) {
    const { x, z } = o, r = rng(o.seed), r2 = rng(o.seed + 77), m = mood(x, z), t = m.t, l = LANDS[m.i], K = kits[m.i], own = m.i && r() < clamp((t - 0.16) / 0.66, 0, 0.9);
    const H = roof(x, z), first = o.d < 12; if (o.k || H < 4.2) { if (o.d < 1.7 || r() > 0.8) continue; const k = Math.min(1.5, 0.9 + r() * 0.6, roof(x, z, 1.4) / 3.2); if (k < 0.4) continue; const T1 = m.i && r() < t * 1.3; hard(x, z, PI / 4, 0.9, () => (T1 ? K : CIUDAD).planta(near, x, z, k, r2, false, T1 ? l.th : BARRIO)); spots.push([x, z, 1.9 * k]); yield; continue; }
    const c = { b, near, g, r, r2, spots, chim: [], live, x, z, dist: 45 };
    if (own && l.casas) { const k = l.casas[r() * 9 % l.casas.length | 0]; const a = PI / 4 + r(); hard(x, z, a, 1.7, () => { near.at(x, 0, z, a, 1.25); K.solidos[k](near); near.at(); }); spots.push([x, z, 3]); for (let i = 0; i < 3; i++) { const a = r() * 6.3, X = x + Math.cos(a) * 3.4, Y = z + Math.sin(a) * 2.6; if (roof(X, Y, 1.4) > 5) { hard(X, Y, PI / 4, 0.9, () => K.planta(near, X, Y, 0.9 + r() * 0.5, r2, false, l.th)); spots.push([X, Y, 1.7]); } } }
    else if (own && H > 9.5) { const th = l.th, tall = th.tall || BARRIO.tall; hard(x, z, PI / 4, 1.7, () => K.casa({ ...c, th, signs: signs(idOf(th)), h: Math.min(H - 2.9, tall[0] + r() * tall[1]) })); }
    else { const w = 5.4 + r() * 1.2, d = 5.4 + r() * 1.2, h = clamp(4.4 + r() * 5 + (first ? 0 : 1.5), 3.2, Math.max(3.2, H - 2.6)), beat = 1 + rng(o.seed + 77)() * 0.99; hard(x, z, PI / 4, 1.7, () => building(b, BARRIO, x, z, w, h, d, r, r2, c.chim, first ? signs(0) : null)); if (t > 0.05 && K.toque && r() < 0.25 + t * 2) K.toque(b, x, z, w, h, d, r, t, beat); }
    yield;
  }
  for (const o of fur.get(p + ',' + q) || []) {
    const r = rng(o.seed), r2 = rng(o.seed + 9), m = mood(o.x, o.z), own = m.i && r() < m.t * 1.15, K = own ? kits[m.i] : CIUDAD, th = own ? LANDS[m.i].th : BARRIO, { x, z, k } = o, low = roof(x, z, 1.2);
    if (k === 'luz') { if (low < 3) continue; hard(x, z, PI / 4, 0.9, () => K.farola(near, x, z, th)); spots.push([x, z, 0.8]); }
    else if (k === 'planta') { const s = Math.min(1.15, 0.8 + r() * 0.35, low / 3); if (s < 0.4) continue; hard(x, z, PI / 4, 0.9, () => K.planta(near, x, z, s, r2, false, th)); spots.push([x, z, 1.7 * s]); }
    else if (k === 'bolardo') { hard(x, z, 0, 1.7, () => { near.at(x, 0, z); near.cyl(0.2, 0.26, 0.95, '#4a4152', 0, 0.48, 0, { seg: 10 }); near.cyl(0.22, 0.22, 0.14, '#ffd21f', 0, 0.72, 0, { seg: 10, line: false }); near.sph(0.23, '#4a4152', 0, 0.98, 0, { seg: 10 }); }); spots.push([x, z, 0.6]); }
    else if (k === 'mata') { const s = 0.26 + r() * 0.2; kits[m.i].planta(near, x, z, s, () => 0.45 + r2() * 0.55, true, LANDS[m.i].th); spots.push([x, z, 1.6 * s]); }
    else if (k === 'trasto') { const L = o.sit ? [STREET.banco] : own && K.trastos || Object.values(STREET); hard(x, z, o.ry, 1.7, () => { near.at(x, 0, z, o.ry); L[r() * L.length | 0](near, r2, th.night); }); spots.push([x, z, 1.5]); }
    else { const F = own && K.flota ? K.flota[0].filter(a => !/bus|carro|dilig|camion|limu/.test(a)) : AUTOS, L = F.length ? F : AUTOS; hard(x, z, o.ry, 1.7, () => { near.at(x, 0, z, o.ry); park(near, L[o.q * L.length | 0]); }); const s = Math.abs(Math.sin(o.ry)); spots.push([x, z, 1.5 + s * 1.1, 2.6 - s * 1.1]); }
    near.at(); yield;
  }
  // Barandilla del muelle
  if (edge((p + 0.5) * SIDE, (q + 0.5) * SIDE) < SIDE) { const P = coast.P; let n = 0; for (let i = 1; i < P.length; i++) { const [x, z] = P[i - 1], [a, c] = P[i], X = (x + a) / 2, Z = (z + c) / 2, l = hyp(a - x, c - z) / 2; if (Math.floor(X / SIDE) !== p || Math.floor(Z / SIDE) !== q) continue; near.at(X, 0, Z, Math.atan2(z - c, a - x)); near.box(l * 2 + 0.1, 0.18, 0.24, '#fff3e2', 0, 1.02, 0, { c: 0.03 }); near.box(l * 2, 0.1, 0.1, '#2f8f9c', 0, 0.6, 0, { c: 0, line: false }); near.cyl(0.11, 0.13, 1, '#2f8f9c', -l, 0.5, 0, { seg: 8 }); near.sph(0.17, '#ffc93d', -l, 1.16, 0, { seg: 8 }); if (++n % 8 === 0) yield; } near.at(); }
  if (far) for (const k of ['p', 'n', 'c', 'f']) { b[k] = b[k].concat(near[k]); near[k] = []; }
  for (const o of [b, near]) if (o.p.length) { const m = mesh(o.build(), false, MAT, true); m.receiveShadow = false; m.matrixAutoUpdate = false; g.add(m); yield; }
  for (const zi in S) if (S[zi].p.length) { g.add(S[zi].build(sheet(zi))); yield; } if (spots.length) g.add(blobs(spots)); for (const f of live) f(0, 0); return { g, live, solids, far: !!far };
}
