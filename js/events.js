// Sorpresas: una por partida, hacia la mitad y entre dos oleadas, para que no todas las partidas suenen igual.
// En la Torre infinita no salen: allí se comparan metros con los amigos y todos tienen que jugar con lo mismo.
import * as T from '../lib/three.module.min.js';
import { WAVE_LEN, EVENTS, FLOORS, MAX_LVL } from './config.js';
import { LANDS } from './lands.js';
import { placeOf } from './places.js';
import { rnd, pick, damp } from './gfx.js';
import { R } from './world.js';
import { audio } from './audio.js';
import { t, num } from './text.js';

let last = '';   // para no repetir la de la partida anterior
// Cuándo tiene sentido cada una; las que no están aquí, siempre
const CAN = {
  dark: g => !(g.land ? LANDS[g.land].th : placeOf(g.zone)).night,   // de noche un apagón ni se notaría
  sale: g => g.load < g.cap || g.sim.f.some(f => f.lvl < MAX_LVL),
  gift: g => g.load < g.cap,
  herd: g => g.n > 1 && !g.k.noWhip,
};
export class Surprise {
  constructor(game) {
    this.g = game; this.dim = 0;
    // Charco de luz que dan los negocios durante el apagón
    this.pool = new T.Mesh(new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color() }, a: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float a;varying vec2 v;void main(){float q=max(0.,1.-length(v));gl_FragColor=vec4(c*q*q*a,1.);}' })); this.pool.visible = false; this.pool.renderOrder = 3; game.scene.add(this.pool); this.c = new T.Color();
  }
  reset() { this.k = this.now = null; this.left = 0; this.van = this.gift = null; this.herd = []; this.at = this.g.inf ? Infinity : WAVE_LEN * pick([2, 3]) + rnd(4, 8); }
  get dark() { return this.now === 'dark'; }
  get star() { return this.now === 'star'; }
  get sale() { return this.now === 'sale'; }
  get over() { const out = e => e.dead || e.gone; return this.van ? out(this.van) : this.gift ? this.gift.done || this.gift.fly !== undefined : this.now === 'herd' && this.rows >= EVENTS.herd.rows && this.herd.every(out); }

  update(dt) {
    const g = this.g, live = g.state === 'play' && !(g.raid?.rest > 0); if (live && !this.k && g.t >= this.at && !g.bosses.length) this.start();
    if (this.now && (!live || (this.left -= dt) <= 0 || this.over)) this.end();
    if (this.now === 'rain') for (this.acc += dt * EVENTS.rain.n / EVENTS.rain.secs; this.acc > 1; this.acc--) { const near = Math.random() < 0.6, a = rnd(Math.PI * 2), d = Math.sqrt(Math.random()) * (near ? 8 : R - 2); let x = Math.cos(a) * d + (near ? g.x : 0), z = Math.sin(a) * d + (near ? g.z : 0); const r = Math.hypot(x, z); if (r > R - 1) { x *= (R - 1) / r; z *= (R - 1) / r; } g.picks.push({ kind: 'bill', soft: rnd(6), v: this.each, x, y: rnd(12, 17), z, vx: 0, vz: 0, vy: 0, t: -3, ry: rnd(6), fly: 0 }); }
    if (this.now === 'herd') for (this.acc += dt; this.acc > 0 && this.rows < EVENTS.herd.rows; this.acc -= 0.34) this.row();
    if (this.sale) for (this.acc += dt; this.acc > 0; this.acc -= 1.1) for (const p of g.pads) g.fx.num.add(num('-50 %'), p.x, 4.3, p.z, { c: '#ff5ad0', s: 0.8, life: 1 });
    if (this.gift && !this.gift.down) for (this.acc += dt; this.acc > 0; this.acc -= 0.45) g.fx.ring(this.gift.x, this.gift.z, 2.4, '#ffd21f', 0.6);
    if (this.star && Math.random() < dt * 45) { const a = rnd(Math.PI * 2); g.fx.glow.add({ x: g.x + Math.cos(a) * 0.9, y: rnd(0.2, 1.5), z: g.z + Math.sin(a) * 0.9, vx: -g.vx * 0.2, vy: rnd(1.5, 4), vz: -g.vz * 0.2, c: pick(['#ffd21f', '#fff3a6', '#ff9a2e']), s: rnd(0.14, 0.26), life: rnd(0.3, 0.6), g: 0 }); }
    this.dim = damp(this.dim, this.dark ? 1 : 0, 5, dt); if (this.dim < 0.01) this.dim = 0; const p = this.pool; p.visible = this.dim > 0; if (p.visible) { const f = g.sim.f, u = p.material.uniforms, c = u.c.value.set('#ffd9a0'); for (const o of f) c.lerp(this.c.set(FLOORS[o.k].color), 0.12); p.position.set(g.x, 0.055, g.z); p.scale.setScalar(8 + Math.min(4, f.length * 0.4)); u.a.value = this.dim * (1.15 + 0.06 * Math.sin(g.clock * 13)); }
  }
  start(k) {
    const g = this.g, L = Object.keys(EVENTS).filter(q => q !== last && (CAN[q]?.(g) ?? true)); this.k = this.now = last = k || pick(L);
    const e = EVENTS[this.k], sum = (e.pay || 0) * g.price('cafe'); this.left = e.secs; this.acc = 0; this.each = sum / e.n; g.ui.banner(t(e.name), t(e.sub), 'event'); audio.play('event');
    if (this.k === 'van') { const a = Math.atan2(-g.z, -g.x) + rnd(-0.5, 0.5), b = a + Math.PI + rnd(-0.45, 0.45), v = this.van = g.spawn('van', Math.cos(a) * (R + 2), Math.sin(a) * (R + 2)); v.prize = sum; v.ex = Math.cos(b) * (R + 6); v.ez = Math.sin(b) * (R + 6); v.gold = false; v.spd = v.c.spd * g.k.foe; }
    // Un negocio de los caros que tengas cae del cielo y se queda en el suelo como uno de los tuyos: se coge igual
    if (this.k === 'gift') { const own = Object.keys(FLOORS).filter(q => !FLOORS[q].unlock || g.save.d.biz.includes(q)).sort((a, b) => FLOORS[a].base - FLOORS[b].base), q = pick(own.slice(-3)), [x, z] = g.spot(5, 8.5) || [0, 0], f = this.gift = g.makeFloor(q, 1, g.price(q)); Object.assign(f, { x, z, y: 15, vx: 0, vy: -5, vz: 0, ax: new T.Vector3(0, 1.5, 0), left: e.last, gift: e.last, age: 0, hpL: 2.2, down: false, bn: 0, done: false, fly: undefined }); g.loose.push(f); }
    // La manada sale en filas por un lado y pasa por donde estás
    if (this.k === 'herd') { const a = rnd(Math.PI * 2), x = Math.cos(a) * (R + 2), z = Math.sin(a) * (R + 2), l = Math.hypot(g.x - x, g.z - z) || 1; this.way = [x, z, (g.x - x) / l, (g.z - z) / l]; this.rows = 0; this.herd = []; this.each = sum / e.n / e.rows; }
    if (this.star) { g.sim.calm = true; g.fx.ring(g.x, g.z, 7, '#ffd21f', 0.6); }
  }
  row() {
    const g = this.g, H = EVENTS.herd, [x, z, dx, dz] = this.way; this.rows++;
    for (let i = 0; i < H.n; i++) { const o = (i - (H.n - 1) / 2) * 1.5 + rnd(-0.3, 0.3), e = g.spawn('rival', x - dz * o, z + dx * o); Object.assign(e, { run: true, gold: true, hp: e.c.hp * g.zs.hp * 2, prize: this.each, spd: H.spd * g.k.foe * rnd(0.95, 1.05), ex: e.x + dx * 70, ez: e.z + dz * 70, s: e.c.scale }); this.herd.push(e); }
  }
  end() { if (this.star && !(this.g.raid?.rest > 0)) { const S = this.g.sim; S.calm = false; S.grace = 0.45; S.hold = 0.8; } this.now = this.van = this.gift = null; }
}
