// Física de la torre. Sin dependencias gráficas: se puede probar en Node (tools/physics.mjs).
//
// Cada piso es un oscilador amortiguado que persigue al piso de abajo. La base es el jugador.
// Como cada piso arrastra al siguiente, el balanceo se amplifica hacia arriba: cuanto más alta
// la torre, más latiga la punta. Un piso se suelta cuando su desplazamiento respecto al de abajo
// supera el límite de apoyo, igual que un bloque cuyo centro de masas sale de la base.

export const FLOOR_H = 0.95;            // altura de un piso
const SUB = 1 / 120;                    // paso fijo de simulación

export const PHYS = {
  w0: 19,            // rigidez con la torre vacía (rad/s)
  mass: 0.075,       // cuánto ablanda la torre cada piso (más masa, misma rigidez)
  zeta: 0.20,        // amortiguación entre pisos
  zetaBase: 0.31,    // amortiguación respecto al portador: evita que la cascada resuene sin fin
  soft: 0.35,        // pérdida de rigidez cerca del límite
  lean: 0.40,        // desplazamiento máximo de un piso sobre el de abajo
  taper: 0.45,       // los pisos bajos están mejor anclados: se sueltan antes los de arriba
  massPerSteel: 0.068, // fracción de masa que compensa cada nivel de Cimientos de Acero
  leanPerSteel: 0.04,
};

export class TowerSim {
  constructor() {
    this.f = [];            // pisos: {x,z,vx,vz,rx,rz,...}
    this.steel = 0;
    this.firm = 1;          // aguante: con 2, el mismo empujón la dobla la mitad
    this.taper = PHYS.taper;
    this.whip = null;       // latigazo en curso
    this.calm = false;      // al ganar la torre se endereza sola
    this.wind = null;       // ráfaga {x,z}: aceleración sobre la punta
    this.tension = 0;       // 0..1+, el piso más comprometido
    this.acc = 0;
    this.grace = 0;         // margen extra temporal
    this.hold = 0;          // cuánto más allá del límite aguanta sin soltarse: al cargar el latigazo y justo después
    this.guard = 1;         // parte de cada golpe que llega a la torre
  }
  get n() { return this.f.length; }
  omega() {
    const m = PHYS.mass * (1 - PHYS.massPerSteel * this.steel);
    return PHYS.w0 * Math.sqrt(this.firm / (1 + m * this.f.length));
  }
  limit() {
    return PHYS.lean * (1 + PHYS.leanPerSteel * this.steel) * (1 + this.grace);
  }
  push(o, bx, bz, bvx, bvz) {
    const p = this.f[this.f.length - 1];
    o.x = p ? p.x : bx; o.z = p ? p.z : bz;
    o.vx = p ? p.vx : bvx; o.vz = p ? p.vz : bvz;
    o.rx = o.rz = 0; o.t = 0;
    this.f.push(o);
    return o;
  }
  // Golpe a la altura 'at' (0 = base, 1 = punta): empuja ese piso y todos los de encima,
  // así que la junta que sufre es justo la del piso golpeado.
  kick(dx, dz, power, at = 0.7) {
    const j = Math.min(this.f.length - 1, Math.floor(at * this.f.length)); power *= this.guard / Math.sqrt(this.firm);
    for (let i = Math.max(0, j); i < this.f.length; i++) {
      this.f[i].vx += dx * power; this.f[i].vz += dz * power;
    }
  }
  // Por dónde va el barrido: algo más de una vuelta entera
  whipA(w = this.whip) { return w.a + w.dir * Math.min(1, w.t / w.sweep) * Math.PI * 2.4; }
  startWhip(angle, dir) { this.whip = { t: 0, dur: 1.05, sweep: 0.62, a: angle, dir }; }

  // Devuelve el índice desde el que se rompe la torre, o -1.
  step(dt, bx, bz, bvx, bvz) {
    this.acc = Math.min(this.acc + dt, 0.1);
    this.grace = Math.max(0, this.grace - dt * 0.9); this.hold = Math.max(0, this.hold - dt * 1.2);
    let broke = -1;
    const steps = Math.floor(this.acc / SUB);
    this.acc -= steps * SUB;
    // La base se interpola hacia su posición final para no inyectar saltos.
    const sx = bx - bvx * steps * SUB, sz = bz - bvz * steps * SUB;
    for (let s = 1; s <= steps && broke < 0; s++) {
      broke = this.sub(sx + bvx * s * SUB, sz + bvz * s * SUB, bvx, bvz);
    }
    return broke;
  }
  sub(px, pz, pvx, pvz) {
    const w = this.omega(), w2 = w * w, c = 2 * PHYS.zeta * w, cb = 2 * PHYS.zetaBase * w * (this.whip ? (this.whip.t < this.whip.sweep ? 0.35 : 1.5 + this.f.length * 0.12) : this.calm ? 2.4 : 1), bvx = pvx, bvz = pvz, L0 = this.limit(), n = this.f.length;
    const wh = this.whip;
    let env = 0, ca = 0, sa = 0;
    if (wh) {
      wh.t += SUB;
      // Barrido (sweep) y después recuperación: la torre se endereza sola, llegara como llegara al frenazo.
      const k = Math.min(1, wh.t / wh.sweep);
      env = k < 1 ? Math.sin(Math.PI * k) ** 0.8 : 0;
      const a = this.whipA(wh);
      ca = Math.cos(a); sa = Math.sin(a);
      if (wh.t >= wh.dur && (this.tension < 0.6 || wh.t > 2)) { this.whip = null; this.grace = 0.45; this.hold = 0.8; }
    }
    let worst = 0, broke = -1;
    for (let i = 0; i < n; i++) {
      const f = this.f[i];
      const L = L0 * (1 + this.taper * (1 - (i + 1) / n));
      const r = env * 0.62 * (0.35 + 0.65 * (i + 1) / n);
      const tx = ca * r, tz = sa * r;
      let dx = f.x - px, dz = f.z - pz;
      const d0 = Math.hypot(dx, dz) / L;
      const k = w2 * (1 - PHYS.soft * Math.min(1, d0 * d0)) * (wh ? (wh.t > wh.sweep ? 3.2 + n * 0.14 : 1.6) : 1);
      f.vx += (-k * (dx - tx) - c * (f.vx - pvx) - cb * (f.vx - bvx)) * SUB;
      f.vz += (-k * (dz - tz) - c * (f.vz - pvz) - cb * (f.vz - bvz)) * SUB;
      if (this.wind) { const q = (0.35 + 0.65 * (i + 1) / n) * SUB; f.vx += this.wind.x * q; f.vz += this.wind.z * q; }
      f.x += f.vx * SUB; f.z += f.vz * SUB;
      dx = f.x - px; dz = f.z - pz;
      f.t = Math.hypot(dx, dz) / L;
      // Durante el latigazo la torre va guiada y no se rompe: el riesgo es seguir girando después de cargar.
      if (!wh && f.t > 1 + this.hold && broke < 0) broke = i;
      if (f.t > worst) worst = f.t;
      px = f.x; pz = f.z; pvx = f.vx; pvz = f.vz;
    }
    this.tension = worst;
    return broke;
  }
  // Corta la torre desde el índice i y devuelve los pisos sueltos.
  cut(i) { return this.f.splice(i); }
}

// Movimiento del portador. Coger velocidad cuesta más con peso; frenar y girar es inmediato,
// y por eso es ahí donde se cae la torre.
export function drive(b, tx, tz, n, dt, P) {
  const ex = tx - b.vx, ez = tz - b.vz, e = Math.hypot(ex, ez);
  if (e < 1e-5) return;
  const speeding = ex * b.vx + ez * b.vz >= -0.5 && Math.hypot(tx, tz) > Math.hypot(b.vx, b.vz) - 0.1;
  const a = (tx || tz ? (speeding ? P.accel / (1 + 0.07 * n) : P.turn) : P.brake) * dt;
  if (e > a) { b.vx += ex / e * a; b.vz += ez / e * a; } else { b.vx = tx; b.vz = tz; }
}
