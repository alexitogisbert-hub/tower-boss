// Vida de la ciudad: tráfico en la rotonda y en las avenidas, y humo de las chimeneas.
import * as T from '../lib/three.module.min.js';
import { B, mesh, instanced, canvasTex, rnd, clamp, angDamp } from './gfx.js';

const PI = Math.PI, IN = 26.3, OUT = 28.6, LANE = 2.75, FAR = 54, JOIN = 0.27, LAP = OUT * PI * 2;   // carriles, avenidas y ángulo de incorporación
const O = new T.Object3D(), mod = (a, n) => (a % n + n) % n;

/* ---- Vehículos: miran hacia +z ---- */
const wheels = (b, w, zs) => { for (const s of [-1, 1]) for (const z of zs) { b.cyl(0.38, 0.38, 0.26, '#2a1a1f', s * w, 0.38, z, { rz: PI / 2 }); b.cyl(0.18, 0.18, 0.04, '#e9eef4', s * (w + 0.14), 0.38, z, { rz: PI / 2, seg: 10, line: false }); } };
const lights = (b, w, y, z0, z1) => { for (const s of [-1, 1]) { b.sph(0.19, '#fff6c9', s * w, y, z0, { glow: 0.9, sz: 0.5, seg: 9, line: false }); b.box(0.34, 0.18, 0.08, '#ff3b30', s * w, y, z1, { glow: 0.7, line: false }); } };
const GLASS = '#9fe6f7';
function car(b, c) {
  b.box(1.8, 0.66, 3.4, c, 0, 0.66, 0, { c: 0.26, gloss: 0.5 }); b.box(1.5, 0.72, 1.85, c, 0, 1.22, -0.15, { c: 0.28, gloss: 0.5 }); b.box(1.26, 0.42, 1.9, GLASS, 0, 1.2, -0.15, { c: 0.1, glow: 0.2, line: false }); b.box(1.54, 0.42, 1.3, GLASS, 0, 1.2, -0.15, { c: 0.1, glow: 0.2, line: false }); b.box(1.84, 0.16, 3.5, '#ffffff', 0, 0.44, 0, { c: 0.06, line: false });
  wheels(b, 0.82, [-1.08, 1.08]); lights(b, 0.55, 0.78, 1.66, -1.7);
  if (c === '#ffcf1f') { b.box(0.7, 0.22, 0.26, '#ffffff', 0, 1.68, -0.15, { c: 0.06, glow: 0.5 }); for (let i = 0; i < 6; i++) b.box(1.86, 0.1, 0.24, i % 2 ? '#2a1a1f' : '#ffffff', 0, 0.68, -0.75 + i * 0.26, { c: 0, line: false }); }
  return 3.5;
}
function bus(b) {
  b.box(2.05, 2.05, 6.2, '#ff7a3c', 0, 1.42, 0, { c: 0.3, gloss: 0.5 }); b.box(2.1, 0.3, 6.25, '#ffffff', 0, 0.98, 0, { c: 0.08, line: false }); b.box(1.6, 0.14, 4.6, '#ffffff', 0, 2.48, -0.2, { c: 0.05 });
  for (let i = 0; i < 5; i++) b.box(2.1, 0.62, 0.78, GLASS, 0, 1.82, -2.2 + i * 1.02, { c: 0.02, glow: 0.25, line: false }); b.box(1.66, 0.82, 0.1, GLASS, 0, 1.78, 3.07, { c: 0.02, glow: 0.25, line: false }); b.box(1.3, 0.26, 0.12, '#ffe66b', 0, 2.3, 3.06, { c: 0.02, glow: 0.8, line: false });
  wheels(b, 0.94, [-1.9, 1.9]); lights(b, 0.7, 0.82, 3.08, -3.1); return 6.3;
}
function ice(b) {
  b.box(1.95, 1.75, 2.7, '#ffffff', 0, 1.32, -0.55, { c: 0.2, gloss: 0.5 }); b.box(1.85, 1.0, 1.3, '#ff8fb8', 0, 0.94, 1.35, { c: 0.24, gloss: 0.5 }); b.box(1.6, 0.6, 0.9, GLASS, 0, 1.56, 1.0, { c: 0.14, glow: 0.25 }); b.box(2.0, 0.34, 2.75, '#ff8fb8', 0, 0.7, -0.55, { c: 0.08, line: false });
  for (const s of [-1, 1]) { b.box(0.06, 0.6, 1.3, '#5b2b1a', s * 0.98, 1.5, -0.6, { c: 0.02, line: false }); for (let i = 0; i < 5; i++) b.box(0.55, 0.07, 0.3, i % 2 ? '#ffffff' : '#ff5a8a', s * 1.18, 1.9, -1.2 + i * 0.3, { c: 0, rz: -s * 0.4, line: false }); }
  b.cone(0.42, 0.95, '#f0b060', 0, 2.6, -0.55, { rx: PI, seg: 10 }); b.sph(0.46, '#ff9ec4', 0, 3.16, -0.55, { seg: 11 }); b.sph(0.34, '#fff3d6', 0, 3.6, -0.55, { seg: 10 }); b.sph(0.13, '#ff3b30', 0, 3.98, -0.55, { seg: 8, line: false });
  wheels(b, 0.88, [-1.2, 1.25]); lights(b, 0.6, 0.82, 2.0, -1.92); return 4.1;
}

// Cada escenario trae los suyos. Todos miran hacia +z y devuelven su largo
const rueda = (b, x, z, R, c = '#5a3018') => { b.tor(R, 0.09, c, x, R + 0.02, z, { ry: PI / 2, seg: 14 }); for (let i = 0; i < 3; i++) b.box(0.07, R * 1.9, 0.09, c, x, R + 0.02, z, { rx: i * PI / 3, c: 0, line: false }); b.cyl(0.13, 0.13, 0.2, '#ffc93d', x, R + 0.02, z, { rz: PI / 2, seg: 8, line: false }); };
const caballo = (b, z, c, m) => { b.box(0.72, 0.8, 1.7, c, 0, 1.3, z, { c: 0.24 }); b.box(0.46, 0.86, 0.58, c, 0, 1.78, z + 0.88, { c: 0.16, rx: 0.62 }); b.box(0.46, 0.48, 0.84, c, 0, 2.06, z + 1.32, { c: 0.16, rx: 0.42 }); b.box(0.48, 0.3, 0.26, '#fff3dc', 0, 1.9, z + 1.66, { c: 0.08, rx: 0.42, line: false }); b.box(0.16, 0.8, 0.26, m, 0, 1.98, z + 0.62, { c: 0.05, rx: 0.62 }); for (const s of [-1, 1]) b.sph(0.06, '#2a1a1f', s * 0.24, 2.16, z + 1.36, { seg: 6, line: false }); b.box(0.2, 0.85, 0.2, m, 0, 1.2, z - 0.95, { c: 0.06, rx: 0.3 }); for (const s of [-1, 1]) { b.cone(0.09, 0.22, c, s * 0.15, 2.4, z + 1.08, { seg: 6, line: false }); for (const q of [-0.6, 0.6]) { b.box(0.2, 0.95, 0.22, c, s * 0.23, 0.55, z + q, { c: 0.05 }); b.box(0.22, 0.16, 0.26, '#2a1a1f', s * 0.23, 0.08, z + q, { c: 0.02, line: false }); } } };
const lona = (b, c, z) => { for (let i = 0; i < 5; i++) { const q = z - 1.15 + i * 0.575; b.cyl(0.98, 0.98, 0.6, i % 2 ? c : '#fff3dc', 0, 1.62, q, { rx: PI / 2, seg: 14, sy: 1, line: false }); } b.cyl(0.98, 0.98, 2.92, c, 0, 1.62, z, { rx: PI / 2, seg: 14, line: 'only' }); };
export const carro = (b, c, z = 0) => { b.box(1.7, 0.6, 3, '#9a5a2c', 0, 1.02, z, { c: 0.08 }); b.box(1.76, 0.12, 3.06, '#7a4220', 0, 1.34, z, { c: 0.03, line: false }); lona(b, c, z); for (const s of [-1, 1]) { rueda(b, s * 0.98, z - 0.95, 0.62); rueda(b, s * 0.98, z + 0.98, 0.5); } };
const nieveEncima = (b, w, y, z, d) => { b.box(w, 0.3, d, '#ffffff', 0, y, z, { c: 0.14, gloss: 0 }); };
const FLEET = {
  bus, ice, auto: car,
  carro(b, c) { carro(b, c, -1.5); for (const s of [-0.32, 0.32]) b.box(0.08, 0.08, 2, '#7a4220', s, 1.05, 0.9, { c: 0, line: false }); caballo(b, 1.7, c === '#fff3dc' ? '#8a4f2a' : '#f0e2cc', c === '#fff3dc' ? '#2a1a1f' : '#8a5a36'); return 6.2; },
  diligencia(b, c) { b.box(1.75, 1.5, 2.3, c, 0, 1.62, -1.3, { c: 0.2, gloss: 0.4 }); b.box(1.8, 0.16, 2.36, '#ffc93d', 0, 1.3, -1.3, { c: 0.04, line: false }); b.box(1.8, 0.62, 0.8, '#3a1d14', 0, 1.86, -1.3, { c: 0.04, line: false }); b.box(1.95, 0.16, 2.6, '#5a2a18', 0, 2.42, -1.3, { c: 0.05 }); b.box(0.9, 0.5, 0.8, '#b5703c', 0.1, 2.75, -1.6, { c: 0.08 }); b.box(0.6, 0.36, 0.6, '#2f8f7f', -0.4, 2.68, -0.8, { c: 0.06 }); b.box(1.5, 0.5, 0.6, '#5a2a18', 0, 1.7, 0.15, { c: 0.08 }); for (const s of [-1, 1]) { rueda(b, s * 0.98, -2.1, 0.64, '#ffc93d'); rueda(b, s * 0.98, -0.35, 0.5, '#ffc93d'); } caballo(b, 1.8, '#3f2a22', '#1d1210'); return 6; },
  nevado(b, c) { const l = car(b, c); nieveEncima(b, 1.4, 1.68, -0.15, 1.7); nieveEncima(b, 1.3, 1.04, 1.25, 0.8); return l; },
  busnevado(b) { const l = bus(b); nieveEncima(b, 1.8, 2.6, -0.1, 5.8); return l; },
  quitanieves(b) { b.box(1.95, 1.5, 2.1, '#ffb01f', 0, 1.35, -0.9, { c: 0.18, gloss: 0.5 }); b.box(2, 0.3, 4, '#33343f', 0, 0.62, -0.1, { c: 0.08 }); b.box(1.8, 1.35, 1.3, '#ffb01f', 0, 1.4, 1, { c: 0.22, gloss: 0.5 }); b.box(1.6, 0.6, 1.36, GLASS, 0, 1.72, 1, { c: 0.08, glow: 0.25, line: false }); b.sph(0.2, '#ff7a1a', 0, 2.2, 1, { glow: 1, seg: 8 }); nieveEncima(b, 1.7, 2.12, -0.9, 1.8); b.box(2.7, 1, 0.2, '#ff5a1f', 0, 0.62, 2.45, { c: 0.06, rx: -0.3 }); for (let i = 0; i < 4; i++) b.box(0.3, 1.02, 0.22, '#ffffff', -1.02 + i * 0.68, 0.62, 2.46, { c: 0, rx: -0.3, line: false }); for (let i = 0; i < 5; i++) b.sph(0.36, '#ffffff', -1 + i * 0.5, 0.28, 2.9 + (i % 2) * 0.12, { seg: 8, gloss: 0 }); wheels(b, 0.9, [-1.3, 1.1]); return 5; },
  choque(b, c) { b.cyl(1.28, 1.34, 0.42, '#2a2433', 0, 0.42, 0, { seg: 18, sz: 1.28 }); b.cyl(1.1, 1.16, 0.62, c, 0, 0.72, 0, { seg: 18, sz: 1.3, gloss: 0.6 }); b.cyl(0.78, 0.7, 0.2, '#2a1a1f', 0, 1.02, -0.2, { seg: 14, line: false }); b.box(1.1, 0.8, 0.3, '#fff3dc', 0, 1.35, -0.85, { c: 0.12 }); b.tor(0.26, 0.06, '#2a1a1f', 0, 1.3, 0.35, { rx: -0.9, seg: 12 }); b.sph(0.3, '#cf8b5c', 0, 1.78, -0.35, { seg: 10 }); b.box(0.62, 0.6, 0.42, '#ffffff', 0, 1.3, -0.4, { c: 0.12 }); b.dome(0.32, c, 0, 1.84, -0.35, { seg: 10 }); b.cyl(0.04, 0.04, 2.1, '#cfd6df', 0, 2, -1.15, { seg: 6 }); b.sph(0.15, '#ffe23d', 0, 3.1, -1.15, { glow: 1, seg: 8, line: false }); for (const s of [-1, 1]) b.sph(0.17, '#fff6c9', s * 0.5, 0.82, 1.38, { glow: 0.9, seg: 8, line: false }); b.box(0.36, 0.34, 0.1, '#ffffff', 0, 0.78, 1.47, { c: 0.02, line: false }); return 3.4; },
  camion(b, c) { b.box(2, 2.1, 4.4, c, 0, 1.85, -1.1, { c: 0.06 }); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) b.box(0.08, 1.8, 0.2, c, s * 1.03, 1.85, -2.95 + i * 0.53, { c: 0, line: false }); b.box(1.7, 0.26, 6.2, '#33343f', 0, 0.68, -0.1, { c: 0.06 }); b.box(1.9, 1.7, 1.4, '#ffffff', 0, 1.6, 2.1, { c: 0.24, gloss: 0.5 }); b.box(1.66, 0.62, 1.46, GLASS, 0, 1.95, 2.12, { c: 0.08, glow: 0.25, line: false }); b.box(1.94, 0.26, 1.44, c, 0, 1.2, 2.1, { c: 0.05, line: false }); wheels(b, 0.88, [-2.6, -1.7, 2]); lights(b, 0.66, 0.92, 2.82, -3.3); return 6.4; },
  torito(b) { b.box(1.5, 0.9, 1.9, '#ffc928', 0, 0.95, -0.3, { c: 0.18, gloss: 0.5 }); b.box(0.9, 0.5, 0.7, '#33343f', 0, 1.5, -0.9, { c: 0.12 }); for (const s of [-1, 1]) for (const z of [-1, 0.45]) b.box(0.1, 1.5, 0.1, '#33343f', s * 0.62, 2, z, { c: 0.02 }); b.box(1.5, 0.12, 1.8, '#33343f', 0, 2.78, -0.3, { c: 0.04 }); for (const s of [-0.4, 0.4]) { b.box(0.14, 2.9, 0.16, '#5d6470', s, 1.7, 0.95, { c: 0.02 }); b.box(0.2, 0.1, 1.3, '#5d6470', s, 0.4, 1.6, { c: 0 }); } b.box(1.2, 1, 1.1, '#c08a52', 0, 0.98, 1.65, { c: 0.04 }); b.box(1.22, 0.14, 1.12, '#8a5a2c', 0, 0.98, 1.65, { c: 0, line: false }); wheels(b, 0.68, [-0.95, 0.5]); return 3.8; },
  surf(b, c) { const l = car(b, c); for (const [x, k] of [[-0.36, '#ffe23d'], [0.36, '#ff6a8a']]) { b.sph(1, k, x, 1.74, -0.1, { sx: 0.3, sy: 0.07, sz: 1.75, seg: 12 }); b.box(0.08, 0.05, 2.6, '#ffffff', x, 1.81, -0.1, { c: 0, line: false }); } return l; },
  descapotable(b, c) { b.box(1.85, 0.66, 3.7, c, 0, 0.68, 0, { c: 0.28, gloss: 0.6 }); b.box(1.3, 0.2, 1.5, '#fff3dc', 0, 1.02, -0.3, { c: 0.06, line: false }); b.box(1.3, 0.5, 0.26, '#fff3dc', 0, 1.22, -1, { c: 0.1 }); b.box(1.5, 0.5, 0.08, GLASS, 0, 1.24, 0.55, { c: 0.02, rx: -0.4, glow: 0.3 }); b.box(1.89, 0.14, 3.76, '#ffffff', 0, 0.46, 0, { c: 0.05, line: false }); b.sph(0.27, '#cf8b5c', -0.36, 1.55, -0.45, { seg: 10 }); b.box(0.5, 0.42, 0.36, '#27b5c9', -0.36, 1.18, -0.48, { c: 0.1 }); b.cyl(0.42, 0.42, 0.05, '#ffe23d', -0.36, 1.72, -0.45, { seg: 12 }); b.dome(0.25, '#ffe23d', -0.36, 1.73, -0.45, { seg: 9, line: false }); wheels(b, 0.84, [-1.15, 1.15]); lights(b, 0.58, 0.8, 1.82, -1.86); return 3.8; },
  limusina(b, c) { b.box(1.85, 0.66, 5.6, c, 0, 0.68, 0, { c: 0.26, gloss: 0.7 }); b.box(1.5, 0.66, 3.9, c, 0, 1.2, -0.25, { c: 0.26, gloss: 0.7 }); b.box(1.54, 0.38, 3.3, GLASS, 0, 1.22, -0.25, { c: 0.06, glow: 0.2, line: false }); b.box(1.26, 0.38, 3.96, GLASS, 0, 1.22, -0.25, { c: 0.06, glow: 0.2, line: false }); for (const z of [-1.2, -0.2, 0.8]) b.box(1.58, 0.4, 0.14, c, 0, 1.22, z, { c: 0, line: false }); b.box(1.89, 0.1, 5.66, '#ffd76a', 0, 0.56, 0, { c: 0.03, line: false }); wheels(b, 0.84, [-1.95, 1.95]); lights(b, 0.58, 0.8, 2.78, -2.8); return 5.8; },
  jeep(b, c) { b.box(1.8, 0.62, 3.3, c, 0, 0.82, 0, { c: 0.16, gloss: 0.4 }); b.box(1.6, 0.3, 1.9, '#5b4632', 0, 1.14, -0.45, { c: 0.05, line: false }); b.box(1.5, 0.5, 0.1, GLASS, 0, 1.42, 0.62, { c: 0.02, glow: 0.2, rx: -0.2 }); for (const s of [-1, 1]) for (const z of [-1.45, 0.45]) b.box(0.1, 1.1, 0.1, '#33343f', s * 0.74, 1.6, z, { c: 0.02 }); b.box(1.72, 0.14, 2.2, '#fff3dc', 0, 2.16, -0.5, { c: 0.05 }); b.box(1.2, 0.4, 0.8, '#8a5a36', 0, 2.42, -0.6, { c: 0.06 }); b.cyl(0.36, 0.36, 0.24, '#2a1a1f', 0, 1.02, -1.78, { rx: PI / 2, seg: 11 }); b.box(1.3, 0.12, 0.16, '#33343f', 0, 0.72, 1.74, { c: 0.03 }); wheels(b, 0.86, [-1.06, 1.08]); lights(b, 0.6, 0.94, 1.66, -1.68); return 3.6; },
  ovni(b, c) { b.lat([[0, 0.72], [0.7, 0.76], [1.75, 1.12], [1.8, 1.24], [1.1, 1.56], [0, 1.62]], '#cfd6e6', 0, 0, 0, { seg: 20, gloss: 0.7 }); b.tor(1.76, 0.11, c, 0, 1.18, 0, { rx: PI / 2, seg: 22, glow: 0.8, line: false }); b.dome(0.82, '#9ff3ff', 0, 1.52, 0, { seg: 14, glow: 0.35 }); b.sph(0.34, '#7dff8a', 0, 1.82, 0.1, { seg: 10 }); for (const s of [-1, 1]) b.sph(0.1, '#1d1433', s * 0.14, 1.88, 0.38, { seg: 7, line: false }); for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.sph(0.13, i % 2 ? '#ffe23d' : c, Math.cos(a) * 1.32, 0.94, Math.sin(a) * 1.32, { glow: 1, seg: 7, line: false }); } b.cone(0.95, 0.7, '#8ff7ff', 0, 0.36, 0, { seg: 14, glow: 0.8, line: false }); return 3.5; },
  rover(b, c) { b.box(1.6, 0.42, 3, '#e9eef8', 0, 0.98, 0, { c: 0.12, gloss: 0.4 }); b.box(1.66, 0.12, 3.06, c, 0, 0.86, 0, { c: 0.03, line: false }); b.box(1.1, 0.7, 0.5, '#5d6382', 0, 1.5, -0.4, { c: 0.1 }); b.sph(0.44, '#ffffff', 0, 2.02, 0, { seg: 12 }); b.sph(0.34, '#ffb52e', 0, 2.04, 0.18, { seg: 10, glow: 0.4, line: false }); b.box(0.75, 0.62, 0.5, '#ffffff', 0, 1.46, 0.02, { c: 0.14 }); b.box(1.5, 0.08, 0.9, '#2f5fd0', 0, 1.95, -1.3, { c: 0.02, rx: 0.35, glow: 0.3 }); b.cyl(0.04, 0.04, 1.3, '#cfd6e6', 0.6, 1.8, 1, { seg: 6 }); b.lat([[0, 0], [0.42, 0.1], [0.55, 0.3]], '#ffffff', 0.6, 2.4, 1, { rx: 0.8, seg: 12 }); for (const s of [-1, 1]) for (const z of [-1.1, 0, 1.1]) { b.cyl(0.42, 0.42, 0.36, '#4d5273', s * 0.92, 0.42, z, { rz: PI / 2, seg: 12 }); b.cyl(0.2, 0.2, 0.4, c, s * 0.93, 0.42, z, { rz: PI / 2, seg: 8, line: false }); } return 3.4; },
};
// De serie: los seis de la rotonda y los seis que entran y salen por las avenidas
const USUAL = [['auto:#ffcf1f', 'auto:#8a5cff', 'bus', 'auto:#ff3b30', 'auto:#36c26e', 'auto:#ffffff'], ['auto:#00b3a4', 'auto:#4f7dff', 'auto:#ff7ab0', 'ice', 'auto:#ffcf1f', 'auto:#ffffff']];

/* ---- Recorridos: listas de puntos con su distancia acumulada ---- */
const path = P => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, L, len: L[L.length - 1] }; };
const LOOP = path(Array.from({ length: 121 }, (_, i) => { const a = -i / 120 * PI * 2; return [Math.cos(a) * IN, Math.sin(a) * IN]; }));
// Entra por la avenida 'a', gira por el carril exterior y sale 'k' avenidas después
function route(a, k) {
  const A = PI / 4 + a * PI / 2, E = A - k * PI / 2, P = [], t = (OUT * Math.sin(JOIN) - LANE) / Math.cos(JOIN), at = (g, r) => [Math.cos(g) * r, Math.sin(g) * r], add = (p, u, q) => [p[0] + u[0] * q, p[1] + u[1] * q];
  const curve = (p, c, q) => { for (let i = 1; i <= 9; i++) { const s = i / 9, m = 1 - s; P.push([m * m * p[0] + 2 * m * s * c[0] + s * s * q[0], m * m * p[1] + 2 * m * s * c[1] + s * s * q[1]]); } }, tan = g => [Math.sin(g), -Math.cos(g)];
  const uA = at(A, 1), J = at(A - JOIN, OUT), cJ = add(J, tan(A - JOIN), -t), sJ = add(cJ, uA, t); P.push(add(at(A, FAR), [Math.sin(A), -Math.cos(A)], LANE), sJ); const n0 = P.length - 1; curve(sJ, cJ, J); const n1 = P.length - 1;
  const from = A - JOIN, to = E + JOIN, n = Math.ceil((from - to) * OUT); for (let i = 1; i <= n; i++) P.push(at(from + (to - from) * i / n, OUT)); const n2 = P.length - 1;
  const uE = at(E, 1), X = at(to, OUT), cX = add(X, tan(to), t); curve(X, cX, add(cX, uE, t)); const n3 = P.length - 1; P.push(add(at(E, FAR), [-Math.sin(E), Math.cos(E)], LANE));
  const r = path(P); return Object.assign(r, { stop: r.L[n0], join: r.L[n1], leave: r.L[n2], out: r.L[n3], J: from });
}

// Quien va a pie: el coche frena si lo tiene delante (devuelve a qué velocidad puede ir) y, pase lo que pase, nunca se le echa encima (stuck)
const ahead = (c, p) => { const dx = p[0] - c.x, dz = p[1] - c.z; return [dx * c.hx + dz * c.hz - c.len / 2, Math.abs(dz * c.hx - dx * c.hz)]; };
const yields = (c, p, want) => { const [f, l] = ahead(c, p); return f > -c.len / 2 && f < 8 && l < c.wide / 2 + 1.4 ? Math.min(want, f < 0 && l > c.wide / 2 + 0.5 ? 1.5 : Math.max(0, (f - 1.6) * 1.6)) : want; };   // a su lado, sin estorbarle, sigue despacio: si esperase, no se iría nunca
const stuck = (c, p, dt) => { const [f, l] = ahead(c, p); return f > -0.6 && f < 0.66 + c.v * dt && l < c.wide / 2 + 0.58; };
const girth = b => { let w = 0; for (let i = 0; i < b.p.length; i += 3) if (b.p[i + 1] < 1.7) w = Math.max(w, Math.abs(b.p[i])); return w * 2; };
const box = c => { const o = Math.min(0.85, c.wide / 2); return { x: c.x, z: c.z, s: c.hx, c: c.hz, w: c.wide / 2 - o, d: c.len / 2 - o, o, r: Math.hypot(c.wide, c.len) / 2 }; };   // lo que ocupa un coche en marcha, para chocar con él. Con las esquinas redondas, quien lo empuja resbala y lo rodea en vez de quedarse clavado

export class City {
  // night: faros sobre el asfalto · chim: chimeneas [x, y, z] · fleet: vehículos del escenario
  // few: solo los primeros de la rotonda, sin avenidas (las zonas de la ciudad)
  constructor(group, night, chim, fleet = USUAL, puff = night ? '#8f7fd0' : '#fff6ee', few = 0) {
    if (few) fleet = [fleet[0].slice(0, few), []];
    this.t = 0; this.cars = []; this.routes = [0, 1, 2, 3].map(a => [1, 2, 3].map(k => route(a, k)));
    const mat = mesh(new T.BufferGeometry()).material, geo = {}, make = kind => { if (!geo[kind]) { const b = new B(), [k, c] = kind.split(':'), len = FLEET[k](b, c); geo[kind] = { wide: girth(b), g: b.build(), len }; } const m = mesh(geo[kind].g, false, mat); m.receiveShadow = false; m.rotation.order = 'YXZ'; group.add(m); return { m, len: geo[kind].len, wide: geo[kind].wide, ph: rnd(6), x: 0, z: 0, hx: 0, hz: 1, v: 0, s: 0, i: 0, wait: 0, turn: 0, on: true }; };
    fleet[0].forEach((k, i) => { const c = make(k); c.loop = true; c.r = LOOP; c.base = 5.2; c.s = LOOP.len * (i + 0.3) / fleet[0].length; c.v = c.base; this.place(c, 1); this.cars.push(c); });
    fleet[1].forEach((k, i) => { const c = make(k); c.base = k === 'ice' ? 5.4 : 6.6; this.cars.push(c); this.enter(c, i % 4); c.s = c.r.join + (i * 0.37 % 1) * (c.r.leave - c.r.join) * (i < 4 ? 0.8 : 0); if (i > 3) c.s = 2 + i; this.place(c, 1); });
    const n = this.cars.length, flat = (w, h) => new T.PlaneGeometry(w, h).rotateX(-PI / 2), inst = (g, map, extra) => { const m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, ...extra }), n); m.frustumCulled = false; group.add(m); return m; };
    this.blob = inst(flat(1, 1), canvasTex(64, 64, x => { const g = x.createRadialGradient(32, 32, 8, 32, 32, 32); g.addColorStop(0, 'rgba(40,18,40,.62)'); g.addColorStop(0.6, 'rgba(40,18,40,.4)'); g.addColorStop(1, 'rgba(40,18,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }));
    if (night) this.beam = inst(flat(1, 1).translate(0, 0, 0.5), canvasTex(64, 64, x => { const g = x.createLinearGradient(0, 64, 0, 0); g.addColorStop(0, 'rgba(255,240,180,0)'); g.addColorStop(1, 'rgba(255,240,180,.75)'); x.fillStyle = g; x.beginPath(); x.moveTo(22, 0); x.lineTo(42, 0); x.lineTo(64, 64); x.lineTo(0, 64); x.fill(); }), { blending: T.AdditiveBlending });
    // Humo: cinco bolas por chimenea, en las más cercanas a la plaza
    this.chim = chim.sort((a, b) => Math.hypot(a[0], a[2]) - Math.hypot(b[0], b[2])).slice(0, 10); const s = new B({ lines: false }); s.sph(0.5, puff, 0, 0, 0, { seg: 9, gloss: 0, glow: 0.35 }); this.smoke = instanced(s.build(), Math.max(1, this.chim.length * 5), false); this.smoke.count = this.chim.length * 5; group.add(this.smoke); this.update(0.001, 1);
  }
  enter(c, a = Math.random() * 4 | 0) { c.r = this.routes[a][Math.random() * 3 | 0]; c.s = 0; c.i = 0; c.v = c.base; c.on = true; c.m.visible = true; this.place(c, 1); }
  // Coloca el coche en su punto del recorrido
  place(c, snap, dt = 0) {
    const { P, L } = c.r; if (c.s < L[c.i]) c.i = 0; while (c.i < L.length - 2 && c.s > L[c.i + 1]) c.i++; const p = P[c.i], q = P[c.i + 1], l = L[c.i + 1] - L[c.i], k = (c.s - L[c.i]) / l; c.x = p[0] + (q[0] - p[0]) * k; c.z = p[1] + (q[1] - p[1]) * k; c.hx = (q[0] - p[0]) / l; c.hz = (q[1] - p[1]) / l;
    const y = Math.atan2(c.hx, c.hz), m = c.m, r0 = m.rotation.y; m.rotation.y = snap ? y : angDamp(r0, y, 9, dt); if (!snap && dt) { let w = m.rotation.y - r0; if (w > PI) w -= PI * 2; if (w < -PI) w += PI * 2; c.turn += (w / dt - c.turn) * Math.min(1, dt * 6); }
  }
  // ¿Viene alguien por la rotonda hacia el punto donde se incorpora 'c'?
  busy(c) { for (const o of this.cars) { if (o === c || o.loop || !o.on || o.s < o.r.stop || o.s > o.r.leave) continue; const d = mod(Math.atan2(o.z, o.x) - c.r.J, PI * 2) * OUT; if (o.r.leave - o.s < d - 3) continue; if (d < 17 + (c.base - c.v) * 1.7 || d > LAP - 6) return true; } return false; }
  get boxes() { return this.cars.filter(c => c.on).map(c => ({ ...box(c), e: Math.sign(c.x * c.hz - c.z * c.hx) })); }   // se esquivan por fuera: por dentro está la valla
  // ped: quien cruza la calzada a pie. Los coches frenan
  update(dt, dance, ped) {
    this.t += dt; let n = 0;
    for (const c of this.cars) {
      if (!c.on) { if ((c.wait -= dt) > 0) continue; const a = Math.random() * 4 | 0, p = this.routes[a][0].P[0]; if (this.cars.some(o => o.on && Math.hypot(o.x - p[0], o.z - p[1]) < 9)) { c.wait = 0.5; continue; } this.enter(c, a); }
      const r = c.r, bend = !c.loop && ((c.s > r.stop - 3 && c.s < r.join) || (c.s > r.leave - 3 && c.s < r.out)); let want = c.base * (bend ? 0.66 : 1);
      for (const o of this.cars) { if (o === c || !o.on) continue; const dx = o.x - c.x, dz = o.z - c.z, f = dx * c.hx + dz * c.hz, gap = (c.len + o.len) / 2 + 1; if (f > 0 && f < gap + 6 && Math.abs(dz * c.hx - dx * c.hz) < 1.7 && c.hx * o.hx + c.hz * o.hz > 0.2) want = Math.min(want, Math.max(0, (f - gap) * 1.6)); }
      if (ped) want = yields(c, ped, want);
      if (!c.loop) { const q = r.stop - c.len / 2 - c.s; if (q > -0.6 && q < 7 && this.busy(c)) want = Math.min(want, Math.max(0, q * 1.5)); }
      const v0 = c.v; c.v += clamp(want - c.v, -13 * dt, 4.5 * dt); if (ped && stuck(c, ped, dt)) c.v = 0; c.s += c.v * dt;
      if (c.s >= r.len) { if (c.loop) { c.s -= r.len; c.i = 0; } else { c.on = false; c.m.visible = false; c.wait = rnd(0.4, 3); continue; } }
      this.place(c, 0, dt); const m = c.m, k = c.loop ? 1 : clamp(Math.min(c.s, r.len - c.s) / 3 + 0.02, 0.02, 1), run = c.v / c.base, hop = Math.abs(Math.sin(this.t * 7 + c.ph)); m.position.set(c.x, hop * (0.05 * run + 0.16 * (dance - 1)), c.z); m.rotation.z = clamp(c.turn * 0.09, -0.13, 0.13); m.rotation.x += (clamp((v0 - c.v) / Math.max(dt, 0.004) * 0.012, -0.05, 0.12) - m.rotation.x) * Math.min(1, dt * 8); m.scale.set(k, k * (1 + (hop - 0.5) * 0.035 * run), k);
      O.rotation.set(0, m.rotation.y, 0); O.position.set(c.x, 0.03, c.z); O.scale.set(2.7 * k, 1, (c.len + 1) * k); O.updateMatrix(); this.blob.setMatrixAt(n, O.matrix); if (this.beam) { O.position.set(c.x + c.hx * c.len * 0.46, 0.05, c.z + c.hz * c.len * 0.46); O.scale.set(4 * k, 1, 6 * k); O.updateMatrix(); this.beam.setMatrixAt(n, O.matrix); } n++;
    }
    this.blob.count = n; this.blob.instanceMatrix.needsUpdate = true; if (this.beam) { this.beam.count = n; this.beam.instanceMatrix.needsUpdate = true; }
    this.chim.forEach((h, i) => { for (let j = 0; j < 5; j++) { const q = mod(this.t * 0.26 + i * 0.37 + j / 5, 1), s = Math.min(1, q * 5) * Math.min(1, (1 - q) * 3) * (0.55 + q * 1.1); O.rotation.set(0, 0, 0); O.position.set(h[0] + Math.sin(q * 4 + i) * 0.35 + q * 0.7, h[1] + q * 3.2, h[2]); O.scale.setScalar(Math.max(0.001, s)); O.updateMatrix(); this.smoke.setMatrixAt(i * 5 + j, O.matrix); } }); this.smoke.instanceMatrix.needsUpdate = true;
  }
}

/* ---- Tu ciudad ---- */
export const park = (b, kind) => { const [k, c] = kind.split(':'); return FLEET[k](b, c); };   // un coche aparcado, dentro del dibujo de la manzana
// Tráfico de la travesía que se ve: va por un lado, da la vuelta al final y vuelve por el otro. Frena si te tiene delante
export class Cross {
  constructor(group) {
    const mat = mesh(new T.BufferGeometry()).material, geo = {}; this.t = 0; this.g = new T.Group(); group.add(this.g); this.road = null;
    this.cars = ['auto:#ffcf1f', 'bus', 'auto:#ff3b30', 'ice', 'auto:#4f7dff', 'auto:#ffffff', 'auto:#36c26e', 'auto:#ffcf1f', 'auto:#8a5cff'].map((k, i) => { if (!geo[k]) { const b = new B(), len = park(b, k); geo[k] = { len, wide: girth(b), g: b.build() }; } const { len, wide, g } = geo[k], m = mesh(g, false, mat), base = 6.4 + (i % 3) * 0.5; m.receiveShadow = false; this.g.add(m); return { m, len, wide, u: i / 9 + (i % 2) * 0.02, v: base, base, ph: i, x: 0, z: 0, hx: 1, hz: 0 }; });
    this.blob = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(64, 64, x => { const g = x.createRadialGradient(32, 32, 8, 32, 32, 32); g.addColorStop(0, 'rgba(40,18,40,.62)'); g.addColorStop(0.6, 'rgba(40,18,40,.4)'); g.addColorStop(1, 'rgba(40,18,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }) }), this.cars.length); this.blob.frustumCulled = false; this.g.add(this.blob);
  }
  get boxes() { return this.cars.map(box); }
  // Coloca un coche a u metros del principio del circuito: recta por la derecha, media vuelta, recta de vuelta y media vuelta
  place(c, w) { const a = w.P[0][0] + 5, l = this.long, h = PI * LANE, u = c.u; if (u < l) { c.x = a + u; c.z = w.z + LANE; c.hx = 1; c.hz = 0; } else if (u < l + h) { const q = (u - l) / LANE; c.x = a + l + Math.sin(q) * LANE; c.z = w.z + Math.cos(q) * LANE; c.hx = Math.cos(q); c.hz = -Math.sin(q); } else if (u < l * 2 + h) { c.x = a + l * 2 + h - u; c.z = w.z - LANE; c.hx = -1; c.hz = 0; } else { const q = (u - l * 2 - h) / LANE; c.x = a - Math.sin(q) * LANE; c.z = w.z - Math.cos(q) * LANE; c.hx = -Math.cos(q); c.hz = Math.sin(q); } }
  // w: la travesía · px, pz: quien va a pie
  update(dt, w, px, pz) {
    const l = this.long = w.len - 10, lap = l * 2 + PI * LANE * 2; if (this.road !== w) { if (!this.road) for (const c of this.cars) c.u *= lap; this.road = w; for (const c of this.cars) this.place(c, w); } this.t += dt; const ped = [px, pz];
    this.cars.forEach((c, i) => {
      const bend = c.u > l - 5 && c.u < l + PI * LANE || c.u > lap - PI * LANE - 5; let want = bend ? 3.2 : c.base; for (const o of this.cars) { const f = mod(o.u - c.u, lap) - (c.len + o.len) / 2; if (o !== c && f < 9) want = Math.min(want, Math.max(0, (f - 1.4) * 1.6)); }
      want = yields(c, ped, want); c.v += clamp(want - c.v, -14 * dt, 5 * dt); if (stuck(c, ped, dt)) c.v = 0; c.u = mod(c.u + c.v * dt, lap); this.place(c, w);
      const hop = Math.abs(Math.sin(this.t * 7 + c.ph)) * c.v / c.base; c.m.position.set(c.x, hop * 0.05, c.z); c.m.rotation.y = Math.atan2(c.hx, c.hz); O.position.set(c.x, 0.03, c.z); O.rotation.set(0, c.m.rotation.y, 0); O.scale.set(2.7, 1, c.len + 1); O.updateMatrix(); this.blob.setMatrixAt(i, O.matrix);
    }); this.blob.instanceMatrix.needsUpdate = true;
  }
}
