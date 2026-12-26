// Sorpresas: una por partida, hacia la mitad y entre dos oleadas, para que no todas las partidas suenen igual.
// En la Torre infinita no salen: allí se comparan metros con los amigos y todos tienen que jugar con lo mismo.
import * as T from '../lib/three.module.min.js';
import { WAVE_LEN, EVENTS, FLOORS } from './config.js';
import { LANDS } from './lands.js';
import { placeOf } from './places.js';
import { rnd, pick, damp } from './gfx.js';
import { R } from './world.js';
import { audio } from './audio.js';
import { t } from './text.js';

let last = '';   // para no repetir la de la partida anterior
export class Surprise {
  constructor(game) {
    this.g = game; this.dim = 0;
    // Charco de luz que dan los negocios durante el apagón
    this.pool = new T.Mesh(new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color() }, a: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float a;varying vec2 v;void main(){float q=max(0.,1.-length(v));gl_FragColor=vec4(c*q*q*a,1.);}' })); this.pool.visible = false; this.pool.renderOrder = 3; game.scene.add(this.pool); this.c = new T.Color();
  }
  reset() { this.k = this.now = null; this.left = 0; this.van = null; this.at = this.g.inf ? Infinity : WAVE_LEN * pick([2, 3]) + rnd(4, 8); }
  get dark() { return this.now === 'dark'; }

  update(dt) {
    const g = this.g, live = g.state === 'play' && !(g.raid?.rest > 0); if (live && !this.k && g.t >= this.at && !g.bosses.length) this.start();
    if (this.now && (!live || (this.left -= dt) <= 0 || (this.van && (this.van.dead || this.van.gone)))) this.end();
    if (this.now === 'rain') for (this.acc += dt * EVENTS.rain.n / EVENTS.rain.secs; this.acc > 1; this.acc--) { const near = Math.random() < 0.6, a = rnd(Math.PI * 2), d = Math.sqrt(Math.random()) * (near ? 8 : R - 2); let x = Math.cos(a) * d + (near ? g.x : 0), z = Math.sin(a) * d + (near ? g.z : 0); const r = Math.hypot(x, z); if (r > R - 1) { x *= (R - 1) / r; z *= (R - 1) / r; } g.picks.push({ kind: 'bill', soft: rnd(6), v: this.each, x, y: rnd(12, 17), z, vx: 0, vz: 0, vy: 0, t: -3, ry: rnd(6), fly: 0 }); }
    this.dim = damp(this.dim, this.dark ? 1 : 0, 5, dt); if (this.dim < 0.01) this.dim = 0; const p = this.pool; p.visible = this.dim > 0; if (p.visible) { const f = g.sim.f, u = p.material.uniforms, c = u.c.value.set('#ffd9a0'); for (const o of f) c.lerp(this.c.set(FLOORS[o.k].color), 0.12); p.position.set(g.x, 0.055, g.z); p.scale.setScalar(8 + Math.min(4, f.length * 0.4)); u.a.value = this.dim * (1.15 + 0.06 * Math.sin(g.clock * 13)); }
  }
  start(k) {
    const g = this.g, night = (g.land ? LANDS[g.land].th : placeOf(g.zone)).night, L = Object.keys(EVENTS).filter(q => q !== last && !(q === 'dark' && night)); this.k = this.now = last = k || pick(L);   // de noche un apagón ni se notaría
    const e = EVENTS[this.k], sum = (e.pay || 0) * g.price('cafe'); this.left = e.secs; this.acc = 0; this.each = sum / e.n; g.ui.banner(t(e.name), t(e.sub), 'event'); audio.play('event');
    if (this.k === 'van') { const a = Math.atan2(-g.z, -g.x) + rnd(-0.5, 0.5), b = a + Math.PI + rnd(-0.45, 0.45), v = this.van = g.spawn('van', Math.cos(a) * (R + 2), Math.sin(a) * (R + 2)); v.prize = sum; v.ex = Math.cos(b) * (R + 6); v.ez = Math.sin(b) * (R + 6); v.gold = false; v.spd = v.c.spd * g.k.foe; }
  }
  end() { this.now = null; this.van = null; }
}
