// Peligros del escenario. Cada uno entra a partir de un nivel (WIND_AT y SAFES_AT en config.js).
import { WIND_AT, SAFES_AT } from './config.js';
import { rnd, clamp } from './gfx.js';
import { R } from './world.js';
import { audio } from './audio.js';
import { t } from './text.js';

const PI = Math.PI, WARN = 1.3, BLOW = 2.1, FALL = 0.42;   // segundos: aviso y duración de la ráfaga, caída de la caja

export class Hazards {
  constructor(game) { this.g = game; this.reset(); }
  reset() { this.wind = null; this.windT = 13; this.safes = []; this.safeT = 10; if (this.g.sim) this.g.sim.wind = null; }

  update(dt) {
    const g = this.g, z = g.heat;
    if (g.state === 'play') {
      if (z >= WIND_AT && !this.wind && (this.windT -= dt) <= 0) this.gust();
      if (z >= SAFES_AT && (this.safeT -= dt) <= 0) { this.safeT = (rnd(4.5, 7) - Math.min(2, (z - SAFES_AT) * 0.3)) / g.k.crane; const n = z > SAFES_AT + 2 ? 2 : 1; for (let i = 0; i < n; i++) this.dropSafe(g.x + g.vx * 0.7 + rnd(-2.5, 2.5) * (i + 0.6), g.z + g.vz * 0.7 + rnd(-2.5, 2.5) * (i + 0.6)); }
    } else this.wind = null;
    this.updateWind(dt); this.updateSafes(dt);
  }

  /* ---- Viento: avisa 1,3 s antes y empuja más cuanto más alto está el piso ---- */
  gust() {
    const a = rnd(PI * 2), g = this.g; this.wind = { t: 0, dx: Math.cos(a), dz: Math.sin(a), k: 56 + Math.min(34, (g.heat - WIND_AT) * 4), acc: 0 };
    this.windT = rnd(13, 18) / g.k.gust; audio.play('wind'); g.ui.shout(t('¡VIENTO!'), 'wind');
  }
  updateWind(dt) {
    const w = this.wind, g = this.g; if (!w) { g.sim.wind = null; return; }
    w.t += dt; const q = (w.t - WARN) / BLOW, env = q > 0 && q < 1 ? Math.sin(PI * q) ** 0.7 : 0;
    g.sim.wind = env ? { x: w.dx * w.k * env, z: w.dz * w.k * env } : null; if (env) { g.x += w.dx * env * 1.3 * dt; g.z += w.dz * env * 1.3 * dt; }
    for (w.acc += dt * (env ? 70 : 22); w.acc > 1; w.acc--) { const s = rnd(-11, 11), b = rnd(-14, 6), v = env ? 26 : 13; g.fx.glow.add({ x: g.x + w.dx * b - w.dz * s, y: rnd(0.6, 3 + g.n * 0.95), z: g.z + w.dz * b + w.dx * s, vx: w.dx * v, vy: 0, vz: w.dz * v, c: '#ffffff', s: 0.13, len: env ? 15 : 8, ang: -Math.atan2(w.dz, w.dx), g: 0, life: 0.45 }); }
    if (w.t > WARN + BLOW) this.wind = null;
  }

  /* ---- Cajas fuertes: aplastan a cualquiera y sueltan dinero ---- */
  dropSafe(x, z) { const r = Math.hypot(x, z); if (r > R - 2) { x *= (R - 2) / r; z *= (R - 2) / r; } this.g.fx.mark(x, z, 2.2, 1.35); this.safes.push({ x, z, y: 18, t: 0, ry: rnd(6) }); }
  updateSafes(dt) {
    const g = this.g;
    for (const s of this.safes) {
      s.t += dt; if (!s.hit) { s.y = 18 * clamp((1.35 - s.t) / FALL, 0, 1); if (s.t < 1.35) continue; s.hit = true; s.y = 0;
        const dx = g.x - s.x, dz = g.z - s.z, d = Math.hypot(dx, dz); g.fx.boom(s.x, 0.2, s.z, 2.6, '#ffd21f'); audio.play('crash'); g.shake = Math.max(g.shake, clamp(0.6 - d * 0.04, 0.1, 0.5));
        g.aoe(s.x, s.z, 2.2, 60 * g.zs.hp, { k: 10 }); if (d < 2.5) g.hurt(12, dx, dz, 9, 0.6, true); g.drop(s.x, s.z, 'bill', 3, 14 * g.zs.cash);
      } else if (s.t > 1.9) { s.done = true; g.fx.smoke(s.x, 0.6, s.z, 7, '#ffffff', 3, 1); }
    }
    this.safes = this.safes.filter(s => !s.done);
  }
}
