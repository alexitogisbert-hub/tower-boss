// Celebración al vencer al jefe: cámara lenta, los pisos se iluminan uno a uno, cae la corona y hay fuegos artificiales.
import * as T from '../lib/three.module.min.js';
import { mesh, rnd, pick, clamp } from './gfx.js';
import { crownGeo } from './models.js';
import { audio } from './audio.js';
import { t as tr } from './text.js';
import { LANDS } from './lands.js';

const PI = Math.PI, COL = ['#ff3b30', '#ffd21f', '#27e0d0', '#ff5ad0', '#ffffff'], T0 = 1.25, CROWN = 0.5;

export class Party {
  constructor(game) {
    this.g = game; this.crown = mesh(crownGeo()); this.crown.visible = false; game.scene.add(this.crown);
    // rayos de cartel que giran en el suelo
    const p = new T.PlaneGeometry(2, 2); p.rotateX(-PI / 2);
    this.rays = new T.Mesh(p, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float t,a;varying vec2 v;void main(){float r=length(v);if(r>1.)discard;float s=step(.5,fract(atan(v.y,v.x)/6.28318*12.+t*.6));gl_FragColor=vec4(mix(vec3(1.,.42,.03),vec3(1.,.86,.2),s),a*(1.-r*r)*mix(.55,.95,s));\n#include <colorspace_fragment>\n}` }));
    this.rays.renderOrder = 3; this.rays.position.y = 0.05; this.rays.visible = false; game.scene.add(this.rays); this.reset();
  }
  reset() { this.crown.visible = this.rays.visible = false; this.i = 0; this.fw = []; this.fwT = 0; this.conf = 0; this.landed = false; this.end = 9; if (this.g.sim) this.g.sim.calm = false; }
  start(e) {
    const g = this.g; this.reset(); g.state = 'won'; g.endT = 0; g.slow(0.2, 1.05); g.zoom = 0.8; g.shake = 0.8; e.vy = 14; g.sim.whip = null; g.hazards.reset();
    g.fx.boom(e.x, 1, e.z, 5, '#ffd21f'); g.fx.ring(e.x, e.z, 13, '#ffd21f', 0.9); g.fx.ring(e.x, e.z, 8, '#ffffff', 0.6); audio.play('boom'); audio.play('win'); audio.music(3);
    for (const o of g.enemies) if (!o.dead) { o.hp = 0; g.kill(o, { dx: o.x - e.x, dz: o.z - e.z, k: 10 }); } g.shots = g.shots.filter(s => !s.foe);
    for (const f of g.loose) if (f.fly === undefined) { f.fly = 0; f.y = f.m.position.y; f.m.material.userData.u.uFlash.value = 0; g.stats.saved++; }   // nadie pierde un piso por ganar
    g.sim.calm = true; g.ui.boss(false); g.ui.hush(); g.ui.shout(tr('¡VICTORIA!'), 'win');
  }
  skip() { if (this.g.endT > 1) this.end = Math.min(this.end, this.g.endT); }
  hop() { const t = this.g.endT; return t < T0 ? 0 : Math.abs(Math.sin((t - T0) * 6.2)) * 0.42; }
  // Corona y rayos van con el tiempo real; las partículas, con el del juego.
  update(rdt) {
    const g = this.g, t = g.endT, f = g.sim.f, n = f.length, step = Math.min(0.17, 1.5 / Math.max(1, n)), t1 = T0 + n * step + 0.25;
    this.rays.visible = true; this.rays.position.x = g.x; this.rays.position.z = g.z; this.rays.scale.setScalar(4 + 9 * clamp(t / 1.4, 0, 1)); this.rays.material.uniforms.t.value = t; this.rays.material.uniforms.a.value = clamp(t / 0.9, 0, 1) * 0.8;
    while (this.i < n && t > T0 + this.i * step) { const o = f[this.i], s = this.i % 2 ? 1 : -1; o.sq = 0.26; o.sqD = 0; o.m.material.userData.u.uFlash.value = 1; g.fx.num.add('$' + Math.round(o.value), o.tx + s * 1.7, o.cy, o.tz + 0.5, { s: 0.8, life: 1.2, up: 0.5, c: '#ffd21f' }); g.fx.sparks(o.tx, o.cy, o.tz, 8, pick(COL), 7, 0.15); audio.play('note', this.i); this.i++; }
    if (t > t1) {
      const q = clamp((t - t1) / CROWN, 0, 1), p = g.tip(), c = this.crown; c.visible = true; c.position.set(p[0], p[1] + 13 * (1 - q * q), p[2]); if (n) c.quaternion.copy(f[n - 1].m.quaternion); else c.rotation.set(0, t * 2, 0);
      const k = clamp((t - t1 - CROWN) / 0.3, 0, 1), sq = q >= 1 ? Math.sin(k * PI) * 0.28 : 0; c.scale.set(1.3 + sq * 0.6, 1.3 - sq, 1.3 + sq * 0.6);
      if (q >= 1 && !this.landed) { this.landed = true; this.end = Math.min(this.end, t + 2.3); g.shake = 0.55; g.stop = 0.05; audio.play('land'); audio.play('crown'); g.fx.ring(g.x, g.z, 9, '#ffd21f', 0.7); g.fx.sparks(p[0], p[1] + 0.3, p[2], 26, '#ffe27a', 11, 0.2); g.fx.smoke(p[0], p[1] + 0.2, p[2], 8, '#ffffff', 4, 0.6); f.forEach((o, i) => { o.sq = 0.26; o.sqD = (n - 1 - i) * 0.025; }); g.ui.banner(g.land && g.land >= g.save.d.city.z.length ? tr('¡{} es tuya!', tr(LANDS[g.land].th.name)) : g.land ? tr('¡Revancha ganada!') : tr('Nivel {} superado', g.zone + 1), '', 'win'); try { navigator.vibrate?.([40, 40, 40, 40, 140]); } catch { /* no disponible */ } }
    }
    // fuegos artificiales: suben con estela y estallan alrededor de la torre
    const top = g.car.top + n * 0.95; if (t > 0.9 && (this.fwT -= rdt) <= 0) { this.fwT = this.landed ? 0.2 : 0.36; const a = rnd(PI, PI * 2), d = rnd(3.5, 9); this.fw.push({ x: g.x + Math.cos(a) * d, z: g.z + Math.sin(a) * d - 1, y: 0.5, h: rnd(top * 0.6, top + 4) + 1.5, c: pick(COL) }); }
    for (const w of this.fw) { w.y += rdt * (w.h * 1.5 + 6); g.fx.glow.add({ x: w.x, y: w.y, z: w.z, vx: 0, vy: 0, vz: 0, c: '#ffe9a8', s: 0.16, g: 0, life: 0.25 }); if (w.y >= w.h) { w.done = true; g.fx.firework(w.x, w.h, w.z, w.c); audio.play('firework'); } } this.fw = this.fw.filter(w => !w.done);
    // confeti
    if (t > T0) for (this.conf += rdt * (this.landed ? 85 : 30); this.conf > 1; this.conf--) g.fx.bits.add({ x: g.x + rnd(-8, 8), y: top + rnd(3, 6), z: g.z + rnd(-5, 5), vx: rnd(-2, 2), vy: rnd(-2, 0), vz: rnd(-2, 2), c: pick(COL), s: 0.24, flat: 0.25, g: 5, drag: 1.3, life: rnd(1.8, 2.8), bounce: 0.1 });
  }
}
