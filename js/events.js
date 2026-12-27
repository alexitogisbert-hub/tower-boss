// Sorpresas: de una a tres por partida, siempre entre dos oleadas y antes del jefe. Las elige una ruleta: hay buenas,
// súper buenas (pocas veces) y malas (como mucho una por partida), y todas las malas se pueden esquivar.
// En la Torre infinita no salen: allí se comparan metros con los amigos y todos tienen que jugar con lo mismo.
import * as T from '../lib/three.module.min.js';
import { WAVE_LEN, EVENTS, LUCK, FLOORS, MAX_LVL } from './config.js';
import { LANDS } from './lands.js';
import { placeOf } from './places.js';
import { rnd, pick, damp } from './gfx.js';
import { R } from './world.js';
import { audio } from './audio.js';
import { t, num } from './text.js';
import { money, buzz } from './game.js';

let last = '';   // para no repetir la última, ni siquiera de una partida a otra
const KS = Object.keys(EVENTS), room = g => g.load < g.cap || g.sim.f.some(f => f.lvl < MAX_LVL);   // queda algo por construir
// Cuándo tiene sentido cada una; las que no están aquí, siempre
const CAN = {
  dark: g => !(g.land ? LANDS[g.land].th : placeOf(g.zone)).night,   // de noche un apagón ni se notaría
  sale: room, free: room,
  gift: g => g.load < g.cap,
  herd: g => g.n > 1 && !g.k.noWhip,
  boost: g => g.sim.f.filter(f => f.lvl < MAX_LVL).length > 2,
  tax: g => room(g) && g.cash >= g.price('cafe'),   // si no hay en qué gastar, no hay forma de librarse
  quake: g => g.n > 3,
  strike: g => g.n > 1 && !g.k.noWhip,
};
export class Surprise {
  constructor(game) {
    this.g = game; this.dim = 0;
    // Charco de luz que dan los negocios durante el apagón
    this.pool = new T.Mesh(new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color() }, a: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float a;varying vec2 v;void main(){float q=max(0.,1.-length(v));gl_FragColor=vec4(c*q*q*a,1.);}' })); this.pool.visible = false; this.pool.renderOrder = 3; game.scene.add(this.pool); this.c = new T.Color();
  }
  reset() { this.k = this.now = null; this.left = this.spin = 0; this.van = this.gift = null; this.herd = []; this.seen = [];
    // A qué segundos sale cada una. Todas acaban antes del jefe y, en los asaltos, antes de que acabe la ronda
    const n = pick(LUCK.n), w = [1, 2, 3, 4].sort(() => Math.random() - 0.5).slice(0, n); this.plan = this.g.inf ? [] : (n > 1 ? w : [pick([2, 3])]).sort().map(k => WAVE_LEN * k + rnd(3, 6.5));
  }
  get dark() { return this.now === 'dark'; }
  get star() { return this.now === 'star'; }
  get strike() { return this.now === 'strike'; }
  get off() { return EVENTS[this.now]?.off ?? 1; }   // por cuánto se multiplican los precios
  get over() { const out = e => e.dead || e.gone; return this.van ? out(this.van) : this.gift ? this.gift.done || this.gift.fly !== undefined : this.now === 'herd' && this.rows >= EVENTS.herd.rows && this.herd.every(out) || (this.now === 'boost' && !this.rise.length); }

  update(dt) {
    const g = this.g, live = g.state === 'play' && !(g.raid?.rest > 0); if (live && !this.now && !this.spin && g.t >= this.plan[0] && !g.bosses.length) { this.plan.shift(); this.spin = LUCK.spin; this.acc = 0; this.next = null; this.reel = [KS[0], KS[1]]; g.slow(LUCK.slow, LUCK.spin + 0.6); audio.play('gira'); buzz(30); }
    if (this.spin) this.roll(live && !g.bosses.length, dt / g.ts);   // la ruleta va en tiempo real aunque el juego vaya lento
    if (this.now && (!live || (this.left -= dt) <= 0 || this.over)) this.end(live);
    this.act(dt);
    const w = EVENTS[this.now]; if (this.now === 'rain' || this.now === 'jack') for (this.acc += dt * w.n / w.secs; this.acc > 1; this.acc--) { const near = Math.random() < 0.6, a = rnd(Math.PI * 2), d = Math.sqrt(Math.random()) * (near ? 8 : R - 2); let x = Math.cos(a) * d + (near ? g.x : 0), z = Math.sin(a) * d + (near ? g.z : 0); const r = Math.hypot(x, z); if (r > R - 1) { x *= (R - 1) / r; z *= (R - 1) / r; } g.picks.push({ kind: this.now === 'jack' && Math.random() < 0.2 ? 'box' : 'bill', soft: rnd(6), v: this.each, x, y: rnd(12, 17), z, vx: 0, vz: 0, vy: 0, t: -3, ry: rnd(6), fly: 0 }); }
    if (this.now === 'herd') for (this.acc += dt; this.acc > 0 && this.rows < EVENTS.herd.rows; this.acc -= 0.34) this.row();
    if (this.now === 'sale') for (this.acc += dt; this.acc > 0; this.acc -= 1.1) for (const p of g.pads) g.fx.num.add(num('-50 %'), p.x, 4.3, p.z, { c: '#ff5ad0', s: 0.8, life: 1 });
    if (this.gift && !this.gift.down) for (this.acc += dt; this.acc > 0; this.acc -= 0.45) g.fx.ring(this.gift.x, this.gift.z, 2.4, '#ffd21f', 0.6);
    if (this.star && Math.random() < dt * 45) { const a = rnd(Math.PI * 2); g.fx.glow.add({ x: g.x + Math.cos(a) * 0.9, y: rnd(0.2, 1.5), z: g.z + Math.sin(a) * 0.9, vx: -g.vx * 0.2, vy: rnd(1.5, 4), vz: -g.vz * 0.2, c: pick(['#ffd21f', '#fff3a6', '#ff9a2e']), s: rnd(0.14, 0.26), life: rnd(0.3, 0.6), g: 0 }); }
    this.dim = damp(this.dim, this.dark ? 1 : 0, 5, dt); if (this.dim < 0.01) this.dim = 0; const p = this.pool; p.visible = this.dim > 0; if (p.visible) { const f = g.sim.f, u = p.material.uniforms, c = u.c.value.set('#ffd9a0'); for (const o of f) c.lerp(this.c.set(FLOORS[o.k].color), 0.12); p.position.set(g.x, 0.055, g.z); p.scale.setScalar(8 + Math.min(4, f.length * 0.4)); u.a.value = this.dim * (1.15 + 0.06 * Math.sin(g.clock * 13)); }
  }
  // Lo que pasa mientras dura: subir pisos, la cuenta atrás de Hacienda, las sacudidas y los carteles de huelga
  act(dt) {
    const g = this.g, e = EVENTS[this.now]; if (!e) return;
    if (this.now === 'boost') for (this.acc += dt; this.acc > 0 && this.rise.length; this.acc -= 0.16) { const f = this.rise.shift(); if (!g.sim.f.includes(f) || f.lvl >= MAX_LVL) continue; while (f.lvl < MAX_LVL) g.lift(f, g.price(f.k, true)); audio.play('note', this.up++); g.fx.sparks(f.tx, f.cy, f.tz, 10, '#ffe27a', 8, 0.16); g.fx.num.add(t('MÁX'), f.tx + 1.5, f.cy, f.tz, { c: '#7dff8a', s: 1, life: 0.9 }); }
    if (this.now === 'tax' && Math.ceil(this.left) < this.sec) { this.sec = Math.ceil(this.left); audio.play('tick', this.sec < 4 ? 1 : 0); g.fx.num.add(this.sec, g.x, g.car.top + 0.8, g.z, { c: this.sec < 4 ? '#ff5a48' : '#ffffff', s: 1.5, life: 0.85 }); }
    if (this.now === 'quake') { g.shake = Math.max(g.shake, 0.16); for (this.acc += dt; this.acc > 0; this.acc -= e.each) { const a = rnd(Math.PI * 2), v = Math.hypot(g.vx, g.vz); g.sim.kick(Math.cos(a), Math.sin(a), e.kick[0] + e.kick[1] * v, rnd(0.3, 0.8)); g.shake = Math.max(g.shake, 0.36); audio.play('thud'); for (let i = 0; i < 4; i++) { const b = rnd(Math.PI * 2), d = rnd(2, 9); g.fx.smoke(g.x + Math.cos(b) * d, 0.2, g.z + Math.sin(b) * d, 2, '#e8d3ae', 2, 0.5); } for (const q of g.enemies) if (!q.dead && !q.c.big) q.stun = Math.max(q.stun, 0.3); } }
    if (this.strike) for (this.acc += dt; this.acc > 0; this.acc -= 1.4) { const f = pick(g.sim.f); if (f?.tx !== undefined) g.fx.num.add(t('¡Huelga!').toUpperCase(), f.tx + 1.4, f.cy, f.tz, { c: '#ff6a5e', s: 0.7, life: 1.1 }); }
  }
  // La ruleta: nombres al azar cada vez más despacio. Lo que toca se decide al pararse, con la torre que tengas en ese momento
  roll(ok, dt) {
    const g = this.g; if (!ok) { this.spin = 0; g.ui.unluck(); return; } if ((this.spin -= dt) <= 0) { this.spin = 0; this.start(this.next || undefined); return; }
    const stop = this.spin <= LUCK.stop; if (stop ? this.next : (this.acc -= dt) > 0) return; const q = Math.min(1, 1 - (this.spin - LUCK.stop) / (LUCK.spin - LUCK.stop)); this.acc = 0.05 + 0.15 * q * q;
    if (stop) this.next = this.draw(); const k = pick(KS.filter(k => !this.reel.includes(k) && k !== this.next)); this.reel = [k, ...(stop ? [this.next, this.reel.find(k => k !== this.next)] : this.reel)].slice(0, 3); g.ui.reel(this.reel, stop); audio.play('tick', q); buzz(stop ? 25 : 8);
  }
  draw() {
    const g = this.g, r = Math.random(), luck = r < LUCK.oro ? 'oro' : r < LUCK.oro + LUCK.mala && g.zone && !this.seen.some(k => EVENTS[k].luck === 'mala') ? 'mala' : undefined;
    const of = l => KS.filter(k => EVENTS[k].luck === l && k !== last && !this.seen.includes(k) && (CAN[k]?.(g) ?? true)), L = of(luck); return pick(L.length ? L : of().length ? of() : ['rain']);
  }
  start(k = this.draw()) {
    const g = this.g; this.k = this.now = last = k; this.seen.push(k);
    const e = EVENTS[this.k], sum = (e.pay || 0) * g.price('cafe'); this.left = e.secs; this.acc = 0; this.each = sum / e.n; g.ui.hit(k); audio.play('golpe'); audio.play({ oro: 'jack', mala: 'flop' }[e.luck] || 'event'); buzz({ oro: [60, 40, 60, 40, 180], mala: [260] }[e.luck] || [40, 30, 70]);
    const c = { oro: '#ffd21f', mala: '#ff3b30' }[e.luck] || '#37e06f'; for (const r of [5, 9, 14]) g.fx.ring(g.x, g.z, r, c, 0.35 + r * 0.04); g.fx.sparks(g.x, 1, g.z, 24, c, 12, 0.2); g.shake = Math.max(g.shake, 0.4);
    if (e.luck === 'oro') for (let i = 0; i < 3; i++) g.fx.firework(g.x + (i - 1) * 3.4, 6 + (i % 2) * 1.6, g.z - 2, ['#ffd21f', '#ff5ad0', '#7dff8a'][i]);
    if (e.luck === 'mala') { g.hurtF = 1; g.fx.smoke(g.x, 0.4, g.z, 12, '#4a3a44', 6, 0.9); }
    if (e.off !== undefined) g.padT = 0; this.sec = e.secs + 1; this.up = 0; this.rise = k === 'boost' ? g.sim.f.filter(f => f.lvl < MAX_LVL) : []; if (k === 'boost') this.acc = -0.4; if (k === 'quake') this.acc = -e.wait;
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
  // live: ha acabado por sí sola, no porque se haya terminado la partida o la ronda
  end(live) {
    const g = this.g; if (this.now === 'tax' && live) { const v = Math.floor(g.cash * EVENTS.tax.take), y = g.car.top + 0.6; if (v < g.price('cafe') * 0.5) { g.fx.num.add(t('¡TE HAS LIBRADO!'), g.x, y, g.z, { c: '#7dff8a', s: 1, life: 1.6 }); audio.play('heal'); } else { g.cash -= v; g.fx.num.add('-' + money(v), g.x, y, g.z, { c: '#ff5a48', s: 1.4, life: 1.8 }); g.fx.burst(g.x, 1.6, g.z, 14, '#5fd36a', 6, 0.24); g.hurtF = 1; audio.play('deny'); audio.play('crash'); } }
    if (this.star && !(g.raid?.rest > 0)) { const S = g.sim; S.calm = false; S.grace = 0.45; S.hold = 0.8; } this.now = this.van = this.gift = null;
  }
}
