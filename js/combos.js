// Combos: dos negocios seguidos en la torre, dé igual cuál encima, que juntos hacen algo más. Cada negocio tiene al menos uno.
// Para añadir otro basta una línea aquí, su efecto en updateFloors (game.js) mirando duo(piso, clave) y sus frases en text.js.
import * as T from '../lib/three.module.min.js';
import { rnd } from './gfx.js';

export const COMBOS = {
  shock:   { of: ['ice', 'tesla'],    name: 'Choque térmico', desc: 'Los rayos pegan el doble a los helados', color: '#6fe9ff' },
  express: { of: ['cafe', 'pizza'],   name: 'Combo exprés',   desc: 'Café y pizzas salen un 40 % más rápido',  color: '#ffa63d' },
  magnate: { of: ['bank', 'hotel'],   name: 'Magnate',        desc: 'Los dos ganan un 50 % más',               color: '#ffd21f' },
  gains:   { of: ['cafe', 'gym'],     name: 'Con energía',    desc: 'Las pesas caen de dos en dos',            color: '#ff7a4d' },
  house:   { of: ['bank', 'casino'],  name: 'La banca gana',  desc: 'Cada lingote es un golpe crítico',        color: '#ff5ad0' },
  night:   { of: ['casino', 'disco'], name: 'Noche loca',     desc: 'Láseres y onda llegan más lejos',         color: '#b58cff' },
  strike:  { of: ['heli', 'rocket'],  name: 'Fuego aéreo',    desc: 'Dos cohetes más en cada salva',           color: '#ff6a5e' },
  vet:     { of: ['clinic', 'pet'],   name: 'Veterinario',    desc: 'Cada mordisco te cura un poco',           color: '#7dffb0' },
};
const PAIR = {}; Object.entries(COMBOS).forEach(([k, c], i) => { c.k = k; c.bit = 1 << i; PAIR[c.of[0] + c.of[1]] = PAIR[c.of[1] + c.of[0]] = c; });
export const pair = (a, b) => PAIR[a + b];                       // combo que harían dos negocios juntos, si lo hay
export const duo = (f, k) => (f.duo & COMBOS[k].bit) !== 0;      // ¿este piso está en ese combo ahora mismo?

// Repasa la torre de abajo arriba. Cada piso guarda con quién hace combo (duo) y el lazo que lo une al de debajo (tie). Avisa de los que acaban de formarse
export function tie(f, fresh) { let low = null; for (const o of f) { const c = low ? PAIR[low.k + o.k] : null; if (o.low !== low) { o.low = low; o.tie = c; if (c) fresh(o, low, c); } o.duo = c ? c.bit : 0; if (c) low.duo |= c.bit; low = o; } }

// Lo que se ve: un marco de luz en la junta de los dos pisos y alguna chispa que sube y baja de uno a otro
export class Ties {
  constructor(scene, fx) { const g = new T.TorusGeometry(1.32, 0.085, 6, 4); g.rotateZ(Math.PI / 4); g.rotateX(Math.PI / 2); this.fx = fx; this.m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ transparent: true, opacity: 0.9 }), 30); this.m.setColorAt(0, new T.Color('#fff')); this.m.frustumCulled = false; this.m.count = 0; scene.add(this.m); this.o = new T.Object3D(); this.c = new T.Color(); this.v = new T.Vector3(); }
  draw(f, t, dt) {
    const m = this.m, o = this.o; let n = 0; for (const p of f) {
      if (!p.tie || n > 29) continue; const q = p.low, k = 1 + Math.sin(t * 4 + n * 1.7) * 0.035; o.position.set(q.tx, q.ty, q.tz); o.quaternion.copy(p.m.quaternion); o.scale.set(k, 1, k); o.updateMatrix(); m.setMatrixAt(n, o.matrix); m.setColorAt(n++, this.c.set(p.tie.color));
      if (Math.random() < dt * 5) { const s = () => Math.random() < 0.5 ? -0.9 : 0.9, v = this.v.set(s(), 0, s()).applyQuaternion(p.m.quaternion); this.fx.glow.add({ x: q.tx + v.x, y: q.ty + v.y, z: q.tz + v.z, vx: 0, vy: s() * 1.9, vz: 0, c: p.tie.color, s: 0.15, g: 0, life: 0.5 }); }
    }
    m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }
}
