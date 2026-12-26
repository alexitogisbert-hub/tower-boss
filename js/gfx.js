// Utilidades gráficas: constructor de modelos con color por vértice y material de juguete.
import * as T from '../lib/three.module.min.js';

const C = new T.Color(), M = new T.Matrix4(), N = new T.Matrix3(), Q = new T.Quaternion(), E = new T.Euler(), EB = new T.Euler(0, 0, 0, 'YXZ'), P = new T.Vector3(), S = new T.Vector3(), V = new T.Vector3();
const cache = new Map();
const prim = (key, make) => {
  if (!cache.has(key)) { let g = make(); if (g.index) g = g.toNonIndexed(); cache.set(key, g); }
  return cache.get(key);
};

// Caja de aristas redondeadas: solo 44 triángulos. Cada vértice lleva la normal de su cara,
// así el bisel se sombrea como una curva y parece plástico moldeado.
function chamfer(w, h, d, c) {
  const hw = w / 2, hh = h / 2, hd = d / 2, pos = [], nor = [];
  const X = (x, y, z) => [x * hw, y * (hh - c), z * (hd - c), x, 0, 0], Y = (x, y, z) => [x * (hw - c), y * hh, z * (hd - c), 0, y, 0], Z = (x, y, z) => [x * (hw - c), y * (hh - c), z * hd, 0, 0, z];
  const tri = (a, b, e) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2];
    if ((uy * vz - uz * vy) * (a[0] + b[0] + e[0]) + (uz * vx - ux * vz) * (a[1] + b[1] + e[1]) + (ux * vy - uy * vx) * (a[2] + b[2] + e[2]) < 0) [b, e] = [e, b];
    for (const v of [a, b, e]) { pos.push(v[0], v[1], v[2]); nor.push(v[3], v[4], v[5]); }
  };
  const quad = (a, b, e, f) => { tri(a, b, e); tri(a, e, f); };
  for (const s of [-1, 1]) {
    quad(X(s, -1, -1), X(s, 1, -1), X(s, 1, 1), X(s, -1, 1));
    quad(Y(-1, s, -1), Y(1, s, -1), Y(1, s, 1), Y(-1, s, 1));
    quad(Z(-1, -1, s), Z(1, -1, s), Z(1, 1, s), Z(-1, 1, s));
    for (const t of [-1, 1]) {
      quad(X(s, t, -1), X(s, t, 1), Y(s, t, 1), Y(s, t, -1));
      quad(X(s, -1, t), X(s, 1, t), Z(s, 1, t), Z(s, -1, t));
      quad(Y(-1, s, t), Y(1, s, t), Z(1, s, t), Z(-1, s, t));
      for (const u of [-1, 1]) tri(X(s, t, u), Y(s, t, u), Z(s, t, u));
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  return g;
}

const sizeOf = g => { if (!g.userData.size) { g.computeBoundingBox(); g.userData.size = g.boundingBox.getSize(new T.Vector3()); } return g.userData.size; };
// Normales promediadas por posición: hacen falta para que el contorno no se abra en las aristas.
function soft(g) {
  if (g.userData.soft) return g.userData.soft;
  const p = g.attributes.position, n = g.attributes.normal, m = new Map(), key = i => (Math.round(p.getX(i) * 1e3) + 5e4) * 1e10 + (Math.round(p.getY(i) * 1e3) + 5e4) * 1e5 + Math.round(p.getZ(i) * 1e3) + 5e4;
  for (let i = 0; i < p.count; i++) { const k = key(i), v = m.get(k) || m.set(k, new T.Vector3()).get(k); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); }
  for (const v of m.values()) v.normalize();
  const o = []; for (let i = 0; i < p.count; i++) { const v = m.get(key(i)); o.push(v.x, v.y, v.z); }
  return g.userData.soft = new T.Float32BufferAttribute(o, 3);
}

const INK = new T.Color('#2a1a1f'), LC = new T.Color();
// Acumula primitivas en una sola geometría. Opciones por pieza:
// rx ry rz (giro), sx sy sz (escala), glow (0..1 brillo propio), gloss (0..1 reflejo de juguete),
// limb [amplitud, alturaPivote], line (true/false fuerza o quita el contorno; 'only' = solo contorno)
export class B {
  constructor(o = {}) { this.p = []; this.n = []; this.c = []; this.f = []; this.hp = []; this.hn = []; this.hc = []; this.hf = []; this.base = new T.Matrix4(); this.def = {}; this.far = o.far; this.lines = o.far ? false : o.lines ?? true; this.shade = o.shade ?? 1; this.lod = o.lod ?? (o.far ? 0.55 : 1); }   // far: ver 'thin'
  seg(n) { return Math.max(5, Math.round(n * this.lod)); }   // 'lod' baja el detalle de los modelos que se ven pequeños
  at(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0) { this.base.compose(P.set(x, y, z), Q.setFromEuler(EB.set(rx, ry, 0)), S.set(s, s, s)); return this; }
  add(g, color, x = 0, y = 0, z = 0, o = {}) {
    o = { ...this.def, ...o }; if (this.far) return this.thin(g, color, x, y, z, o);
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0)), S.set(o.sx || 1, o.sy || 1, o.sz || 1)).premultiply(this.base);
    N.getNormalMatrix(M);
    C.set(color);
    const gp = g.attributes.position, gn = g.attributes.normal, l = o.limb || [0, 0], n0 = this.p.length;
    let line = o.line; if (line === undefined && this.lines) { const z3 = sizeOf(g), d = [z3.x * (o.sx || 1), z3.y * (o.sy || 1), z3.z * (o.sz || 1)].sort((a, b) => a - b); line = d[0] > 0.075 && d[1] > 0.13; }
    // Transformación a mano: son cientos de miles de vértices al arrancar
    const e = M.elements, m = N.elements, L0 = l[0], L1 = l[1], cnt = gp.count, A = gp.array;
    const place = (P3, N3, nrm, out) => { let lo = 1e9, hi = -1e9; for (let i = 0; i < cnt * 3; i += 3) {
      const x1 = A[i], y1 = A[i + 1], z1 = A[i + 2], a = nrm[i], b = nrm[i + 1], c = nrm[i + 2], Y = e[1] * x1 + e[5] * y1 + e[9] * z1 + e[13]; P3.push(e[0] * x1 + e[4] * y1 + e[8] * z1 + e[12], Y, e[2] * x1 + e[6] * y1 + e[10] * z1 + e[14]);
      const u = m[0] * a + m[3] * b + m[6] * c, v = m[1] * a + m[4] * b + m[7] * c, w = m[2] * a + m[5] * b + m[8] * c, q = 1 / (Math.sqrt(u * u + v * v + w * w) || 1); N3.push(u * q, v * q, w * q); if (Y < lo) lo = Y; if (Y > hi) hi = Y;
    } return [lo, hi]; };
    if (line) {
      LC.copy(C).multiplyScalar(0.2).lerp(INK, 0.55); place(this.hp, this.hn, soft(g).array); for (let i = 0; i < cnt; i++) { this.hc.push(LC.r, LC.g, LC.b); this.hf.push(0, L0, L1); }
      if (line === 'only') return this;
    }
    const [lo, hi] = place(this.p, this.n, gn.array), fx = o.glow || -(o.gloss || 0); for (let i = 0; i < cnt; i++) this.f.push(fx, L0, L1);
    // Degradado pintado: cada pieza se oscurece hacia abajo con un tono violáceo
    const k = (o.glow ? 0.3 : 1) * this.shade, h = Math.max(1e-4, hi - lo);
    for (let i = n0 + 1; i < this.p.length; i += 3) { const t = 1 - (this.p[i] - lo) / h, a = t * t * k; this.c.push(C.r * (1 - 0.3 * a), C.g * (1 - 0.4 * a), C.b * (1 - 0.24 * a)); }
    return this;
  }
  // Pieza para verla solo desde el mapa: a más de cien metros, siempre desde el sur y desde arriba. Cajas sin bisel, nada de contorno, y fuera las caras que dan la espalda a esa cámara y lo que no llegaría a un píxel
  thin(g, color, x, y, z, o) {
    if (o.line === 'only') return this; const z3 = sizeOf(g), a = z3.x * (o.sx || 1), b = z3.y * (o.sy || 1), c = z3.z * (o.sz || 1), hi = Math.max(a, b, c); if (hi < 0.36 || a + b + c - hi - Math.min(a, b, c) < 0.2) return this;
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0)), S.set(o.sx || 1, o.sy || 1, o.sz || 1)).premultiply(this.base); N.getNormalMatrix(M); C.set(color); const e = M.elements, m = N.elements, A = g.attributes.position.array, G = g.attributes.normal.array, box = A.length === 108, n0 = this.p.length, l = o.limb || [0, 0], fx = o.glow || -(o.gloss || 0); let y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < A.length; i += 9) {
      if (box && (Math.abs(G[i]) > 0.5 ? b * c : Math.abs(G[i + 1]) > 0.5 ? a * c : a * b) < 0.13) continue; const u = G[i] + G[i + 3] + G[i + 6], v = G[i + 1] + G[i + 4] + G[i + 7], w = G[i + 2] + G[i + 5] + G[i + 8], nx = m[0] * u + m[3] * v + m[6] * w, ny = m[1] * u + m[4] * v + m[7] * w, nz = m[2] * u + m[5] * v + m[8] * w; if (ny * 0.77 + nz * 0.64 < -0.4 * Math.sqrt(nx * nx + ny * ny + nz * nz)) continue;
      for (let j = i; j < i + 9; j += 3) { const p = A[j], q = A[j + 1], r = A[j + 2], Y = e[1] * p + e[5] * q + e[9] * r + e[13]; this.p.push(e[0] * p + e[4] * q + e[8] * r + e[12], Y, e[2] * p + e[6] * q + e[10] * r + e[14]); if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; const f = G[j], h = G[j + 1], k = G[j + 2], X1 = m[0] * f + m[3] * h + m[6] * k, Y1 = m[1] * f + m[4] * h + m[7] * k, Z1 = m[2] * f + m[5] * h + m[8] * k, s = 1 / (Math.sqrt(X1 * X1 + Y1 * Y1 + Z1 * Z1) || 1); this.n.push(X1 * s, Y1 * s, Z1 * s); this.f.push(fx, l[0], l[1]); }
    }
    const k = (o.glow ? 0.3 : 1) * this.shade, H = Math.max(1e-4, y1 - y0); for (let i = n0 + 1; i < this.p.length; i += 3) { const t = 1 - (this.p[i] - y0) / H, a = t * t * k; this.c.push(C.r * (1 - 0.3 * a), C.g * (1 - 0.4 * a), C.b * (1 - 0.24 * a)); } return this;
  }
  // Los detalles finos (c ≤ 0.02) usan una caja simple de 12 triángulos.
  box(w, h, d, color, x, y, z, o = {}) { if (o.c <= 0.02 || this.far) return this.add(prim('box', () => new T.BoxGeometry(1, 1, 1)), color, x, y, z, { ...o, sx: w, sy: h, sz: d }); return this.add(chamfer(w, h, d, Math.min(o.c ?? 0.04, w * 0.45, h * 0.45, d * 0.45)), color, x, y, z, o); }
  cyl(r1, r2, h, color, x, y, z, o = {}) { const s = this.seg(o.seg || 14); return this.add(prim(`c${r1},${r2},${h},${s}`, () => new T.CylinderGeometry(r1, r2, h, s)), color, x, y, z, o); }
  // Cápsula (brazos, piernas) y perfil torneado (cuerpos, campanas, tazas): pts = [[radio, altura], …]
  cap(r, h, color, x, y, z, o = {}) { const s = this.seg(o.seg || 9); return this.add(prim(`p${r},${h},${s}`, () => new T.CapsuleGeometry(r, h, 3, s)), color, x, y, z, { gloss: 0.35, ...o }); }
  lat(pts, color, x, y, z, o = {}) { const s = this.seg(o.seg || 16); return this.add(prim('l' + s + JSON.stringify(pts), () => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), s)), color, x, y, z, { gloss: 0.35, ...o }); }
  ext(key, make, color, x, y, z, o = {}) { return this.add(prim('e' + key, make), color, x, y, z, o); }
  sph(r, color, x, y, z, o = {}) { const s = this.seg(o.seg || 12); return this.add(prim(`s${r},${s}`, () => new T.SphereGeometry(r, s, Math.ceil(s * 0.7))), color, x, y, z, { gloss: 0.5, ...o }); }
  dome(r, color, x, y, z, o = {}) { const s = this.seg(o.seg || 14); return this.add(prim(`d${r},${s}`, () => new T.SphereGeometry(r, s, 6, 0, Math.PI * 2, 0, Math.PI / 2)), color, x, y, z, { gloss: 0.5, ...o }); }
  cone(r, h, color, x, y, z, o = {}) { const s = this.seg(o.seg || 12); return this.add(prim(`k${r},${h},${s}`, () => new T.ConeGeometry(r, h, s)), color, x, y, z, o); }
  tor(r, t, color, x, y, z, o = {}) { const s = this.seg(o.seg || 18); return this.add(prim(`t${r},${t},${s},${o.arc}`, () => new T.TorusGeometry(r, t, 7, s, o.arc || Math.PI * 2)), color, x, y, z, o); }
  ico(r, color, x, y, z, o = {}) { return this.add(prim(`i${r},${o.det || 0}`, () => new T.IcosahedronGeometry(r, o.det || 0)), color, x, y, z, o); }
  build() {
    const geo = (p, n, c, f) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('aFx', new T.Float32BufferAttribute(f, 3)); return g; };
    const g = geo(this.p, this.n, this.c, this.f); if (this.hp.length) g.userData.hull = geo(this.hp, this.hn, this.hc, this.hf); return g;
  }
}

// Uniformes compartidos por toda la escena
export const shared = { uRim: { value: new T.Color('#ffffff') }, uRimK: { value: 0.3 }, uGlow: { value: 1 }, uLine: { value: 0.03 }, uTime: { value: 0 }, uDance: { value: 1 }, uHouse: { value: 1 }, uThump: { value: 0 }, uWind: { value: new T.Vector2() } };

// Extremidades: [amplitud, altura del pivote]. Con el pivote en negativo no giran: aletean, más cuanto más lejos del cuerpo
const LIMB = `if (aFx.z < 0.) transformed.y += sin(iFx.y) * iFx.z * aFx.y * abs(transformed.x);
        else if (aFx.y != 0.) {
          float a = sin(iFx.y) * iFx.z * aFx.y; float cs = cos(a), sn = sin(a);
          vec2 q = vec2(transformed.y - aFx.z, transformed.z);
          transformed.y = aFx.z + q.x * cs - q.y * sn; transformed.z = q.x * sn + q.y * cs;
        }`;
// Escenario vivo, animado en la tarjeta gráfica sin coste de dibujo. aFx.y = tipo + fase: 1 casa, 2 planta, 3 nube, 4 agua,
// 5 cae, 6 sube (aFx.z = altura del centro), 7 da vueltas a la plaza (aFx.z = aleteo), 8 flota. En los demás, aFx.z = 0-1 ventana que se enciende y se apaga, 1-2 luz que parpadea, 2-3 bandera (distancia al mástil)
const LIVE = `float kd = floor(aFx.y), ph = fract(aFx.y) * 6.2832, hy = max(0., transformed.y);
        if (kd == 1.) {
          if (aFx.z >= 2.) transformed.y += sin(uTime * 7. - aFx.z * 6. + ph) * .3 * (aFx.z - 2.);
          transformed.y += hy * (.016 * uHouse * sin(uTime * 3. + ph) + .07 * uThump * (.7 + .3 * sin(ph * 5.)));
          transformed.xz += hy * (vec2(sin(uTime * 1.3 + ph), cos(uTime * 1.3 + ph)) * .014 * uHouse + uWind * .02);
        } else if (kd == 2.) { float q = pow(hy, 1.5); transformed.xz += q * (vec2(sin(uTime * 1.9 + ph), .7 * cos(uTime * 1.5 + ph)) * .035 * min(uDance, 2.) + uWind * .09); transformed.y += hy * .05 * uThump; }
        else if (kd == 3.) transformed.x += sin(uTime * .12 + ph) * 16.;
        else if (kd == 4.) transformed.y += sin(uTime * 6. + ph) * .08;
        else if (kd == 5. || kd == 6.) { float d = (kd == 5. ? -1. : .5) * (1. + ph * .16); transformed.y += mod(aFx.z + uTime * d, 15.) - aFx.z; transformed.xz += vec2(sin(uTime * .7 + ph * 7.), cos(uTime * .6 + ph * 5.)) * .7 + uWind * 3.; }
        else if (kd == 7.) { float a = uTime * (.07 + ph * .006), c = cos(a), s = sin(a); transformed.xz = vec2(transformed.x * c - transformed.z * s, transformed.x * s + transformed.z * c); transformed.y += sin(uTime * 8. + ph * 3.) * aFx.z + sin(uTime * .8 + ph) * .4; }
        else if (kd == 8.) transformed.y += sin(uTime * 1.1 + ph) * .2;`, LIVEU = 'uniform float uTime, uDance, uHouse, uThump; uniform vec2 uWind;';
const LAMPS = `if (aFx.z > 0. && aFx.z < 2. && (aFx.y < 5. || aFx.y >= 8.)) { float q = fract(aFx.z), on = aFx.z < 1. ? smoothstep(-.06, .06, sin(uTime * (.22 + q * .3) + q * 60.) + .25) : step(0., sin(uTime * 4.4 + q * 6.2832)); vColor.rgb *= mix(vec3(.3, .45, .66), vec3(1.), on); vGlow.x *= mix(.3, 1., on); }`;
// Luz de dibujo animado: la frontera entre luz y sombra es más marcada que en un Lambert normal.
const RAMP = T.ShaderChunk.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float ndl = dot( geometryNormal, directLight.direction ); float dotNL = mix( saturate( ndl ), smoothstep( -.03, .4, ndl ) * .92, .7 );');

// Material de juguete: luz en dos tonos + brillo de vinilo + borde iluminado + destello al golpear + extremidades animadas.
export function toon(instanced = false, live = false) {
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  const u = { uFlash: { value: 0 }, uTint: { value: new T.Color('#ff2a1a') }, uTintK: { value: 0 } };
  m.userData.u = u;
  m.customProgramCacheKey = () => 'toon' + instanced + live;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, shared);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aFx; varying vec2 vGlow; varying vec2 vHit;
        ${instanced ? 'attribute vec4 iFx;' : ''} ${live ? LIVEU : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vGlow = vec2(max(aFx.x, 0.), max(-aFx.x, 0.)); vHit = vec2(0.);
        ${instanced ? `vHit = iFx.xw; ${LIMB}` : ''} ${live ? LIVE + LAMPS : ''}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vGlow; varying vec2 vHit; uniform vec3 uRim, uTint; uniform float uRimK, uGlow, uFlash, uTintK;`)
      .replace('#include <lights_lambert_pars_fragment>', RAMP)
      .replace('#include <opaque_fragment>', `
        vec3 vd = normalize(vViewPosition);
        float rim = pow(1. - clamp(dot(vd, normal), 0., 1.), 2.6);
        outgoingLight += uRim * rim * uRimK;
        #if NUM_DIR_LIGHTS > 0
          outgoingLight += vGlow.y * .42 * smoothstep(.5, .72, pow(saturate(dot(normal, normalize(vd + directionalLights[0].direction))), 26.));
        #endif
        outgoingLight = max(vec3(0.), mix(vec3(dot(outgoingLight, vec3(.3, .55, .15))), outgoingLight, 1.12));
        outgoingLight = mix(outgoingLight, diffuseColor.rgb * (1. + .5 * uGlow), vGlow.x);
        outgoingLight = mix(outgoingLight, uTint, uTintK * .55);
        outgoingLight = vHit.y > 1.5 ? mix(outgoingLight, mix(vec3(.62, .2, .01), vec3(1.15, .72, .1), smoothstep(.0, .55, dot(outgoingLight, vec3(.33)))), .88) : mix(outgoingLight, vec3(.25, .6, 1.), clamp(vHit.y, 0., 1.) * .26);   // dorado o congelado
        outgoingLight = mix(outgoingLight, vec3(1.), clamp(max(uFlash, vHit.x), 0., 1.) * .85);
        #include <opaque_fragment>`);
  };
  return m;
}

// Contorno de tinta: la misma forma, hinchada y vista por dentro. También es la que proyecta sombra, porque pesa menos.
const line = (inst, live = false) => {
  const m = new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide }); m.shadowSide = T.BackSide; m.userData.shared = true; m.customProgramCacheKey = () => 'line' + inst + live;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec3 aFx; uniform float uLine; ${inst ? 'attribute vec4 iFx;' : ''} ${live ? LIVEU : ''}`).replace('#include <begin_vertex>', `vec3 transformed = position + normal * uLine; ${inst ? LIMB : ''} ${live ? LIVE : ''}`);
  };
  return m;
};
const LINE = [line(false), line(true), line(false, true)];
export const outline = on => { for (const m of LINE) m.visible = on; };   // último recurso en móviles muy lentos

// Malla instanciada con el atributo iFx (destello, fase, amplitud, tinte)
export function instanced(geo, max, shadow = true) {
  const fx = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); fx.setUsage(T.DynamicDrawUsage);
  const make = (src, mat) => { const g = src.clone(); g.setAttribute('iFx', fx); const m = new T.InstancedMesh(g, mat, max); m.frustumCulled = false; m.receiveShadow = false; return m; };
  const m = make(geo, toon(true)), hull = geo.userData.hull; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.count = 0; m.userData.fx = fx; m.castShadow = shadow && !hull;
  if (hull) { const h = make(hull, LINE[1]); h.instanceMatrix = m.instanceMatrix; h.castShadow = shadow; Object.defineProperty(h, 'count', { get: () => m.count, set() {} }); m.add(h); }
  return m;
}

export function mesh(geo, shadow = true, mat = toon(), live = false) {
  const m = new T.Mesh(geo, mat), hull = geo.userData.hull; m.receiveShadow = true; m.castShadow = shadow && !hull;
  if (hull) { const h = new T.Mesh(hull, LINE[live ? 2 : 0]); h.castShadow = shadow; m.add(h); m.userData.line = h; }
  return m;
}
export const alive = (geo, shadow) => mesh(geo, shadow, toon(false, true), true);   // malla del escenario con animación propia
export function setGeo(m, geo) { m.geometry = geo; if (m.userData.line && geo.userData.hull) m.userData.line.geometry = geo.userData.hull; }

export function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); draw(x, w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = opts.aniso || 4;
  t.userData = { c, x, draw }; return t;
}
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.random() * a.length | 0];
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export function angDamp(a, b, k, dt) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * (1 - Math.exp(-k * dt)); }
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
