// Las calles de tu ciudad: asfalto, aceras, casas y coches aparcados entre un sitio y otro. Se montan por manzanas mientras caminas y, según te acercas a un sitio, se van volviendo selva, nieve o feria.
import * as T from '../lib/three.module.min.js';
import { B, mesh, toon, canvasTex, rng, clamp } from './gfx.js';
import { PLACES, STREET, building } from './places.js';
import { Signs } from './signs.js';
import { park } from './city.js';
import { LANDS } from './lands.js';
import { paintTile, paintRoad, paintZebra, paintMask, TILE, LANE, REACH } from './ground.js';
import { ways, dead, cross, joints, spot, nearest, site, mood, plots, roof, seen, survey, WALL, AVE } from './streets.js';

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
// La calle sale de la rotonda con el ancho de una avenida y se estrecha enseguida
const mouth = w => s => { const k = clamp(1 - Math.min(s, w.len - s) / 9, 0, 1); return WALL + (AVE - WALL) * k * k * (3 - 2 * k); };
// Todo el asfalto de la ciudad. Las casas y lo demás van por manzanas
export function streets() {
  const g = new T.Group(), A = strip(), X = strip(), Z = { ...strip(), fit: true }; for (const w of dead) ribbon(A, w, 0, w.len, AVE); for (const w of ways) ribbon(A, w, -1, w.len + 1, mouth(w), null, 2.5); for (const w of cross) ribbon(A, w, 0, w.len, AVE, null, 10);
  for (const j of joints) { ribbon(X, j.w, j.s - 8.8, j.s + 8.8, 4.12); for (const e of [-7.3, 7.3]) ribbon(Z, j.w, j.s + e - 1.3, j.s + e + 1.3, 3.95, null, 3); }
  g.add(flat(A.P, A.U, A.I, lam({ map: paintRoad(BARRIO) }), -190), flat(X.P, X.U, X.I, lam({ color: BARRIO.road }), -189), flat(Z.P, Z.U, Z.I, lam({ map: paintZebra(BARRIO) }), -188));
  return g;
}
// Acera de toda la ciudad: una lámina que va contigo, con el dibujo clavado al suelo
export function paving() {
  const tex = paintTile(BARRIO), E = 156, n = 12, g = new T.PlaneGeometry(E * 2, E * 2, n, n).rotateX(-PI / 2), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / TILE, -p.getZ(i) / TILE);
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: tex })); m.position.y = -0.03; m.receiveShadow = true; m.frustumCulled = false; m.userData.go = (x, z) => m.position.set(Math.round(x / TILE) * TILE, -0.03, Math.round(z / TILE) * TILE); return m;
}
// El suelo de un sitio se come el de la ciudad: manchas cada vez más juntas y, al final, su propio camino
export function* mantle(i) {
  const l = LANDS[i], th = l.th, [X, Z] = l.at, n = 10, P = [], U = [], V = [], I = [], C = [], tex = paintTile(th); yield; const mask = paintMask(60 + i, (x, z) => nearest(x + X, z + Z, ways).d); mask.channel = 1; yield;
  for (let j = 0; j <= n; j++) for (let k = 0; k <= n; k++) { const x = (k / n - 0.5) * REACH, z = (j / n - 0.5) * REACH; P.push(x, 0, z); U.push((x + X) / TILE, -(z + Z) / TILE); V.push(x / REACH + 0.5, 0.5 - z / REACH); if (j < n && k < n) { const a = j * (n + 1) + k, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
  const m = flat(P, U, I, lam({ map: tex, alphaMap: mask }), -150); m.geometry.setAttribute('uv1', new T.Float32BufferAttribute(V, 2));
  yield; const o = { ...strip(), C }, al = (x, z) => clamp((mood(x, z).t - 0.3) / 0.45, 0, 1); for (const w of ways) if (w.a === i) ribbon(o, w, -1, 48, mouth(w), al, 2.5); else if (w.b === i) ribbon(o, w, w.len - 48, w.len + 1, mouth(w), al, 2.5);
  const r = flat(o.P, o.U, o.I, lam({ map: paintRoad(th), vertexColors: true }), -140, C); r.position.set(-X, 0, -Z); r.updateMatrix(); const g = new T.Group(); g.add(m, r); return g;
}

/* ---- Aceras: farolas, árboles, bancos y coches aparcados. Se reparte una vez ---- */
let fur = null; export const solids = [];   // solids: contra qué se choca andando por la calle
export function furnish() {
  if (fur) return; survey(); fur = new Map(); const put = o => { const k = Math.floor(o.x / SIDE) + ',' + Math.floor(o.z / SIDE); fur.has(k) ? fur.get(k).push(o) : fur.set(k, [o]); }, free = (w, s, m) => joints.every(j => j.w !== w || Math.abs(j.s - s) > m), side = (p, e, d) => ({ x: p.x - p.tz * e * d, z: p.z + p.tx * e * d, ry: Math.atan2(p.tz * e, -p.tx * e) });
  for (const w of ways) { const r = rng(4200 + w.id * 131);
    for (const e of [-1, 1]) {
      for (let s = e > 0 ? 9 : 5, n = 0; s < w.len - 9; s += 6 + r() * 2.6, n++) { const q = r(), seed = r() * 1e6 | 0; if (free(w, s, 10.6)) put({ ...side(spot(w, s), e, 5.5), k: n % 3 === 0 ? 'luz' : q < 0.55 ? 'planta' : 'trasto', seed }); }
      for (let s = e > 0 ? 13 : 23; s < w.len - 17; s += 20 + (r() - 0.5) * 3) { const q = r(), p = spot(w, s), o = side(p, e, 3.15); if (r() < 0.2) continue;   // a un lado y al otro, nunca enfrente: siempre queda paso
        if (!free(w, s, 14)) continue; put({ ...o, k: 'coche', ry: Math.atan2(-p.tx * e, -p.tz * e), q, seed: r() * 1e6 | 0 }); for (const d of [-0.95, 0.95]) solids.push({ x: o.x + p.tx * d, z: o.z + p.tz * d, r: 1 }); }
      for (let s = 4; s < w.len - 4; s += 1.6) { const p = spot(w, s), t = mood(p.x, p.z).t; if (r() < t * 0.75 && free(w, s, 9)) put({ ...side(p, e, 4.4 + r() * 2.2), k: 'mata', seed: r() * 1e6 | 0 }); }
    } }
  for (const w of [...cross, ...dead]) { const r = rng(5200 + w.P[0][1] | 0); for (const e of [-1, 1]) for (let s = 6, n = 0; s < w.len - 3; s += 8 + r() * 3, n++) { const o = side(spot(w, s), e, 7.3), q = r(); if (nearest(o.x, o.z, ways).d > 8 && site(o.x, o.z).r > 36 && seen(o.x, o.z)) put({ ...o, k: n % 3 === 0 ? 'luz' : q < 0.6 ? 'planta' : 'trasto', seed: r() * 1e6 | 0 }); } }
}

/* ---- Una manzana ---- */
const MAT = toon(false, true); MAT.userData.shared = true; let sheets = {}, blot = null;
const sheet = zi => { if (!sheets[zi]) { sheets[zi] = Signs.sheet(zi, rng(700 + zi)); sheets[zi].userData.shared = true; } return sheets[zi]; };
export const forget = () => { for (const k in sheets) { sheets[k].map.dispose(); sheets[k].dispose(); } sheets = {}; };
const blobs = S => { blot ||= Object.assign(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(64, 64, x => { const g = x.createRadialGradient(32, 32, 10, 32, 32, 32); g.addColorStop(0, 'rgba(40,18,40,.42)'); g.addColorStop(1, 'rgba(40,18,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }) }), { userData: { shared: true } }); const P = [], U = [], I = []; S.forEach(([x, z, r, a = r], i) => { P.push(x - r, 0.012, z - a, x + r, 0.012, z - a, x + r, 0.012, z + a, x - r, 0.012, z + a); U.push(0, 1, 1, 1, 1, 0, 0, 0); I.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); }); const m = flat(P, U, I, blot, -50); m.receiveShadow = false; return m; };
// Se va montando a trozos: cada 'yield' es un buen momento para dejarlo y seguir en el siguiente fotograma
// far: versión ligera para el mapa, con una cuarta parte de los triángulos
export function* block(p, q, far) {
  const g = new T.Group(), b = new B({ lines: false, far }), near = new B({ far }), spots = [], live = [], S = {}, seed = p * 911 + q * 37, signs = zi => S[zi] ||= new Signs(zi, rng(seed + zi));
  for (const o of plots(p * SIDE, q * SIDE, SIDE)) {
    if (!seen(o.x, o.z)) continue; const { x, z } = o, r = rng(o.seed), r2 = rng(o.seed + 77), m = mood(x, z), t = m.t, l = LANDS[m.i], K = kits[m.i], own = m.i && r() < clamp((t - 0.16) / 0.66, 0, 0.9);
    const H = roof(x, z), first = o.d < 12; if (o.k || H < 4.2) { if (o.d < 1.7 || r() > 0.8) continue; const k = Math.min(1.5, 0.9 + r() * 0.6, roof(x, z, 1.4) / 3.2); if (k < 0.4) continue; const T1 = m.i && r() < t * 1.3; (T1 ? K : CIUDAD).planta(near, x, z, k, r2, false, T1 ? l.th : BARRIO); spots.push([x, z, 1.9 * k]); yield; continue; }
    const c = { b, near, g, r, r2, spots, chim: [], live, x, z, dist: first ? 45 : 60 };
    if (own && l.casas) { const k = l.casas[r() * 9 % l.casas.length | 0]; near.at(x, 0, z, PI / 4 + r(), 1.25); K.solidos[k](near); near.at(); spots.push([x, z, 3]); for (let i = 0; i < 3; i++) { const a = r() * 6.3, X = x + Math.cos(a) * 3.4, Y = z + Math.sin(a) * 2.6; if (roof(X, Y, 1.4) > 5) { K.planta(near, X, Y, 0.9 + r() * 0.5, r2, false, l.th); spots.push([X, Y, 1.7]); } } }
    else if (own && H > 9.5) { const th = l.th, tall = th.tall || BARRIO.tall; K.casa({ ...c, th, signs: signs(idOf(th)), h: Math.min(H - 2.9, tall[0] + r() * tall[1]) }); }
    else { const w = 5.6 + r() * 1.4, d = 5.6 + r() * 1.4, h = clamp(4.4 + r() * 5 + (first ? 0 : 1.5), 3.2, Math.max(3.2, H - 2.6)), beat = 1 + rng(o.seed + 77)() * 0.99; building(b, BARRIO, x, z, w, h, d, r, r2, c.chim, first ? signs(0) : null); if (t > 0.05 && K.toque && r() < 0.25 + t * 2) K.toque(b, x, z, w, h, d, r, t, beat); }
    yield;
  }
  for (const o of fur.get(p + ',' + q) || []) {
    const r = rng(o.seed), r2 = rng(o.seed + 9), m = mood(o.x, o.z), own = m.i && r() < m.t * 1.15, K = own ? kits[m.i] : CIUDAD, th = own ? LANDS[m.i].th : BARRIO, { x, z, k } = o, low = roof(x, z, 1.2);
    if (k === 'luz') { if (low < 3) continue; K.farola(near, x, z, th); spots.push([x, z, 0.8]); }
    else if (k === 'planta') { const s = Math.min(1.15, 0.8 + r() * 0.35, low / 3); if (s < 0.4) continue; K.planta(near, x, z, s, r2, false, th); spots.push([x, z, 1.7 * s]); }
    else if (k === 'mata') { const s = 0.26 + r() * 0.2; kits[m.i].planta(near, x, z, s, () => 0.45 + r2() * 0.55, true, LANDS[m.i].th); spots.push([x, z, 1.6 * s]); }
    else if (k === 'trasto') { const L = own && K.trastos || Object.values(STREET); near.at(x, 0, z, o.ry); L[r() * L.length | 0](near, r2, th.night); spots.push([x, z, 1.5]); }
    else { const F = own && K.flota ? K.flota[0].filter(a => !/bus|carro|dilig|camion|limu/.test(a)) : AUTOS, L = F.length ? F : AUTOS; near.at(x, 0, z, o.ry); park(near, L[o.q * L.length | 0]); const s = Math.abs(Math.sin(o.ry)); spots.push([x, z, 1.5 + s * 1.1, 2.6 - s * 1.1]); }
    near.at(); yield;
  }
  if (far) for (const k of ['p', 'n', 'c', 'f']) { b[k] = b[k].concat(near[k]); near[k] = []; }
  for (const o of [b, near]) if (o.p.length) { const m = mesh(o.build(), false, MAT, true); m.receiveShadow = false; m.matrixAutoUpdate = false; g.add(m); yield; }
  for (const zi in S) if (S[zi].p.length) { g.add(S[zi].build(sheet(zi))); yield; } if (spots.length) g.add(blobs(spots)); for (const f of live) f(0, 0); return { g, live, far: !!far };
}
