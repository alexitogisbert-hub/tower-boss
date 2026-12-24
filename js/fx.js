// Efectos: partículas, números flotantes, ondas, rayos y estela del latigazo.
import * as T from '../lib/three.module.min.js';
import { rnd } from './gfx.js';

const O = new T.Object3D(), C = new T.Color(), PI = Math.PI;

class Particles {
  constructor(scene, geo, max, glow) {
    this.max = max; this.a = [];
    this.m = new T.InstancedMesh(geo, glow ? new T.MeshBasicMaterial() : new T.MeshLambertMaterial(), max);
    this.m.setColorAt(0, C.set('#fff')); this.m.instanceMatrix.setUsage(T.DynamicDrawUsage); this.m.instanceColor.setUsage(T.DynamicDrawUsage);
    this.m.frustumCulled = false; this.m.count = 0; scene.add(this.m);
  }
  add(p) { if (this.a.length >= this.max) this.a.shift(); p.t = 0; p.g ??= 20; p.drag ??= 0; p.s ??= 0.2; p.life ??= 0.7; p.rx = rnd(6); p.ry = rnd(6); p.c = new T.Color(p.c || '#fff'); p.grow ??= 0; p.bounce ??= 0.4; this.a.push(p); }
  update(dt) {
    let n = 0;
    for (let i = 0; i < this.a.length; i++) {
      const p = this.a[i]; p.t += dt; if (p.t >= p.life) continue;
      p.vy -= p.g * dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < p.s * 0.5 && p.vy < 0 && p.g > 0) { p.y = p.s * 0.5; p.vy *= -p.bounce; p.vx *= 0.7; p.vz *= 0.7; }
      const q = p.t / p.life, s = p.s * (p.grow ? (0.35 + q * p.grow) * (1 - q * q) : Math.min(1, (1 - q) * 2.5));
      O.position.set(p.x, p.y, p.z); if (p.len) { O.rotation.set(0, p.ang, 0); O.scale.set(s * p.len, s * 0.4, s * 0.4); } else { O.rotation.set(p.rx + p.t * 9, p.ry + p.t * 7, 0); O.scale.set(s * (p.flat || 1), s, s); } O.updateMatrix();
      this.m.setMatrixAt(n, O.matrix); this.m.setColorAt(n, p.c); this.a[n++] = p;
    }
    this.a.length = n; this.m.count = n; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true;
  }
}

const GL = '0123456789+-$×.,!¡%KM ABCDEFGHIJKLNOPQRSTUVWXYZÁÉÍÓÚÑ';
class Numbers {
  constructor(scene) {
    const S = 8, cell = 96, cv = document.createElement('canvas'); cv.width = cv.height = S * cell;
    const x = cv.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.font = `60px Bungee, "Arial Black", Impact, sans-serif`; this.w = {}; this.i = {};
    [...GL].forEach((g, i) => { const cx = (i % S + 0.5) * cell, cy = ((i / S | 0) + 0.5) * cell; this.w[g] = g === ' ' ? 0.3 : Math.min(0.92, x.measureText(g).width / cell + 0.03); this.i[g] = i; x.strokeStyle = '#2a1a1f'; x.lineWidth = 15; x.strokeText(g, cx, cy + 4); x.fillStyle = '#fff'; x.fillText(g, cx, cy + 4); });
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    this.max = 420; const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = n => { const a = new T.InstancedBufferAttribute(new Float32Array(this.max * n), n); a.setUsage(T.DynamicDrawUsage); return a; };
    g.setAttribute('aP', this.aP = at(3)); g.setAttribute('aM', this.aM = at(4)); g.setAttribute('aC', this.aC = at(3)); g.instanceCount = 0; this.g = g;
    this.k = { value: 1 };
    const mat = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { m: { value: tex }, k: this.k },
      vertexShader: `attribute vec3 aP,aC;attribute vec4 aM;varying vec2 v;varying vec3 c;varying float al;uniform float k;void main(){float i=aM.w;v=(vec2(mod(i,8.),7.-floor(i/8.))+uv)/8.;c=aC;al=aM.z;vec4 p=viewMatrix*vec4(aP,1.);p.xy+=(position.xy+vec2(aM.x,0.))*aM.y*k;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `uniform sampler2D m;varying vec2 v;varying vec3 c;varying float al;void main(){vec4 t=texture2D(m,v);gl_FragColor=vec4(t.rgb*c,t.a*al);if(gl_FragColor.a<.02)discard;\n#include <colorspace_fragment>\n}` });
    const m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 50; scene.add(m); this.a = [];
  }
  add(text, x, y, z, o = {}) {
    if (this.a.length > 70) this.a.shift();
    const ch = [...String(text).toUpperCase()].filter(c => c in this.i); let w = 0; for (const c of ch) w += this.w[c];
    // Si acaba de salir otro texto en el mismo sitio, este se pone encima
    const s = o.s || 0.7; for (const q of this.a) if (q.t < 0.75 && Math.abs(q.z - z) < 1 && Math.abs(q.x - x) < (q.w * q.s + w * s) * 0.45 && Math.abs(q.y + q.up * q.t * 1.6 - y) < (q.s + s) * 0.42) y = q.y + q.up * q.t * 1.6 + (q.s + s) * 0.46;
    this.a.push({ ch, w, x, y, z, t: 0, s: o.s || 0.7, life: o.life || 0.9, up: o.up ?? 1.6, c: new T.Color(o.c || '#ffd21f'), pop: o.pop ?? 1 });
  }
  update(dt) {
    let n = 0, k = 0;
    for (const p of this.a) {
      p.t += dt; if (p.t >= p.life) continue; this.a[k++] = p;
      const q = p.t / p.life, y = p.y + p.up * (1 - (1 - q) * (1 - q)), pop = 1 + p.pop * Math.max(0, 1 - p.t * 8) * 0.7, s = p.s * pop, al = q > 0.7 ? (1 - q) / 0.3 : 1; let off = -p.w / 2;
      for (const c of p.ch) { const w = this.w[c]; if (n < this.max && c !== ' ') { this.aP.setXYZ(n, p.x, y, p.z); this.aM.setXYZW(n, off + w / 2, s, al, this.i[c]); this.aC.setXYZ(n, p.c.r, p.c.g, p.c.b); n++; } off += w; }
    }
    this.a.length = k; this.g.instanceCount = n; this.aP.needsUpdate = this.aM.needsUpdate = this.aC.needsUpdate = true;
  }
}

export class FX {
  constructor(scene) {
    this.scene = scene;
    this.bits = new Particles(scene, new T.BoxGeometry(1, 1, 1), 380);
    this.puffs = new Particles(scene, new T.IcosahedronGeometry(0.6, 1), 160);
    this.glow = new Particles(scene, new T.BoxGeometry(1, 1, 1), 420, true);
    this.num = new Numbers(scene);
    const rg = new T.RingGeometry(0.8, 1, 48); rg.rotateX(-PI / 2); const dg = new T.CircleGeometry(1, 40); dg.rotateX(-PI / 2);
    this.rings = []; for (let i = 0; i < 18; i++) { const m = new T.Mesh(rg, new T.MeshBasicMaterial({ transparent: true, depthWrite: false })); m.visible = false; m.renderOrder = 5; scene.add(m); this.rings.push({ m, t: 1, life: 1 }); }
    this.marks = []; for (let i = 0; i < 16; i++) { const m = new T.Group(), a = new T.Mesh(dg, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, color: '#ff2a1a', opacity: 0.28 })), b = new T.Mesh(dg, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, color: '#ff2a1a', opacity: 0.45 })); m.add(a, b); m.visible = false; scene.add(m); this.marks.push({ m, b, t: 1, life: 1 }); }
    // aviso de embestida: rectángulo que se rellena
    const pg = new T.PlaneGeometry(1, 1); pg.rotateX(-PI / 2); pg.translate(0, 0, 0.5);
    this.lanes = []; for (let i = 0; i < 6; i++) { const m = new T.Group(), a = new T.Mesh(pg, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, color: '#ff2a1a', opacity: 0.25 })), b = new T.Mesh(pg, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, color: '#ff2a1a', opacity: 0.45 })); b.position.y = 0.01; m.add(a, b); m.visible = false; scene.add(m); this.lanes.push({ m, b, t: 1, life: 1 }); }
    this.boltM = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: '#b8fbff' }), 90); this.boltM.frustumCulled = false; this.boltM.count = 0; scene.add(this.boltM); this.bolts = [];
    // estela del latigazo
    this.tn = 28; this.trail = []; const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(this.tn * 6), 3)); tg.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(this.tn * 8), 4)); const ix = []; for (let i = 0; i < this.tn - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ix);
    this.tm = new T.Mesh(tg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false })); this.tm.frustumCulled = false; this.tm.visible = false; scene.add(this.tm);
  }
  ring(x, z, r, c = '#fff', life = 0.45, y = 0.07) { const o = this.rings.reduce((a, b) => b.t / b.life > a.t / a.life ? b : a); Object.assign(o, { t: 0, life, r }); o.m.position.set(x, y, z); o.m.material.color.set(c); o.m.visible = true; }
  mark(x, z, r, life) { const o = this.marks.find(m => m.t >= m.life) || this.marks[0]; Object.assign(o, { t: 0, life, r }); o.m.position.set(x, 0.05, z); o.m.scale.set(r, 1, r); o.m.visible = true; return o; }
  lane(x, z, ang, len, w, life) { const o = this.lanes.find(m => m.t >= m.life) || this.lanes[0]; Object.assign(o, { t: 0, life }); o.m.position.set(x, 0.05, z); o.m.rotation.y = ang; o.m.scale.set(w, 1, len); o.m.visible = true; return o; }
  burst(x, y, z, n, c, sp = 5, s = 0.2, o = {}) { for (let i = 0; i < n; i++) { const a = rnd(PI * 2), v = rnd(0.4, 1) * sp; this.bits.add({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(0.4, 1.2) * sp, c: Array.isArray(c) ? c[i % c.length] : c, s: s * rnd(0.6, 1.3), life: rnd(0.5, 1), ...o }); } }
  sparks(x, y, z, n, c, sp = 7, s = 0.12) { for (let i = 0; i < n; i++) { const a = rnd(PI * 2), v = rnd(0.4, 1) * sp; this.glow.add({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(0, 1) * sp, c, s: s * rnd(0.6, 1.5), life: rnd(0.2, 0.5), g: 9, drag: 2 }); } }
  smoke(x, y, z, n, c = '#fff', sp = 2.5, s = 0.6) { for (let i = 0; i < n; i++) { const a = rnd(PI * 2); this.puffs.add({ x: x + Math.cos(a) * 0.3, y, z: z + Math.sin(a) * 0.3, vx: Math.cos(a) * rnd(0.4, 1) * sp, vz: Math.sin(a) * rnd(0.4, 1) * sp, vy: rnd(0.3, 1.4), c, s: s * rnd(0.7, 1.3), g: -1, drag: 3, life: rnd(0.35, 0.7), grow: 1.3 }); } }
  boom(x, y, z, r, c = '#ffb01f') { this.ring(x, z, r, c, 0.4); this.smoke(x, y + 0.2, z, 6, '#fff1d0', r * 2, r * 0.45); this.sparks(x, y + 0.3, z, 10, c, r * 3.4, 0.16); }
  firework(x, y, z, c) { for (let i = 0; i < 40; i++) { const u = rnd(-1, 1), a = rnd(PI * 2), q = Math.sqrt(1 - u * u), v = i % 4 ? rnd(8, 10) : rnd(3, 5); this.glow.add({ x, y, z, vx: Math.cos(a) * q * v, vy: u * v + 1, vz: Math.sin(a) * q * v, c: i % 4 ? c : '#ffffff', s: rnd(0.18, 0.32), g: 5, drag: 2, life: rnd(0.7, 1.15) }); } }
  bolt(a, b) { this.bolts.push({ a, b, t: 0, seed: rnd(100) }); if (this.bolts.length > 14) this.bolts.shift(); }
  trailPoint(x, y, z, x2, y2, z2) { this.trail.unshift([x, y, z, x2, y2, z2, 1]); if (this.trail.length > this.tn) this.trail.pop(); }
  update(dt) {
    this.bits.update(dt); this.puffs.update(dt); this.glow.update(dt); this.num.update(dt);
    for (const o of this.rings) if (o.m.visible) { o.t += dt; const q = o.t / o.life; if (q >= 1) { o.m.visible = false; continue; } const s = o.r * (1 - (1 - q) ** 3); o.m.scale.set(s, 1, s); o.m.material.opacity = (1 - q) * 0.85; }
    for (const L of [this.marks, this.lanes]) for (const o of L) if (o.m.visible) { o.t += dt; const q = Math.min(1, o.t / o.life); if (o.t >= o.life) { o.m.visible = false; continue; } if (L === this.marks) o.b.scale.set(q, 1, q); else o.b.scale.set(1, 1, q); }
    let n = 0; const A = new T.Vector3(), Bv = new T.Vector3();
    this.bolts = this.bolts.filter(b => (b.t += dt) < 0.16);
    for (const b of this.bolts) { let px = b.a[0], py = b.a[1], pz = b.a[2]; for (let i = 1; i <= 6 && n < 90; i++) { const q = i / 6, j = i === 6 ? 0 : 0.45, x = b.a[0] + (b.b[0] - b.a[0]) * q + rnd(-j, j), y = b.a[1] + (b.b[1] - b.a[1]) * q + rnd(-j, j), z = b.a[2] + (b.b[2] - b.a[2]) * q + rnd(-j, j); A.set(px, py, pz); Bv.set(x, y, z); O.position.copy(A).lerp(Bv, 0.5); O.lookAt(Bv); const w = 0.13 * (1 - b.t / 0.16) + 0.03; O.scale.set(w, w, A.distanceTo(Bv)); O.updateMatrix(); this.boltM.setMatrixAt(n++, O.matrix); px = x; py = y; pz = z; } }
    O.rotation.set(0, 0, 0); this.boltM.count = n; this.boltM.instanceMatrix.needsUpdate = true;
    // estela
    for (const p of this.trail) p[6] -= dt * 3.4; while (this.trail.length && this.trail[this.trail.length - 1][6] <= 0) this.trail.pop();
    this.tm.visible = this.trail.length > 1;
    if (this.tm.visible) { const p = this.tm.geometry.attributes.position, c = this.tm.geometry.attributes.color; for (let i = 0; i < this.tn; i++) { const q = this.trail[Math.min(i, this.trail.length - 1)]; p.setXYZ(i * 2, q[0], q[1], q[2]); p.setXYZ(i * 2 + 1, q[3], q[4], q[5]); const a = Math.max(0, q[6]) * (i < this.trail.length ? 1 : 0); c.setXYZW(i * 2, 1, 0.09, 0.03, a); c.setXYZW(i * 2 + 1, 1, 0.75, 0.05, a * 0.12); } p.needsUpdate = c.needsUpdate = true; }
  }
  clear() { this.bits.a.length = this.puffs.a.length = this.glow.a.length = this.num.a.length = this.trail.length = 0; this.bolts.length = 0; for (const L of [this.rings, this.marks, this.lanes]) for (const o of L) { o.m.visible = false; o.t = o.life; } }
}
