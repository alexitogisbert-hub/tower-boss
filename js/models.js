// Modelos 3D, todos construidos por código. Frente = +Z.
import * as T from '../lib/three.module.min.js';
import { B, mesh } from './gfx.js';

const INK = '#2a1a1f', GOLD = '#ffc21a', STEEL = '#8d97a8', PI = Math.PI;
const four = (b, fn) => { for (let r = 0; r < 4; r++) { b.at(0, 0, 0, r * PI / 2); fn(r); } b.at(); };

/* ---------- PISOS (1.5 × 0.95 × 1.5) ---------- */
const FLOOR = {
  cafe(b) {
    b.box(1.34, 0.72, 1.34, '#fff1d6', 0, 0.46, 0);
    four(b, r => {
      b.box(1.02, 0.3, 0.05, '#5b2b1a', 0, 0.42, 0.67, { glow: 0.15 });
      b.box(0.94, 0.22, 0.03, '#ffcf6b', 0, 0.44, 0.69, { glow: 0.9 });
      b.box(1.2, 0.07, 0.16, '#b5562b', 0, 0.24, 0.72);
      for (let i = 0; i < 7; i++) b.box(0.21, 0.035, 0.36, i % 2 ? '#ffffff' : '#ff3b30', -0.63 + i * 0.21, 0.7, 0.79, { rx: 0.5, c: 0.01 });
      for (let i = 0; i < 7; i++) b.box(0.21, 0.09, 0.03, i % 2 ? '#ffffff' : '#ff3b30', -0.63 + i * 0.21, 0.59, 0.945, { c: 0.012 });
      if (r % 2 === 0) { b.cyl(0.13, 0.09, 0.17, '#ffffff', 0.3, 0.36, 0.8); b.cyl(0.11, 0.11, 0.02, '#6b3418', 0.3, 0.445, 0.8); b.tor(0.06, 0.02, '#ffffff', 0.44, 0.37, 0.8, { seg: 8 }); }
      else { b.cyl(0.11, 0.09, 0.2, '#fff27a', -0.3, 0.38, 0.8, { glow: 0.3 }); b.sph(0.08, '#ffd21f', -0.3, 0.5, 0.8, { seg: 8 }); }
    });
  },
  gym(b) {
    b.box(1.36, 0.8, 1.36, '#ffd400', 0, 0.46, 0);
    four(b, () => {
      b.box(1.06, 0.5, 0.04, '#23303f', 0, 0.44, 0.68, { glow: 0.1 });
      for (let i = 0; i < 3; i++) b.box(0.3, 0.42, 0.03, '#8fe9ff', -0.35 + i * 0.35, 0.44, 0.7, { glow: 0.55, c: 0 });
      b.cyl(0.035, 0.035, 0.86, '#dfe6ee', 0, 0.48, 0.8, { rz: PI / 2, seg: 8 });
      for (const s of [-1, 1]) { b.cyl(0.21, 0.21, 0.1, INK, s * 0.36, 0.48, 0.8, { rz: PI / 2 }); b.cyl(0.15, 0.15, 0.08, '#ff3b30', s * 0.46, 0.48, 0.8, { rz: PI / 2 }); }
      for (let i = 0; i < 6; i++) b.box(0.13, 0.07, 0.03, INK, -0.58 + i * 0.235, 0.81, 0.69, { rz: 0.5, c: 0.01 });
    });
  },
  bank(b) {
    b.box(1.18, 0.78, 1.18, '#e4f2e8', 0, 0.46, 0);
    b.box(1.5, 0.08, 1.5, '#ffffff', 0, 0.13, 0); b.box(1.5, 0.13, 1.5, '#ffffff', 0, 0.85, 0);
    four(b, () => {
      for (let i = 0; i < 4; i++) { b.cyl(0.065, 0.075, 0.6, '#ffffff', -0.6 + i * 0.4, 0.48, 0.66, { seg: 10 }); }
      b.box(0.34, 0.5, 0.04, '#1f8a55', 0, 0.42, 0.6);
      b.cyl(0.15, 0.15, 0.07, GOLD, 0, 0.47, 0.64, { rx: PI / 2, glow: 0.35 });
      b.cyl(0.05, 0.05, 0.09, '#a86b00', 0, 0.47, 0.65, { rx: PI / 2, seg: 8 });
      b.box(0.5, 0.17, 0.05, GOLD, 0, 0.86, 0.75, { glow: 0.3 });
    });
  },
  casino(b) {
    b.box(1.36, 0.82, 1.36, '#c2187f', 0, 0.46, 0);
    four(b, r => {
      b.box(1.0, 0.44, 0.04, '#3b0a3f', 0, 0.46, 0.69);
      const c = ['#ffe23d', '#27f0e2', '#ff5ad0', '#ffe23d'][r];
      b.box(0.94, 0.05, 0.03, c, 0, 0.7, 0.72, { glow: 1, c: 0 }); b.box(0.94, 0.05, 0.03, c, 0, 0.22, 0.72, { glow: 1, c: 0 });
      for (const s of [-1, 1]) b.box(0.05, 0.5, 0.03, c, s * 0.47, 0.46, 0.72, { glow: 1, c: 0 });
      if (r % 2) { b.box(0.26, 0.26, 0.2, '#ffffff', -0.12, 0.45, 0.78, { rz: 0.35 }); b.sph(0.032, INK, -0.17, 0.5, 0.885, { seg: 6 }); b.sph(0.032, INK, -0.07, 0.4, 0.885, { seg: 6 }); b.box(0.2, 0.2, 0.18, '#ff3b30', 0.2, 0.42, 0.78, { rz: -0.3 }); }
      else { b.cyl(0.07, 0.07, 0.05, '#27f0e2', -0.13, 0.36, 0.75, { rx: PI / 2, glow: 1 }); b.cyl(0.07, 0.07, 0.05, '#27f0e2', 0.15, 0.4, 0.75, { rx: PI / 2, glow: 1 }); b.box(0.035, 0.24, 0.04, '#27f0e2', -0.07, 0.47, 0.75, { glow: 1, c: 0.01 }); b.box(0.035, 0.24, 0.04, '#27f0e2', 0.21, 0.51, 0.75, { glow: 1, c: 0.01 }); b.box(0.31, 0.06, 0.04, '#27f0e2', 0.07, 0.61, 0.75, { rz: 0.14, glow: 1, c: 0.01 }); }
      for (let i = 0; i < 6; i++) b.sph(0.045, i % 2 ? '#fff7c2' : '#ffe23d', -0.62 + i * 0.248, 0.84, 0.69, { seg: 6, glow: 1 });
    });
  },
  tesla(b) {
    b.box(1.3, 0.2, 1.3, '#33415c', 0, 0.2, 0); b.box(1.3, 0.14, 1.3, '#33415c', 0, 0.84, 0);
    b.cyl(0.3, 0.42, 0.56, '#5b6b8c', 0, 0.5, 0);
    for (let i = 0; i < 4; i++) b.tor(0.44 - i * 0.03, 0.05, i % 2 ? '#c8752c' : '#5ff2ff', 0, 0.34 + i * 0.12, 0, { rx: PI / 2, glow: i % 2 ? 0 : 1 });
    four(b, () => {
      b.cyl(0.05, 0.05, 0.6, STEEL, 0.58, 0.5, 0.58, { seg: 8 }); b.sph(0.11, '#5ff2ff', 0.58, 0.52, 0.58, { seg: 8, glow: 1 });
      b.box(0.5, 0.1, 0.04, '#ffe23d', 0, 0.2, 0.66); b.box(0.09, 0.2, 0.04, '#ffe23d', 0.03, 0.88, 0.66, { rz: 0.4, glow: 0.8, c: 0.01 });
    });
  },
  heli(b) {
    b.box(1.3, 0.62, 1.3, '#ff7a1a', 0, 0.4, 0); b.box(1.56, 0.1, 1.56, '#e9eef4', 0, 0.8, 0);
    four(b, r => {
      b.box(1.0, 0.3, 0.04, '#24364d', 0, 0.42, 0.66); for (let i = 0; i < 4; i++) b.box(0.2, 0.22, 0.03, '#ffe9a8', -0.36 + i * 0.24, 0.42, 0.68, { glow: 0.8, c: 0 });
      b.box(1.5, 0.06, 0.04, '#ffffff', 0, 0.8, 0.78); b.sph(0.05, r % 2 ? '#ff3b30' : '#33ff88', 0.72, 0.88, 0.72, { seg: 6, glow: 1 });
      b.box(0.08, 0.2, 0.05, '#ffffff', -0.09, 0.2, 0.68); b.box(0.08, 0.2, 0.05, '#ffffff', 0.09, 0.2, 0.68); b.box(0.2, 0.06, 0.05, '#ffffff', 0, 0.2, 0.68);
    });
  },
  rocket(b) {
    b.box(1.24, 0.78, 1.24, '#dfe5ee', 0, 0.46, 0);
    four(b, () => {
      b.box(0.9, 0.12, 0.05, '#ff3b30', 0, 0.2, 0.64); b.box(0.5, 0.4, 0.04, '#39465c', 0, 0.52, 0.63);
      b.cyl(0.13, 0.13, 0.5, '#ffffff', 0.6, 0.42, 0.6); b.cone(0.13, 0.24, '#ff3b30', 0.6, 0.79, 0.6); b.cyl(0.08, 0.11, 0.08, INK, 0.6, 0.14, 0.6);
      b.sph(0.055, '#4fd0ff', 0.6, 0.55, 0.72, { seg: 6, glow: 0.8 });
      b.cyl(0.1, 0.1, 0.34, '#ff3b30', 0, 0.48, 0.7, { seg: 10 }); b.cone(0.1, 0.16, '#ffffff', 0, 0.73, 0.7, { seg: 10 });
    });
  },
  pizza(b) {
    b.box(1.34, 0.78, 1.34, '#fff1d6', 0, 0.46, 0);
    four(b, r => {
      for (let i = 0; i < 9; i++) b.box(0.149, 0.16, 0.03, ['#1faa59', '#ffffff', '#ff3b30'][i % 3], -0.596 + i * 0.149, 0.79, 0.69, { c: 0 });
      b.box(1.0, 0.3, 0.04, '#6b2f16', 0, 0.28, 0.68);
      if (r % 2 === 0) { // pizza gigante en la fachada
        b.cyl(0.36, 0.36, 0.07, '#d98a35', 0, 0.44, 0.74, { rx: PI / 2, seg: 18 }); b.cyl(0.3, 0.3, 0.08, '#ffd257', 0, 0.44, 0.75, { rx: PI / 2, seg: 18, glow: 0.25 });
        for (let i = 0; i < 6; i++) b.cyl(0.062, 0.062, 0.03, '#e2311f', Math.cos(i * 2.4) * (0.08 + i * 0.028), 0.44 + Math.sin(i * 2.4) * (0.08 + i * 0.028), 0.795, { rx: PI / 2, seg: 8 });
      } else { // horno de leña
        b.cyl(0.33, 0.33, 0.08, '#b5562b', 0, 0.36, 0.7, { rx: PI / 2, seg: 16 }); b.cyl(0.24, 0.24, 0.1, '#3a1710', 0, 0.35, 0.71, { rx: PI / 2, seg: 14 }); b.cone(0.13, 0.28, '#ff7a1a', 0, 0.32, 0.77, { seg: 7, glow: 1 }); b.cone(0.07, 0.17, '#ffe23d', 0, 0.28, 0.81, { seg: 7, glow: 1 });
      }
    });
  },
  ice(b) {
    b.box(1.34, 0.74, 1.34, '#ffb3d6', 0, 0.45, 0); b.box(1.44, 0.12, 1.44, '#ffffff', 0, 0.84, 0);
    four(b, r => {
      for (let i = 0; i < 7; i++) b.sph(0.1, '#ffffff', -0.6 + i * 0.2, 0.77 - (i % 2) * 0.05, 0.69, { seg: 6 });
      b.box(1.0, 0.32, 0.04, '#7fe3f2', 0, 0.36, 0.68, { glow: 0.35 });
      const c = [['#ff5a8a', '#fff0b8', '#8a4a22'], ['#7fe3c2', '#ff5a8a', '#fff0b8']][r % 2];
      for (let i = 0; i < 3; i++) { b.cone(0.1, 0.27, '#d9954a', -0.32 + i * 0.32, 0.3, 0.77, { rx: PI, seg: 10 }); b.sph(0.13, c[i], -0.32 + i * 0.32, 0.49, 0.77, { seg: 8 }); b.box(0.05, 0.05, 0.05, '#e2311f', -0.32 + i * 0.32, 0.63, 0.77, { c: 0 }); }
    });
  },
  clinic(b) {
    b.box(1.36, 0.8, 1.36, '#ffffff', 0, 0.46, 0);
    four(b, r => {
      b.box(1.38, 0.13, 0.03, '#2fc6a4', 0, 0.8, 0.69); b.box(1.38, 0.08, 0.03, '#2fc6a4', 0, 0.14, 0.69);
      b.cyl(0.27, 0.27, 0.06, '#ff3b30', 0, 0.47, 0.71, { rx: PI / 2, seg: 18 }); b.box(0.36, 0.12, 0.05, '#ffffff', 0, 0.47, 0.75, { glow: 0.7, c: 0.01 }); b.box(0.12, 0.36, 0.05, '#ffffff', 0, 0.47, 0.751, { glow: 0.7, c: 0.01 });
      for (const s of [-1, 1]) b.box(0.24, 0.36, 0.03, '#8fe9ff', s * 0.48, 0.47, 0.69, { glow: 0.5, c: 0 });
      if (r % 2) b.sph(0.08, '#ff3b30', 0, 0.94, 0.55, { seg: 8, glow: 1 });
    });
  },
  disco(b) {
    b.box(1.36, 0.8, 1.36, '#2a1a5e', 0, 0.46, 0);
    const cs = ['#ff3bd0', '#27f0e2', '#ffe23d', '#7d5cff'];
    four(b, r => {
      for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const h = 0.1 + ((i * 5 + r * 3) % 4) * 0.1; if (j * 0.17 < h + 0.08) b.box(0.15, 0.13, 0.03, cs[(i + r) % 4], -0.5 + i * 0.2, 0.22 + j * 0.17, 0.69, { glow: 1, c: 0 }); }
      b.box(1.3, 0.05, 0.03, cs[r], 0, 0.79, 0.69, { glow: 1, c: 0 });
      b.sph(0.17, '#e8ecff', 0.74, 0.62, 0.74, { seg: 10, glow: 0.6 }); b.cyl(0.02, 0.02, 0.22, '#ffffff', 0.74, 0.86, 0.74, { seg: 5 });
      for (let i = 0; i < 4; i++) b.box(0.07, 0.07, 0.07, cs[i], 0.74 + Math.cos(i * PI / 2) * 0.14, 0.62 + (i % 2 ? 0.07 : -0.05), 0.74 + Math.sin(i * PI / 2) * 0.14, { glow: 1, c: 0 });
    });
  },
  hotel(b) {
    b.box(1.32, 0.8, 1.32, '#3f6fd8', 0, 0.46, 0); b.box(1.46, 0.1, 1.46, '#fff1d6', 0, 0.86, 0);
    four(b, r => {
      for (let i = 0; i < 4; i++) { b.box(0.2, 0.26, 0.03, i % 3 ? '#ffe9a8' : '#27418a', -0.45 + i * 0.3, 0.58, 0.67, { glow: i % 3 ? 0.9 : 0, c: 0 }); b.box(0.26, 0.05, 0.1, '#fff1d6', -0.45 + i * 0.3, 0.42, 0.7, { c: 0.01 }); }
      if (r % 2 === 0) { b.box(0.44, 0.3, 0.05, '#7a4a22', 0, 0.24, 0.67); b.box(0.62, 0.06, 0.3, '#ff3b30', 0, 0.41, 0.8); for (const s of [-1, 1]) b.cyl(0.02, 0.02, 0.32, GOLD, s * 0.28, 0.25, 0.92, { seg: 6 }); }
      else for (let i = 0; i < 3; i++) b.add(STAR(), GOLD, -0.3 + i * 0.3, 0.24, 0.69, { glow: 0.6 });
    });
  },
  pet(b) {
    b.box(1.34, 0.76, 1.34, '#ffcf8f', 0, 0.45, 0); b.box(1.44, 0.12, 1.44, '#a8643a', 0, 0.85, 0);
    four(b, r => {
      b.box(1.0, 0.44, 0.04, '#7fd0ff', 0, 0.42, 0.68, { glow: 0.35 });
      if (r % 2 === 0) { // huella
        b.sph(0.14, '#ffffff', 0, 0.36, 0.72, { sz: 0.4, seg: 10, glow: 0.3 }); for (let i = 0; i < 4; i++) b.sph(0.062, '#ffffff', -0.18 + i * 0.12, 0.52 + (i % 3 ? 0.06 : 0), 0.72, { sz: 0.5, seg: 8, glow: 0.3 });
      } else { // cachorro asomado
        b.sph(0.17, '#c98a4a', 0, 0.4, 0.74, { seg: 12 }); b.sph(0.09, '#fff1d6', 0, 0.35, 0.87, { seg: 8 }); b.sph(0.035, INK, 0, 0.39, 0.95, { seg: 6 }); for (const s of [-1, 1]) { b.sph(0.028, INK, s * 0.07, 0.45, 0.89, { seg: 6 }); b.box(0.08, 0.19, 0.05, '#8a5527', s * 0.17, 0.43, 0.76, { rz: s * 0.25 }); }
      }
      b.cyl(0.035, 0.035, 0.34, '#ffffff', 0, 0.86, 0.75, { rz: PI / 2, seg: 8 }); for (const s of [-1, 1]) for (const t of [-1, 1]) b.sph(0.052, '#ffffff', s * 0.18, 0.86 + t * 0.035, 0.75, { seg: 6 });
    });
  },
};
// Estrella plana de cinco puntas, para el hotel
let starG; const STAR = () => { if (!starG) { const sh = new T.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, d = i % 2 ? 0.05 : 0.115; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } starG = new T.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }); if (starG.index) starG = starG.toNonIndexed(); } return starG; };
const fcache = {};
export function floorGeo(type, lvl = 1) {
  const k = type + lvl;
  if (fcache[k]) return fcache[k];
  const b = new B();
  const plate = lvl === 1 ? '#4a4152' : lvl === 2 ? '#c9d3df' : GOLD;
  b.box(1.56, 0.1, 1.56, plate, 0, 0.05, 0, lvl > 2 ? { glow: 0.25 } : {});
  FLOOR[type](b);
  if (lvl > 1) four(b, () => { b.cyl(0.055, 0.055, 0.82, plate, 0.74, 0.5, 0.74, { seg: 8, glow: lvl > 2 ? 0.3 : 0 }); if (lvl > 2) b.sph(0.1, '#fff3a6', 0.74, 0.93, 0.74, { seg: 8, glow: 1 }); });
  return fcache[k] = b.build();
}

/* ---------- AZOTEAS ---------- */
// Un icono gigante por negocio. Solo se ve en el piso de arriba, que es lo que más mira la cámara.
const flat = (pts, depth = 0.1, bevel = 0.03) => { const sh = new T.Shape(); pts.forEach((p, i) => sh[i ? 'lineTo' : 'moveTo'](...p)); return new T.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 6 }); };
const HEART = () => { const s = new T.Shape(); s.moveTo(0, -0.42); s.bezierCurveTo(-0.2, -0.24, -0.5, -0.06, -0.48, 0.18); s.bezierCurveTo(-0.46, 0.46, -0.1, 0.46, 0, 0.2); s.bezierCurveTo(0.1, 0.46, 0.46, 0.46, 0.48, 0.18); s.bezierCurveTo(0.5, -0.06, 0.2, -0.24, 0, -0.42); return new T.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 7 }); };
const BOLT = () => flat([[0.06, 0.3], [-0.16, -0.04], [-0.02, -0.04], [-0.08, -0.32], [0.16, 0.06], [0.02, 0.06], [0.12, 0.3]], 0.06, 0.02);
function dollar(b, color, x, y, z, s = 1, o = {}) { const r = 0.09 * s, t = 0.026 * s, a = PI * 1.5 - 0.35; b.tor(r, t, color, x, y + r, z, { arc: a, rz: 0.35, seg: 9, line: false, ...o }); b.tor(r, t, color, x, y - r, z, { arc: a, rz: 0.35 - PI, seg: 9, line: false, ...o }); b.box(t * 1.6, r * 5, t * 1.6, color, x, y, z, { c: 0, line: false, ...o }); }
function die(b, x, y, z, s, turn, color, pip) {
  const k = Math.SQRT1_2, h = s / 2, q = s * 0.26, p = (u, v, w, o) => b.cyl(s * 0.1, s * 0.1, 0.03, pip, u, v, w, { seg: 8, line: false, ...o });
  b.at((x - z) * k, y + h, (x + z) * k, turn - PI / 4); b.box(s, s, s, color, 0, 0, 0, { c: s * 0.16, gloss: 0.4 });
  for (const i of [-1, 0, 1]) p(i * q, i * q, h, { rx: PI / 2 }); for (const i of [-1, 1]) for (const j of [-1, 1]) p(i * q, h, j * q); p(0, h, 0); for (const i of [-1, 1]) { p(h, i * q, i * q, { rz: PI / 2 }); p(-h, i * q, -i * q, { rz: PI / 2 }); }
}
const ROOF = {
  cafe(b) {
    b.cyl(0.52, 0.42, 0.09, '#ffffff', 0, 0.06, 0, { seg: 20 }); b.lat([[0, 0], [0.24, 0], [0.33, 0.1], [0.42, 0.36], [0.44, 0.58], [0.38, 0.58], [0.36, 0.5], [0, 0.5]], '#ffffff', 0, 0.1, 0, { seg: 20, gloss: 0.6 }); b.cyl(0.436, 0.415, 0.14, '#ff3b30', 0, 0.47, 0, { seg: 20, line: false }); b.cyl(0.37, 0.37, 0.03, '#7a3f1f', 0, 0.62, 0, { seg: 18, glow: 0.2, line: false }); b.tor(0.13, 0.05, '#ffffff', 0.5, 0.4, 0, { seg: 12 });
    b.tor(0.17, 0.028, '#e8b98a', 0, 0.635, 0, { rx: PI / 2, seg: 14, glow: 0.3, line: false }); for (const s of [-1, 1]) { b.cap(0.045, 0.13, '#ffffff', s * 0.13, 0.82, 0, { rz: 0.35, glow: 0.7, seg: 7, line: false }); b.cap(0.045, 0.13, '#ffffff', s * 0.13, 0.98, 0, { rz: -0.35, glow: 0.7, seg: 7, line: false }); }
  },
  gym(b) {
    b.box(1.02, 0.07, 0.6, INK, 0, 0.04, 0, { c: 0.03 }); b.cyl(0.07, 0.07, 1.06, '#eef2f7', 0, 0.42, 0, { rz: PI / 2, seg: 10 }); b.cyl(0.085, 0.085, 0.3, '#5b6375', 0, 0.42, 0, { rz: PI / 2, seg: 10, line: false });
    for (const s of [-1, 1]) { b.cyl(0.36, 0.36, 0.17, '#ff3b30', s * 0.31, 0.42, 0, { rz: PI / 2, seg: 18 }); b.cyl(0.26, 0.26, 0.14, INK, s * 0.46, 0.42, 0, { rz: PI / 2, seg: 16 }); b.cyl(0.12, 0.12, 0.03, GOLD, s * 0.545, 0.42, 0, { rz: PI / 2, seg: 12, line: false }); }
  },
  bank(b) {
    for (let i = 0; i < 3; i++) { b.cyl(0.4, 0.4, 0.11, GOLD, 0.05 * (i % 2 ? -1 : 1), 0.06 + i * 0.115, -0.04, { seg: 20, glow: 0.2 }); b.cyl(0.405, 0.405, 0.03, '#d98a00', 0.05 * (i % 2 ? -1 : 1), 0.06 + i * 0.115, -0.04, { seg: 20, line: false }); }
    b.at(0, 0.74, 0, -PI / 4, 1, -0.45); b.cyl(0.42, 0.42, 0.13, GOLD, 0, 0, 0, { rx: PI / 2, seg: 24, glow: 0.2 }); b.tor(0.34, 0.035, '#ffe58a', 0, 0, 0.065, { seg: 22, glow: 0.4, line: false }); dollar(b, '#a86300', 0, 0, 0.085, 1.25);
  },
  casino(b) { die(b, -0.2, 0, -0.08, 0.62, 0.35, '#ffffff', '#2a1a1f'); die(b, 0.36, 0, 0.26, 0.42, -0.4, '#ff3b30', '#ffffff'); },
  pizza(b) {
    b.box(0.34, 0.3, 0.3, '#b5562b', 0, 0.12, -0.12, { c: 0.05 }); b.at(0, 0.68, 0, -PI / 4, 1, -0.42);
    b.ext('slice', () => flat([[0, -0.52], [0.42, 0.3], [-0.42, 0.3]], 0.1, 0.03), '#ffc93f', 0, 0, -0.05, { glow: 0.12, line: true }); b.cap(0.11, 0.78, '#d98a35', 0, 0.35, 0, { rz: PI / 2, seg: 10 }); for (const [x, y, l] of [[-0.2, -0.16, 0.1], [0.02, -0.5, 0.12], [0.18, -0.2, 0.09]]) b.cap(0.045, l, '#ffc93f', x, y, 0.05, { seg: 7, glow: 0.12, line: false });
    for (const [x, y, r] of [[-0.16, 0.14, 0.105], [0.17, 0.1, 0.1], [0, -0.17, 0.095]]) b.cyl(r, r, 0.05, '#e2311f', x, y, 0.09, { rx: PI / 2, seg: 12, line: false }); for (const [x, y] of [[0.03, 0.2], [0.08, -0.02], [-0.1, -0.04]]) b.sph(0.035, '#1faa59', x, y, 0.09, { seg: 6, line: false });
  },
  ice(b) {
    b.cyl(0.3, 0.36, 0.16, '#ffffff', 0, 0.08, 0, { seg: 16 }); b.lat([[0, 0], [0.1, 0], [0.3, 0.5], [0, 0.5]], '#e0a052', 0, 0.12, 0, { seg: 14 }); for (const y of [0.3, 0.44]) b.tor(0.14 + (y - 0.18) * 0.38, 0.018, '#b8742c', 0, y, 0, { rx: PI / 2, seg: 14, line: false });
    b.sph(0.35, '#ff7fb2', 0, 0.76, 0, { seg: 16 }); for (let i = 0; i < 6; i++) b.sph(0.1, '#ff7fb2', Math.cos(i * 1.05) * 0.26, 0.6, Math.sin(i * 1.05) * 0.26, { seg: 7, line: false }); b.sph(0.26, '#fff3d0', 0, 1.06, 0, { seg: 14 }); b.sph(0.085, '#e2231f', 0, 1.35, 0, { seg: 9 }); for (let i = 0; i < 7; i++) b.box(0.07, 0.025, 0.025, ['#27e0d0', '#ffe23d', '#ffffff'][i % 3], Math.sin(i * 2.1) * 0.3, 0.78 + (i % 3) * 0.08, Math.abs(Math.cos(i * 2.1)) * 0.22 + 0.1, { rz: i, c: 0, glow: 0.4, line: false });
  },
  clinic(b) {
    b.cyl(0.1, 0.3, 0.2, '#2fc6a4', 0, 0.1, 0, { seg: 14 }); b.at(0, 0.62, 0, -PI / 4, 1, -0.42); b.ext('heart', HEART, '#ff3b30', 0, 0, -0.08, { gloss: 0.4, line: true });
    b.box(0.44, 0.15, 0.06, '#ffffff', 0, 0.04, 0.16, { c: 0.02, glow: 0.3, line: false }); b.box(0.15, 0.44, 0.06, '#ffffff', 0, 0.04, 0.161, { c: 0.02, glow: 0.3, line: false });
  },
  tesla(b) {
    b.cyl(0.42, 0.48, 0.14, '#4d5d80', 0, 0.07, 0, { seg: 16 }); b.cyl(0.13, 0.17, 0.62, '#c8752c', 0, 0.44, 0, { seg: 12 }); for (let i = 0; i < 4; i++) b.tor(0.165 - i * 0.008, 0.025, '#ffb867', 0, 0.24 + i * 0.13, 0, { rx: PI / 2, seg: 12, line: false });
    b.tor(0.27, 0.11, '#aab6cc', 0, 0.8, 0, { rx: PI / 2, seg: 18, gloss: 0.7 }); b.sph(0.17, '#5ff2ff', 0, 0.92, 0, { seg: 12, glow: 1 }); for (const s of [-1, 1]) b.ext('bolt', BOLT, '#ffe23d', s * 0.47, 0.6, 0.06, { rz: -s * 0.5, glow: 0.8, line: true });
  },
  disco(b) {
    b.cyl(0.3, 0.38, 0.12, '#1b1140', 0, 0.06, 0, { seg: 14 }); b.cyl(0.07, 0.07, 0.2, STEEL, 0, 0.18, 0, { seg: 8 }); b.sph(0.43, '#c9cdf5', 0, 0.66, 0, { seg: 18, gloss: 1 });
    const cs = ['#ff5ad0', '#27f0e2', '#ffe23d', '#ffffff']; for (let j = 0; j < 4; j++) { const p = 0.35 + j * 0.42, n = [5, 9, 11, 9][j]; for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + j * 0.3; b.box(0.15, 0.15, 0.03, cs[(i * 3 + j) % 4], Math.sin(a) * Math.sin(p) * 0.425, 0.66 + Math.cos(p) * 0.425, Math.cos(a) * Math.sin(p) * 0.425, { ry: a, rx: 0, c: 0, glow: (i + j) % 2 ? 1 : 0.45, line: false }); } }
    b.cyl(0.07, 0.07, 0.06, GOLD, 0, 1.1, 0, { seg: 10 });
  },
  hotel(b) {
    b.cyl(0.52, 0.56, 0.12, '#7a2f1c', 0, 0.06, 0, { seg: 20 }); b.cyl(0.49, 0.49, 0.05, '#ffe58a', 0, 0.14, 0, { seg: 20, line: false }); b.lat([[0.44, 0], [0.44, 0.08], [0.39, 0.26], [0.26, 0.4], [0.1, 0.46], [0, 0.46]], GOLD, 0, 0.16, 0, { seg: 20, gloss: 1, glow: 0 }); b.cyl(0.05, 0.05, 0.1, STEEL, 0, 0.65, 0, { seg: 8 }); b.sph(0.1, '#ff3b30', 0, 0.74, 0, { seg: 10 });
  },
  heli(b) {
    b.cyl(0.62, 0.62, 0.03, '#ffcf1f', 0, 0.02, 0, { seg: 22, line: false }); b.cyl(0.52, 0.52, 0.035, '#5b6b8c', 0, 0.022, 0, { seg: 22, line: false }); b.sph(0.29, '#ff3b30', 0, 0.42, 0.06, { seg: 14, sz: 1.2 }); b.sph(0.21, '#8fe9ff', 0, 0.45, 0.26, { seg: 12, line: false, gloss: 1 }); b.cone(0.13, 0.55, '#ff3b30', 0, 0.46, -0.42, { rx: -PI / 2, seg: 10 }); b.box(0.06, 0.24, 0.16, '#ffffff', 0, 0.56, -0.64, { c: 0.02 });
    b.cyl(0.04, 0.04, 0.16, INK, 0, 0.75, 0.04, { seg: 8 }); for (const a of [0.5, 0.5 + PI / 2]) b.box(1.18, 0.035, 0.11, '#ffffff', 0, 0.84, 0.04, { ry: a, c: 0.012, line: true }); b.sph(0.065, GOLD, 0, 0.86, 0.04, { seg: 8, line: false }); for (const s of [-1, 1]) { b.cap(0.035, 0.5, INK, s * 0.22, 0.07, 0.06, { rx: PI / 2, seg: 7 }); b.cyl(0.02, 0.02, 0.16, INK, s * 0.2, 0.15, 0.06, { rz: -s * 0.2, seg: 5 }); }
  },
  rocket(b) {
    b.cyl(0.42, 0.48, 0.12, '#39465c', 0, 0.06, 0, { seg: 14 }); b.cyl(0.13, 0.18, 0.1, INK, 0, 0.17, 0, { seg: 10 }); b.lat([[0, 0], [0.17, 0], [0.26, 0.2], [0.28, 0.42], [0.23, 0.68], [0, 0.7]], '#ffffff', 0, 0.2, 0, { seg: 16 }); b.lat([[0.235, 0], [0.16, 0.2], [0.07, 0.36], [0, 0.4]], '#ff3b30', 0, 0.86, 0, { seg: 16 }); b.sph(0.045, GOLD, 0, 1.27, 0, { seg: 7 });
    b.tor(0.115, 0.03, '#ff3b30', 0, 0.68, 0.255, { rx: -0.1, seg: 14, line: false }); b.sph(0.1, '#4fd0ff', 0, 0.68, 0.235, { sz: 0.5, seg: 10, glow: 0.35, line: false }); for (let i = 0; i < 3; i++) { const a = PI / 3 + i * PI * 2 / 3; b.ext('fin', () => flat([[0, 0.34], [0.26, -0.02], [0.26, -0.16], [0, 0]], 0.05, 0.015), '#ff3b30', Math.cos(a) * 0.22, 0.34, -Math.sin(a) * 0.22, { ry: a, line: true }); }
  },
  pet(b) {
    const c = '#d99a55', d = '#8a5527';
    b.cyl(0.5, 0.52, 0.08, '#ff3b30', 0, 0.04, 0, { seg: 18 }); b.sph(0.31, c, 0, 0.36, -0.06, { seg: 13, sy: 1.12 }); b.sph(0.2, '#fff1d6', 0, 0.36, 0.09, { seg: 11, sy: 1.15, line: false }); b.sph(0.34, c, 0, 0.82, 0.02, { seg: 15 }); b.sph(0.17, '#fff1d6', 0, 0.73, 0.28, { seg: 11, sx: 1.15, sy: 0.85 }); b.sph(0.065, INK, 0, 0.81, 0.42, { seg: 8, sx: 1.2, line: false }); b.cap(0.045, 0.08, '#ff6b7d', 0, 0.61, 0.38, { rx: -0.3, seg: 7, line: false });
    eyes(b, { hy: 0.86, hr: 0.34, z: 0.02, y: 0.12, x: 0.42, s: 0.24, mood: 0 }); b.tor(0.23, 0.045, '#00b3a4', 0, 0.58, 0, { rx: PI / 2 + 0.1, seg: 14, line: false }); b.cyl(0.07, 0.07, 0.03, GOLD, 0, 0.5, 0.25, { rx: PI / 2 - 0.3, seg: 10, glow: 0.3, line: false });
    for (const s of [-1, 1]) { b.cap(0.1, 0.24, d, s * 0.33, 0.82, 0, { rz: s * 0.42, seg: 9, sz: 0.7 }); b.cap(0.08, 0.16, c, s * 0.17, 0.2, 0.22, { seg: 8 }); b.sph(0.1, '#fff1d6', s * 0.17, 0.12, 0.28, { seg: 8, sz: 1.2 }); } b.cap(0.06, 0.2, d, 0.24, 0.42, -0.3, { rz: -0.7, seg: 7 });
  },
};
const rcache = {};
export function roofGeo(type) { if (rcache[type]) return rcache[type]; const b = new B({ lod: 0.9 }); b.at(0, 0, 0, -PI / 4); ROOF[type](b); return rcache[type] = b.build(); }

/* ---------- PERSONAJES ---------- */
// Proporción de muñeco: cabeza grande, cuerpo redondo, manos y pies gordos. Se leen bien aunque midan un dedo en pantalla.
const TORSO = [[0, 0], [0.8, 0], [1, 0.16], [0.98, 0.4], [0.8, 0.74], [0.46, 0.95], [0, 1]];
const dark = (c, k) => '#' + new T.Color(c).multiplyScalar(k).getHexString();
// Punto de la cara: devuelve la z sobre la esfera de la cabeza
const onHead = (r, x, y) => Math.sqrt(Math.max(0.01, r * r - x * x - y * y));
function eyes(b, { hy, hr, z = 0, x = 0.36, y = 0.06, s = 0.3, brow = INK, mood = 1, limb, white = '#ffffff', look = 0 }) {
  const ex = hr * x, ey = hr * y, e = hr * s, ez = z + onHead(hr, ex, ey) - hr * 0.1;
  for (const q of [-1, 1]) {
    b.sph(e, white, q * ex, hy + ey, ez, { sy: 1.22, sz: 0.55, ry: q * 0.32, seg: 10, limb, line: false, gloss: 0 });
    b.sph(e * 0.6, '#1d1016', q * ex * 0.86 + look, hy + ey - e * 0.05, ez + e * 0.34, { sy: 1.2, sz: 0.5, ry: q * 0.2, seg: 9, limb, line: false, gloss: 0 });
    b.sph(e * 0.21, '#ffffff', q * ex * 0.86 + look + e * 0.2, hy + ey + e * 0.34, ez + e * 0.62, { seg: 5, limb, line: false, glow: 1 });
    if (mood) b.box(hr * 0.56, hr * 0.17, hr * 0.2, brow, q * ex, hy + ey + e * 1.18, ez + e * 0.22, { rz: q * 0.42 * mood, ry: q * 0.25, c: hr * 0.07, limb, line: false });
  }
}
function human(b, o) {
  const { skin, shirt, pants, shoes = INK, sole = '#ffffff', hy = 1.2, hr = 0.37, w = 0.31, h = 0.6, lean = 0.42 } = o, head = o.head = [0.13, 0.86], sl = o.sleeve || shirt;
  for (const s of [-1, 1]) {
    const leg = [s, 0.42], arm = [-s * 0.9, 0.82];
    b.cap(0.115, 0.16, pants, s * 0.15, 0.27, 0, { limb: leg }); b.sph(0.155, shoes, s * 0.16, 0.115, 0.07, { sy: 0.68, sz: 1.35, limb: leg, seg: 10 }); b.box(0.27, 0.06, 0.42, sole, s * 0.16, 0.035, 0.07, { limb: leg, c: 0.025, line: false });
    b.cap(0.1, 0.2, sl, s * (w + 0.06), 0.68, 0.02, { rz: s * lean, limb: arm }); b.sph(0.115, o.hand || skin, s * (w + 0.17), 0.49, 0.05, { limb: arm, seg: 9 });
    if (!o.noEars) b.sph(hr * 0.24, skin, s * hr * 0.98, hy - 0.03, 0, { limb: head, seg: 7, sx: 0.7 });
  }
  b.lat(TORSO, shirt, 0, 0.3, 0, { sx: w, sy: h, sz: w * 0.86 }); b.lat([[0, 0], [0.84, 0], [1.02, 0.12], [1.02, 0.26], [0, 0.26]], pants, 0, 0.29, 0, { sx: w, sy: h, sz: w * 0.86, line: false });
  b.sph(hr, skin, 0, hy, 0, { seg: 16, sy: 0.95, limb: head });
}
// Franja que rodea un cuerpo torneado
const band = (b, r, y, h, c, sz = 0.86, o = {}) => b.cyl(r, r, h, c, 0, y, 0, { seg: 16, sz, line: false, ...o });

export const ENEMY_GEO = {
  rival() { // vendedor de la competencia
    const b = new B({ lod: 0.72 }), o = { skin: '#f0b088', shirt: '#ffffff', pants: '#35507a', shoes: '#2f3a56' }; human(b, o); const H = o.head, G = '#17b357', hy = 1.2, hr = 0.37;
    b.lat([[0, 0], [0.86, 0], [1.05, 0.14], [1.04, 0.4], [0.92, 0.62], [0, 0.62]], G, 0, 0.31, 0.022, { sx: 0.31, sy: 0.6, sz: 0.275, line: false }); b.box(0.3, 0.13, 0.06, dark(G, 0.72), 0, 0.46, 0.27, { c: 0.02, line: false }); b.box(0.09, 0.1, 0.05, '#ffffff', 0.06, 0.52, 0.28, { c: 0.01 });
    b.dome(hr * 1.06, G, 0, hy + 0.06, -0.01, { limb: H }); b.cyl(hr * 1.07, hr * 1.07, 0.07, dark(G, 0.8), 0, hy + 0.07, -0.01, { limb: H, seg: 16, line: false }); b.lat([[0, 0], [1, 0], [1, 0.12], [0, 0.2]], G, 0, hy + 0.05, 0.27, { sx: 0.29, sy: 0.32, sz: 0.27, rx: 0.12, limb: H }); b.sph(0.05, '#ffffff', 0, hy + 0.45, 0, { limb: H, seg: 6 });
    b.cyl(0.115, 0.115, 0.03, '#ffffff', 0, hy + 0.2, 0.335, { rx: PI / 2 - 0.55, seg: 12, limb: H, line: false }); b.box(0.12, 0.035, 0.03, '#ff3b30', 0, hy + 0.205, 0.352, { rx: -0.55, rz: 0.6, c: 0.01, limb: H });
    eyes(b, { hy, hr, y: -0.1, limb: H, brow: '#5a2e1a', mood: 0 }); b.sph(0.07, '#e39a74', 0, hy - 0.12, 0.37, { limb: H, seg: 8, line: false }); for (const s of [-1, 1]) b.cap(0.05, 0.12, '#5a2e1a', s * 0.095, hy - 0.2, 0.325, { rz: PI / 2 + s * 0.35, limb: H, seg: 7, line: false });
    const A = [-0.9, 0.82]; b.cyl(0.03, 0.03, 0.62, '#b97a3c', 0.5, 0.78, 0.12, { limb: A, seg: 6 }); b.box(0.52, 0.38, 0.07, '#ffffff', 0.5, 1.18, 0.12, { limb: A, c: 0.03 }); b.box(0.44, 0.3, 0.09, '#ff3b30', 0.5, 1.18, 0.12, { limb: A, c: 0.03, line: false }); b.box(0.3, 0.06, 0.11, '#ffffff', 0.5, 1.23, 0.12, { limb: A, c: 0.01 }); b.box(0.18, 0.06, 0.11, '#ffe23d', 0.5, 1.12, 0.12, { limb: A, c: 0.01 });
    return b.build();
  },
  gang() { // banda rival
    const b = new B({ lod: 0.72 }), P2 = '#7a42e8', o = { skin: '#b9794f', shirt: P2, pants: '#2b2540', shoes: '#ffffff', sole: '#ff3b30', w: 0.33, hand: '#b9794f' }; human(b, o); const H = o.head, hy = 1.2, hr = 0.37;
    b.sph(hr * 1.14, P2, 0, hy + 0.03, -0.075, { seg: 16, limb: H }); b.sph(hr * 0.98, '#b9794f', 0, hy - 0.01, 0.045, { seg: 14, limb: H, line: false }); b.tor(hr * 0.93, 0.05, dark(P2, 0.72), 0, hy + 0.02, 0.1, { rx: -0.12, seg: 18, limb: H, line: false }); b.cone(0.16, 0.24, P2, 0, hy + 0.32, -0.3, { rx: -0.9, seg: 10, limb: H });
    b.lat([[0, 0], [0.7, 0.06], [1, 0.55], [1.02, 1], [0, 1]], '#ff3b30', 0, hy - 0.34, 0.075, { sx: hr * 0.94, sy: 0.27, sz: hr * 0.98, limb: H, line: false }); b.cone(0.14, 0.2, '#ff3b30', 0, hy - 0.4, 0.3, { rx: PI + 0.25, seg: 4, limb: H, line: false }); for (const [x, y] of [[-0.16, -0.17], [0, -0.23], [0.16, -0.17]]) b.sph(0.026, '#ffffff', x, hy + y, 0.075 + onHead(hr, x, y) - 0.005, { seg: 5, limb: H, line: false });
    eyes(b, { hy, hr, z: 0.05, y: 0.12, limb: H, mood: 1.1 });
    b.tor(0.19, 0.035, GOLD, 0, 0.8, 0.16, { rx: 0.45, glow: 0.25, line: false, seg: 14 }); b.cyl(0.075, 0.075, 0.04, GOLD, 0, 0.66, 0.3, { rx: PI / 2 - 0.2, glow: 0.35, seg: 10, line: false }); b.box(0.34, 0.14, 0.08, dark(P2, 0.78), 0, 0.45, 0.255, { c: 0.04, line: false });
    b.lat([[0, 0], [0.035, 0], [0.035, 0.22], [0.075, 0.6], [0.085, 0.82], [0.05, 0.9], [0, 0.9]], '#e0a45c', 0.5, 0.5, 0.05, { rx: 0.95, limb: [-0.9, 0.82], seg: 9 }); b.cyl(0.043, 0.043, 0.16, '#ffffff', 0.5, 0.55, 0.13, { rx: 0.95, limb: [-0.9, 0.82], seg: 8, line: false });
    return b.build();
  },
  inspector() {
    const b = new B({ lod: 0.72 }), Cq = '#5b6b86', o = { skin: '#f6cfae', shirt: Cq, pants: '#39445a', shoes: '#2a2230', w: 0.29, hy: 1.25 }; human(b, o); const H = o.head, hy = 1.25, hr = 0.37;
    b.lat([[0, 0.06], [1.2, 0], [1.12, 0.1], [1.0, 0.36], [0, 0.4]], Cq, 0, 0.22, 0, { sx: 0.31, sy: 0.8, sz: 0.27 }); band(b, 0.325, 0.5, 0.07, '#3b465c'); b.box(0.1, 0.09, 0.05, GOLD, 0, 0.5, 0.285, { c: 0.02, glow: 0.2, line: false });
    b.box(0.2, 0.26, 0.05, '#ffffff', 0, 0.74, 0.225, { rx: -0.28, c: 0.01 }); b.box(0.085, 0.24, 0.05, '#ff3b30', 0, 0.71, 0.255, { rx: -0.22, c: 0.02, line: false }); for (const s of [-1, 1]) b.box(0.13, 0.26, 0.06, dark(Cq, 0.8), s * 0.13, 0.76, 0.215, { rz: s * 0.4, rx: -0.3, c: 0.03, line: false });
    b.cyl(0.52, 0.52, 0.05, '#39445a', 0, hy + 0.2, 0, { limb: H, seg: 20, rx: 0.06 }); b.lat([[0, 0], [1, 0], [0.92, 0.6], [0.8, 0.95], [0.4, 0.86], [0, 0.8]], '#39445a', 0, hy + 0.2, -0.01, { sx: 0.32, sy: 0.32, sz: 0.34, limb: H }); b.cyl(0.33, 0.33, 0.08, '#ff3b30', 0, hy + 0.27, -0.01, { limb: H, seg: 16, line: false });
    eyes(b, { hy, hr, y: -0.04, s: 0.24, limb: H, brow: '#8a8f99', mood: 0.9 }); for (const s of [-1, 1]) b.tor(0.125, 0.022, INK, s * 0.135, hy - 0.015, 0.385, { seg: 14, limb: H, ry: s * 0.2, line: false }); b.box(0.06, 0.025, 0.03, INK, 0, hy, 0.4, { c: 0.01, limb: H });
    b.sph(0.062, '#e7ab88', 0, hy - 0.11, 0.39, { limb: H, seg: 8, line: false }); for (const s of [-1, 1]) b.cap(0.045, 0.1, '#a9aeb9', s * 0.085, hy - 0.19, 0.335, { rz: PI / 2 + s * 0.5, limb: H, seg: 7, line: false });
    const A = [0.9, 0.82]; b.box(0.42, 0.54, 0.06, '#c4813c', -0.42, 0.72, 0.3, { rx: -0.45, limb: A, c: 0.03 }); b.box(0.34, 0.43, 0.04, '#ffffff', -0.42, 0.72, 0.335, { rx: -0.45, limb: A, c: 0.01 }); b.box(0.16, 0.07, 0.07, STEEL, -0.42, 0.96, 0.23, { rx: -0.45, limb: A, c: 0.02 }); for (let i = 0; i < 3; i++) b.box(0.24, 0.035, 0.03, i ? '#8a93a5' : '#ff3b30', -0.42, 0.81 - i * 0.085, 0.325 + i * 0.041, { rx: -0.45, limb: A, c: 0 });
    return b.build();
  },
  van() { // furgón blindado: solo cruza la plaza una vez por partida
    const b = new B({ lod: 0.72 }); b.box(1.5, 1.3, 1.9, GOLD, 0, 1.04, -0.38, { c: 0.14, gloss: 0.6, glow: 0.12 }); b.box(1.4, 0.95, 0.95, '#ffe58a', 0, 0.87, 0.98, { c: 0.17, gloss: 0.6 }); b.box(1.16, 0.4, 0.97, '#7fd3ea', 0, 1.1, 1.0, { c: 0.07, glow: 0.35, line: false }); b.box(1.56, 0.22, 2.96, '#4a4152', 0, 0.38, 0.06, { c: 0.06 });
    for (const s of [-1, 1]) { for (const z of [-0.85, 0.95]) { b.cyl(0.35, 0.35, 0.26, INK, s * 0.72, 0.35, z, { rz: PI / 2, seg: 14 }); b.cyl(0.16, 0.16, 0.28, '#ffffff', s * 0.72, 0.35, z, { rz: PI / 2, seg: 10, line: false }); } b.sph(0.12, '#fff6cf', s * 0.45, 0.62, 1.46, { seg: 8, glow: 1 }); b.cyl(0.4, 0.4, 0.06, '#ffffff', s * 0.76, 1.1, -0.4, { rz: PI / 2, seg: 18, line: false }); dollar(b, '#1c9d52', s * 0.81, 1.1, -0.4, 1, { ry: s * PI / 2, glow: 0.3 }); for (const z of [-1.1, 0.32]) b.box(0.08, 1.2, 0.09, '#a86b00', s * 0.76, 1.04, z, { c: 0.02, line: false }); }
    b.cyl(0.32, 0.32, 0.08, '#a86b00', 0, 1.1, -1.35, { rx: PI / 2, seg: 16 }); b.box(0.5, 0.08, 0.06, '#ffffff', 0, 1.1, -1.41, { c: 0.02, line: false }); b.box(0.08, 0.5, 0.06, '#ffffff', 0, 1.1, -1.41, { c: 0.02, line: false }); b.sph(0.17, '#ff3b30', 0, 1.74, 0.2, { sy: 0.8, seg: 10, glow: 0.9 });
    return b.build();
  },
  brute() { // matón
    const b = new B({ lod: 0.72 }), sk = '#dd9464', R3 = '#ff3b30', H = [0.08, 1.6];
    for (const s of [-1, 1]) {
      const leg = [s * 0.8, 0.66], arm = [-s * 0.8, 1.55];
      b.cap(0.23, 0.2, '#35426a', s * 0.29, 0.42, 0, { limb: leg, seg: 11 }); b.sph(0.27, '#2a2230', s * 0.31, 0.17, 0.12, { sy: 0.68, sz: 1.35, limb: leg, seg: 11 }); b.box(0.46, 0.09, 0.72, '#ffffff', s * 0.31, 0.05, 0.12, { limb: leg, c: 0.04, line: false });
      b.sph(0.31, sk, s * 0.7, 1.55, 0, { seg: 12 }); b.cap(0.2, 0.36, sk, s * 0.86, 1.22, 0.05, { limb: arm, rz: s * 0.2, seg: 11 }); b.cyl(0.2, 0.22, 0.14, '#ffffff', s * 0.95, 0.94, 0.09, { limb: arm, rz: s * 0.15, seg: 12 }); b.sph(0.31, R3, s * 0.98, 0.72, 0.13, { limb: arm, seg: 13, sy: 0.95 }); b.sph(0.13, R3, s * 0.78, 0.78, 0.33, { limb: arm, seg: 8 });
      b.sph(0.09, sk, s * 0.34, 1.95, 0.06, { seg: 7, limb: H, sx: 0.7 });
    }
    b.lat([[0, 0], [0.62, 0], [0.78, 0.2], [1, 0.62], [0.94, 0.84], [0.5, 1], [0, 1.02]], '#ffffff', 0, 0.72, 0, { sx: 0.72, sy: 1.04, sz: 0.5, seg: 18 }); b.lat([[0, 0], [0.64, 0], [0.7, 0.1], [0.7, 0.22], [0, 0.22]], '#35426a', 0, 0.68, 0, { sx: 0.74, sy: 0.9, sz: 0.53, seg: 18, line: false });
    b.cyl(0.19, 0.19, 0.1, GOLD, 0, 0.86, 0.39, { rx: PI / 2, seg: 14, glow: 0.25 }); b.box(0.16, 0.05, 0.05, '#a86b00', 0, 0.86, 0.455, { c: 0.01 });
    b.sph(0.17, R3, 0, 1.42, 0.45, { sy: 0.95, sz: 0.4, seg: 12, line: false, gloss: 0 }); b.box(0.17, 0.13, 0.09, R3, 0, 1.28, 0.465, { c: 0.02, line: false }); for (const s of [-1, 1]) b.sph(0.046, '#ffffff', s * 0.065, 1.42, 0.51, { seg: 7, sz: 0.5, line: false, gloss: 0 });   // calavera
    b.sph(0.34, sk, 0, 1.96, 0.1, { seg: 16, limb: H }); b.lat([[0, 0], [0.6, 0.02], [0.98, 0.4], [1.02, 0.8], [0.96, 1], [0, 1]], '#5a2e1a', 0, 1.6, 0.12, { sx: 0.34, sy: 0.33, sz: 0.36, limb: H, line: false }); b.box(0.2, 0.06, 0.06, '#ffffff', 0, 1.79, 0.475, { c: 0.02, limb: H, line: false });
    for (let i = 0; i < 4; i++) b.cone(0.1, 0.26, '#ffcf1f', 0, 2.34 - i * i * 0.022, 0.2 - i * 0.13, { rx: -0.25 - i * 0.25, seg: 6, limb: H }); eyes(b, { hy: 1.96, hr: 0.34, z: 0.1, y: 0.04, s: 0.26, mood: 1.15, brow: '#5a2e1a', limb: H }); b.sph(0.075, dark(sk, 0.86), 0, 1.89, 0.45, { seg: 8, limb: H, line: false });
    return b.build();
  },
  case() { // maletín corporativo
    const b = new B({ lod: 0.72 }), br = '#b5602c', J = [0.1, 0.65];
    b.box(1.02, 0.4, 0.56, br, 0, 0.5, 0, { c: 0.12 }); b.box(1.02, 0.4, 0.56, br, 0, 1.0, -0.17, { rx: -0.6, c: 0.12, limb: J }); b.box(0.86, 0.14, 0.46, '#7a1022', 0, 0.68, 0.02, { c: 0.05, line: false }); b.box(0.84, 0.08, 0.44, '#4a0a18', 0, 0.85, -0.05, { rx: -0.6, c: 0.03, limb: J, line: false });
    b.lat([[0, 0], [1, 0], [0.9, 0.6], [0, 1]], '#ff6b7d', 0.04, 0.73, 0.18, { sx: 0.2, sy: 0.1, sz: 0.3, line: false });
    for (let i = 0; i < 6; i++) { b.cone(0.075, 0.18, '#ffffff', -0.375 + i * 0.15, 0.76, 0.235, { seg: 5, line: false }); if (i < 5) b.cone(0.07, 0.17, '#ffffff', -0.3 + i * 0.15, 0.92, 0.17, { seg: 5, rx: PI - 0.5, limb: J, line: false }); }
    for (const s of [-1, 1]) { const leg = [s, 0.36];
      for (const y of [0.36, 0.64]) b.sph(0.085, GOLD, s * 0.46, y, 0.23, { seg: 7, glow: 0.15, line: false }); b.box(0.16, 0.16, 0.07, GOLD, s * 0.3, 0.52, 0.285, { c: 0.03, glow: 0.2 });
      b.sph(0.18, '#ffffff', s * 0.23, 1.23, 0.0, { seg: 12, limb: J }); b.sph(0.1, '#1d1016', s * 0.21, 1.22, 0.125, { seg: 9, limb: J, line: false }); b.sph(0.034, '#ffffff', s * 0.21 + 0.035, 1.28, 0.205, { seg: 5, glow: 1, limb: J, line: false }); b.box(0.28, 0.08, 0.14, '#5a2a10', s * 0.23, 1.38, 0.06, { rz: s * 0.45, c: 0.03, limb: J });
      b.cap(0.07, 0.14, '#2a2230', s * 0.25, 0.23, 0, { limb: leg }); b.sph(0.14, '#2a2230', s * 0.26, 0.09, 0.07, { sy: 0.62, sz: 1.4, limb: leg, seg: 9 }); }
    b.tor(0.15, 0.04, '#6b3416', 0, 0.46, 0.3, { seg: 12, arc: PI, rx: PI, line: false }); b.box(0.3, 0.02, 0.36, '#ffffff', -0.26, 0.79, 0.12, { rx: 0.35, rz: 0.35 }); b.box(0.28, 0.02, 0.32, '#ffffff', 0.3, 0.8, 0.14, { rx: 0.3, rz: -0.3 }); b.box(0.16, 0.025, 0.05, '#ff3b30', 0.3, 0.82, 0.2, { rx: 0.3, rz: -0.3 });
    return b.build();
  },
  bomb() { // bomba con patas
    const b = new B({ lod: 0.72 }), K = '#332a52';
    b.sph(0.5, K, 0, 0.76, 0, { seg: 18, gloss: 1 }); b.sph(0.11, '#8d82b8', -0.23, 1.06, 0.26, { seg: 8, sy: 1.3, rz: 0.6, line: false }); b.cyl(0.17, 0.2, 0.17, STEEL, 0, 1.27, 0, { seg: 12 }); b.cyl(0.21, 0.21, 0.05, dark(STEEL, 0.75), 0, 1.2, 0, { seg: 12, line: false });
    b.cap(0.035, 0.12, '#f0d2a0', 0.03, 1.41, 0, { rz: -0.35, seg: 6 }); b.cap(0.035, 0.1, '#f0d2a0', 0.12, 1.52, 0, { rz: -1, seg: 6 }); b.ico(0.15, '#ff8a1f', 0.22, 1.56, 0, { glow: 1 }); b.ico(0.09, '#fff3a6', 0.22, 1.56, 0.08, { glow: 1, line: false });
    b.tor(0.5, 0.055, '#ff3b30', 0, 0.6, 0, { rx: PI / 2, sz: 1, seg: 20, line: false }); eyes(b, { hy: 0.8, hr: 0.5, x: 0.34, y: 0.1, s: 0.3, brow: '#ff3b30', mood: 1.15 });
    for (let i = 0; i < 5; i++) b.box(0.075, 0.09, 0.05, '#ffffff', -0.16 + i * 0.08, 0.63, 0.485 - Math.abs(i - 2) * 0.012, { c: 0.01 });
    for (const s of [-1, 1]) { const leg = [s, 0.36]; b.cap(0.065, 0.12, '#ffcf1f', s * 0.19, 0.24, 0, { limb: leg, seg: 8 }); b.sph(0.16, '#ff3b30', s * 0.2, 0.1, 0.07, { sy: 0.62, sz: 1.4, limb: leg, seg: 10 }); b.sph(0.12, '#ffffff', s * 0.56, 0.72, 0.06, { limb: [-s, 0.85], seg: 9 }); }
    return b.build();
  },
  thief() { // ladrón con antifaz y saco
    const b = new B({ lod: 0.72 }), sk = '#f6c9a2', o = { skin: sk, shirt: '#ffffff', pants: '#2b2440', shoes: '#ff3b30', sleeve: '#2b2440', hand: '#2b2440', w: 0.3 }; human(b, o); const H = o.head, hy = 1.2, hr = 0.37;
    for (const [y, r] of [[0.5, 0.318], [0.62, 0.312], [0.74, 0.27]]) band(b, r, y, 0.065, '#2b2440');
    b.lat([[0, 0], [0.98, 0], [1.03, 0.3], [1.0, 0.46], [0, 0.46]], '#2b2440', 0, hy - 0.05, 0.012, { sx: hr, sy: 0.38, sz: hr, limb: H, line: false }); eyes(b, { hy, hr, z: 0.03, y: 0.08, limb: H, mood: 0, look: 0.03 });
    b.dome(hr * 1.08, '#2b2440', 0, hy + 0.15, -0.02, { limb: H }); b.cyl(hr * 1.11, hr * 1.13, 0.11, '#ff3b30', 0, hy + 0.19, -0.01, { limb: H, seg: 20 }); b.sph(0.1, '#ff3b30', 0, hy + 0.54, -0.02, { limb: H, seg: 8 });
    b.sph(0.06, '#ea9d78', 0, hy - 0.12, 0.375, { limb: H, seg: 8, line: false }); b.box(0.16, 0.035, 0.03, '#7a3b22', 0.04, hy - 0.23, 0.31, { rz: 0.25, limb: H, c: 0.01 });
    b.lat([[0, 0], [0.7, 0.02], [1, 0.3], [0.92, 0.6], [0.36, 0.86], [0.3, 0.92], [0.5, 1.06], [0, 1.04]], '#e2bb72', 0, 0.42, -0.52, { sx: 0.44, sy: 0.92, sz: 0.4, seg: 14 }); b.tor(0.14, 0.035, '#a86b2a', 0, 1.24, -0.52, { rx: PI / 2, seg: 10, line: false });
    b.cyl(0.21, 0.21, 0.05, '#17b357', 0, 0.76, -0.905, { rx: PI / 2 + 0.1, seg: 14, glow: 0.3, line: false }); dollar(b, '#ffffff', 0, 0.76, -0.94, 0.8, { ry: PI, glow: 0.5 });
    return b.build();
  },
  /* Jefes: miden ~2 y se escalan */
  mono() { // mono de la Selva: chaleco, fez y un plátano
    const b = new B({ lod: 0.72 }), F = '#8f5a34', D2 = '#6e4226', C2 = '#f3cda0', H = [0.13, 0.8], hy = 1.1, hr = 0.38;
    for (const s of [-1, 1]) {
      const leg = [s, 0.4], arm = [-s * 1.1, 0.78]; b.cap(0.1, 0.16, F, s * 0.17, 0.27, 0, { limb: leg, rz: s * 0.25 }); b.sph(0.15, C2, s * 0.21, 0.1, 0.09, { sy: 0.6, sz: 1.5, limb: leg, seg: 9 });
      b.cap(0.085, 0.36, F, s * 0.4, 0.58, 0.04, { rz: s * 0.4, limb: arm }); b.sph(0.13, C2, s * 0.52, 0.32, 0.09, { limb: arm, seg: 9 });
      b.sph(0.19, F, s * hr * 1.08, hy + 0.04, -0.03, { limb: H, seg: 10, sz: 0.55 }); b.sph(0.12, '#ffb08f', s * hr * 1.1, hy + 0.04, 0.045, { limb: H, seg: 8, sz: 0.4, line: false }); b.sph(0.19, C2, s * 0.14, hy + 0.06, 0.235, { limb: H, seg: 10, sy: 1.12, sz: 0.9, line: false });
    }
    b.lat(TORSO, F, 0, 0.3, 0, { sx: 0.29, sy: 0.56, sz: 0.26 }); b.sph(0.19, C2, 0, 0.52, 0.13, { sy: 1.2, sz: 0.75, seg: 10, line: false }); for (const s of [-1, 1]) b.box(0.17, 0.4, 0.4, '#e8433a', s * 0.21, 0.58, 0.02, { c: 0.07, rz: -s * 0.1, line: false });
    b.sph(hr, F, 0, hy, 0, { seg: 15, limb: H }); b.sph(0.23, C2, 0, hy - 0.16, 0.24, { limb: H, seg: 12, sx: 1.22, sy: 0.82, sz: 0.82 }); b.box(0.24, 0.035, 0.05, D2, 0, hy - 0.215, 0.425, { limb: H, c: 0.01, line: false }); for (const s of [-1, 1]) b.sph(0.03, D2, s * 0.05, hy - 0.08, 0.425, { limb: H, seg: 5, line: false }); b.box(0.13, 0.055, 0.05, '#ffffff', 0, hy - 0.245, 0.42, { limb: H, c: 0.01, line: false });
    eyes(b, { hy, hr, x: 0.38, y: 0.2, s: 0.25, limb: H, brow: D2, mood: 0.8 }); b.cyl(0.15, 0.2, 0.2, '#e8433a', 0.05, hy + 0.42, -0.03, { limb: H, seg: 12, rz: -0.12 }); b.cyl(0.03, 0.03, 0.1, '#ffcf1f', 0.06, hy + 0.55, -0.03, { limb: H, seg: 5, line: false }); b.box(0.05, 0.18, 0.05, '#ffcf1f', 0.2, hy + 0.45, 0.05, { limb: H, c: 0.01, line: false });
    for (let i = 0; i < 9; i++) { const a = -0.5 + i * 0.44, R = 0.24; b.sph(0.062 - i * 0.002, i % 2 ? F : D2, 0.02 + i * 0.012, 0.62 + Math.sin(a) * R + (i < 3 ? -0.1 + i * 0.05 : 0), -0.46 - Math.cos(a) * R * 0.9, { seg: 6, line: false }); } b.cap(0.055, 0.2, D2, 0, 0.44, -0.32, { rx: 1.1, seg: 6, line: false });
    b.tor(0.2, 0.062, '#ffd21f', 0.62, 0.42, 0.2, { arc: 2.4, seg: 8, ry: 1.2, limb: [-1.1, 0.78] }); return b.build();
  },
  boss0() { // Don Fajardo, dueño del barrio
    const b = new B(), sk = '#cf8b5c', N0 = '#ff6a00', K = '#221d34', H = [0.07, 1.6];
    for (const s of [-1, 1]) {
      const leg = [s * 0.8, 0.62], arm = [-s * 0.8, 1.5];
      b.cap(0.23, 0.18, K, s * 0.28, 0.4, 0, { limb: leg, seg: 12 }); b.box(0.05, 0.3, 0.24, N0, s * 0.5, 0.42, 0, { limb: leg, c: 0.02, line: false }); b.sph(0.27, '#ffffff', s * 0.3, 0.17, 0.12, { sy: 0.68, sz: 1.4, limb: leg, seg: 12 }); b.box(0.46, 0.1, 0.74, N0, s * 0.3, 0.05, 0.12, { limb: leg, c: 0.04, line: false });
      b.cap(0.23, 0.42, N0, s * 0.82, 1.18, 0.04, { limb: arm, rz: s * 0.26, seg: 12 }); b.box(0.07, 0.56, 0.12, '#ffffff', s * 1.02, 1.18, 0.05, { limb: arm, rz: s * 0.26, c: 0.03, line: false }); b.cyl(0.2, 0.22, 0.12, '#ffffff', s * 0.93, 0.83, 0.06, { limb: arm, rz: s * 0.2, seg: 12 }); b.sph(0.24, sk, s * 0.96, 0.66, 0.09, { limb: arm, seg: 12 });
      for (let i = 0; i < 3; i++) b.sph(0.075, GOLD, s * 0.96 + (i - 1) * 0.135, 0.62, 0.29, { limb: arm, seg: 7, glow: 0.35, line: false }); b.sph(0.1, sk, s * 0.42, 1.98, 0.06, { seg: 8, limb: H, sx: 0.7 }); b.sph(0.045, GOLD, s * 0.45, 1.88, 0.1, { seg: 6, glow: 0.6, limb: H, line: false });
    }
    b.lat([[0, 0], [0.8, 0], [1, 0.22], [0.98, 0.5], [0.86, 0.8], [0.48, 1], [0, 1.02]], N0, 0, 0.62, 0, { sx: 0.72, sy: 1.12, sz: 0.56, seg: 20 }); b.lat([[0, 0], [0.84, 0], [1.02, 0.16], [0, 0.16]], K, 0, 0.6, 0, { sx: 0.72, sy: 1.12, sz: 0.56, seg: 20, line: false });
    b.lat([[0, 0], [1, 0], [1.02, 0.35], [0.98, 0.7], [0.7, 1], [0, 1]], '#ffffff', 0, 0.86, 0.2, { sx: 0.24, sy: 0.78, sz: 0.39, line: false });   // camiseta
    b.tor(0.33, 0.07, GOLD, 0, 1.4, 0.36, { rx: 0.35, glow: 0.3, seg: 18 }); b.cyl(0.21, 0.21, 0.1, GOLD, 0, 1.05, 0.6, { rx: PI / 2, glow: 0.35, seg: 16 }); dollar(b, '#a86300', 0, 1.05, 0.655, 0.72);
    b.sph(0.42, sk, 0, 2.0, 0.08, { seg: 18, limb: H }); b.sph(0.36, sk, 0, 1.84, 0.12, { seg: 14, sy: 0.7, limb: H, line: false });
    b.box(0.68, 0.2, 0.12, '#1d1016', 0, 2.06, 0.46, { c: 0.05, limb: H }); for (const s of [-1, 1]) { b.box(0.15, 0.04, 0.03, '#8fe9ff', s * 0.17, 2.1, 0.53, { rz: 0.5, glow: 0.8, c: 0.01, limb: H }); b.cap(0.075, 0.18, '#2b1810', s * 0.14, 1.85, 0.49, { rz: PI / 2 + s * 0.35, limb: H, seg: 8, line: false }); }
    b.sph(0.1, dark(sk, 0.86), 0, 1.95, 0.52, { seg: 9, limb: H, line: false }); b.box(0.22, 0.08, 0.06, '#ffffff', 0, 1.74, 0.46, { c: 0.02, limb: H, line: false }); b.box(0.07, 0.08, 0.07, GOLD, 0.05, 1.74, 0.465, { glow: 0.5, c: 0.01, limb: H });
    b.dome(0.46, K, 0, 2.24, 0.02, { seg: 18, limb: H }); b.cyl(0.465, 0.465, 0.12, N0, 0, 2.25, 0.02, { seg: 18, limb: H, line: false }); b.lat([[0, 0], [1, 0], [1, 0.1], [0, 0.18]], GOLD, 0, 2.27, 0.38, { sx: 0.36, sy: 0.4, sz: 0.27, rx: -0.28, limb: H }); b.cyl(0.13, 0.13, 0.05, GOLD, 0, 2.5, 0.36, { rx: PI / 2 - 0.6, seg: 12, glow: 0.3, limb: H, line: false }); b.cap(0.035, 0.22, '#e9dcc0', 0.22, 1.73, 0.56, { rx: 1.3, rz: -0.4, seg: 6, limb: H }); b.sph(0.045, '#ff5a1f', 0.27, 1.75, 0.72, { glow: 1, seg: 6, limb: H, line: false });
    return b.build();
  },
  boss1() { // Doña Virtudes, inspectora
    const b = new B(), sk = '#f6cfae', T1 = '#1f8f93', H = [0.07, 1.62], GR = '#e9e6f2';
    for (const s of [-1, 1]) {
      const leg = [s * 0.8, 0.62], arm = [-s * 0.8, 1.48];
      b.cap(0.14, 0.32, '#f0c39c', s * 0.2, 0.42, 0, { limb: leg, seg: 10 }); b.sph(0.18, '#ff3b30', s * 0.21, 0.13, 0.12, { sy: 0.62, sz: 1.6, limb: leg, seg: 10 }); b.cone(0.06, 0.2, '#a81710', s * 0.21, 0.09, -0.12, { rx: PI, limb: leg, seg: 6, line: false });
      b.sph(0.24, T1, s * 0.5, 1.5, 0, { seg: 11 }); b.cap(0.16, 0.44, T1, s * 0.66, 1.16, 0.04, { limb: arm, rz: s * 0.24, seg: 11 }); b.cyl(0.16, 0.18, 0.1, '#ffffff', s * 0.77, 0.82, 0.07, { limb: arm, rz: s * 0.2, seg: 12 }); b.sph(0.18, sk, s * 0.79, 0.68, 0.1, { limb: arm, seg: 11 });
    }
    b.lat([[0, 0], [1, 0], [0.98, 0.18], [0.74, 0.42], [0.8, 0.62], [0.88, 0.8], [0.5, 1], [0, 1.02]], T1, 0, 0.6, 0, { sx: 0.58, sy: 1.12, sz: 0.46, seg: 20 }); band(b, 0.45, 1.06, 0.1, '#2a2230', 0.8); b.cyl(0.09, 0.09, 0.06, GOLD, 0, 1.06, 0.37, { rx: PI / 2, glow: 0.3, seg: 12, line: false });
    b.box(0.3, 0.46, 0.08, '#ffffff', 0, 1.42, 0.35, { rx: -0.14, c: 0.03, line: false }); b.box(0.13, 0.42, 0.07, '#ff3b30', 0, 1.36, 0.4, { rx: -0.14, c: 0.03, line: false }); for (const s of [-1, 1]) b.box(0.18, 0.5, 0.09, dark(T1, 0.76), s * 0.18, 1.42, 0.34, { rz: s * 0.32, rx: -0.14, c: 0.03 });
    b.cyl(0.11, 0.11, 0.05, GOLD, -0.36, 1.34, 0.33, { rx: PI / 2, ry: -0.4, glow: 0.4, seg: 5 });
    b.sph(0.48, GR, 0, 2.14, -0.1, { seg: 18, limb: H }); b.sph(0.42, sk, 0, 2.03, 0.07, { seg: 18, limb: H, line: false }); b.sph(0.25, GR, 0, 2.62, -0.14, { seg: 13, limb: H }); b.tor(0.17, 0.05, '#ff3b30', 0, 2.46, -0.12, { rx: PI / 2, limb: H, seg: 12, line: false }); b.cyl(0.03, 0.03, 0.7, '#ff3b30', 0, 2.62, -0.14, { rz: 1.2, limb: H, seg: 6 });
    for (const s of [-1, 1]) { b.sph(0.2, GR, s * 0.24, 2.32, 0.27, { seg: 10, sy: 0.6, rz: -s * 0.5, limb: H, line: false }); b.sph(0.055, GOLD, s * 0.43, 1.86, 0.1, { seg: 7, glow: 0.4, limb: H, line: false }); b.sph(0.075, '#ff9d86', s * 0.26, 1.88, 0.38, { sz: 0.5, seg: 8, limb: H, line: false, gloss: 0 }); }
    eyes(b, { hy: 2.03, hr: 0.42, z: 0.07, y: 0.04, s: 0.27, brow: '#9a94a8', mood: 1.1, limb: H }); for (const s of [-1, 1]) { b.tor(0.165, 0.034, '#ff3b30', s * 0.165, 2.05, 0.49, { seg: 16, ry: s * 0.18, limb: H, line: false }); b.cone(0.05, 0.13, '#ff3b30', s * 0.32, 2.17, 0.44, { rz: -s * 0.9, seg: 5, limb: H, line: false }); }
    b.sph(0.07, '#e7ab88', 0, 1.93, 0.5, { seg: 8, limb: H, line: false }); b.box(0.22, 0.07, 0.06, '#d3142c', 0, 1.79, 0.42, { c: 0.03, limb: H, line: false });
    // sello gigante
    const A = [-0.8, 1.48]; b.lat([[0, 0], [0.13, 0], [0.09, 0.2], [0.07, 0.62], [0.12, 0.78], [0.2, 0.9], [0.2, 1.02], [0.1, 1.14], [0, 1.16]], '#b5602c', 0.86, 0.5, 0.42, { limb: A, seg: 14 }); b.box(0.86, 0.26, 0.64, '#6b3416', 0.86, 0.42, 0.42, { limb: A, c: 0.08 }); b.box(0.84, 0.12, 0.62, '#ff3b30', 0.86, 0.26, 0.42, { limb: A, glow: 0.4, c: 0.04 });
    return b.build();
  },
  boss2() { // Monopolio S. A.: gólem de edificios
    const b = new B(), wall = '#46398a', win = ['#ffe27a', '#5ff2ff', '#ff5ad0'], K = '#1a1430', H = [0.05, 1.75];
    const tower = (w, h, d, x, y, z, limb) => {
      b.box(w, h, d, wall, x, y, z, { limb, c: 0.09 }); b.box(w + 0.07, 0.08, d + 0.07, '#6d5bc0', x, y + h / 2 - 0.02, z, { limb, c: 0.03, line: false });
      const nx = Math.max(2, Math.round(w / 0.19)), ny = Math.max(2, Math.round(h / 0.22));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if ((i * 7 + j * 5 + nx) % 4) b.box(w / nx * 0.6, h / ny * 0.52, 0.03, win[(i + j * 2) % 3], x - w / 2 + 0.03 + (i + 0.5) * (w - 0.06) / nx, y - h / 2 + (j + 0.5) * h / ny - 0.03, z + d / 2, { limb, glow: 0.9, c: 0 });
    };
    for (const s of [-1, 1]) {
      const leg = [s * 0.7, 0.66], arm = [-s * 0.7, 1.6];
      tower(0.44, 0.58, 0.46, s * 0.32, 0.4, 0, leg); b.box(0.54, 0.2, 0.74, K, s * 0.33, 0.1, 0.1, { limb: leg, c: 0.08 }); tower(0.46, 0.84, 0.48, s * 0.92, 1.26, 0.05, arm); b.sph(0.32, '#6d5bc0', s * 0.95, 0.66, 0.1, { limb: arm, seg: 12 }); for (let i = 0; i < 3; i++) b.sph(0.1, '#8b78e0', s * 0.95 + (i - 1) * 0.17, 0.62, 0.36, { limb: arm, seg: 7, line: false });
      b.cyl(0.3, 0.34, 0.16, '#6d5bc0', s * 0.9, 1.74, 0.03, { limb: arm, seg: 8 }); b.cone(0.2, 0.42, '#ff5ad0', s * 0.9, 2.0, 0.03, { limb: arm, glow: 0.7, seg: 6 }); b.cyl(0.1, 0.12, 0.4, '#2c2352', s * 0.42, 1.9, -0.34, { seg: 8 }); b.sph(0.12, '#ff8a1f', s * 0.42, 2.12, -0.34, { glow: 1, seg: 8 });
    }
    tower(1.28, 1.1, 0.9, 0, 1.22, 0, [0, 0]); b.box(0.8, 0.5, 0.07, K, 0, 1.24, 0.45, { c: 0.06 }); b.cyl(0.27, 0.27, 0.12, GOLD, 0, 1.24, 0.5, { rx: PI / 2, glow: 0.5, seg: 18 }); dollar(b, '#8a5200', 0, 1.24, 0.565, 0.95);
    b.box(0.82, 0.68, 0.68, '#6d5bc0', 0, 2.08, 0.08, { c: 0.16, limb: H }); b.box(0.66, 0.3, 0.1, K, 0, 2.14, 0.4, { c: 0.08, limb: H, line: false });
    for (const s of [-1, 1]) b.box(0.24, 0.15, 0.06, '#ff3b30', s * 0.17, 2.14, 0.455, { glow: 1, rz: s * 0.32, c: 0.05, limb: H, line: false }); b.tor(0.2, 0.035, GOLD, 0.18, 2.14, 0.48, { glow: 0.4, seg: 16, limb: H, line: false }); b.cyl(0.012, 0.012, 0.5, GOLD, 0.37, 1.9, 0.45, { glow: 0.4, seg: 5, limb: H });
    for (let i = 0; i < 6; i++) b.box(0.1, 0.12, 0.06, '#ffffff', -0.275 + i * 0.11, 1.86, 0.43, { glow: 0.3, c: 0.015, limb: H, line: false });
    b.cyl(0.68, 0.68, 0.09, K, 0, 2.46, 0.06, { seg: 22, limb: H }); b.lat([[0, 0], [0.92, 0], [0.86, 0.3], [1, 0.94], [0.94, 1], [0, 0.98]], K, 0, 2.48, 0.06, { sx: 0.46, sy: 0.66, sz: 0.46, seg: 20, limb: H }); b.cyl(0.435, 0.435, 0.15, '#ff3b30', 0, 2.6, 0.06, { seg: 20, glow: 0.25, limb: H, line: false }); b.box(0.2, 0.17, 0.06, GOLD, 0, 2.6, 0.49, { glow: 0.5, c: 0.03, limb: H, line: false });
    return b.build();
  },
  boss3() { // Don Gorilón: camina sobre los nudillos, con corbata y corona de hojas
    const b = new B(), F = '#4b4763', L = '#625d80', SK = '#8d7f8a', HN = '#6f6270', P2 = '#c9c6da', H = [0.07, 1.5];
    for (const s of [-1, 1]) {
      const leg = [s * 0.7, 0.62], arm = [-s * 0.7, 1.5]; b.sph(0.33, F, s * 0.36, 0.52, -0.3, { limb: leg, seg: 13, sy: 1.15 }); b.sph(0.25, HN, s * 0.4, 0.15, -0.12, { sy: 0.6, sz: 1.45, limb: leg, seg: 11 });
      b.sph(0.42, F, s * 0.72, 1.5, 0.06, { seg: 14 }); b.cap(0.27, 0.42, F, s * 0.96, 1.08, 0.2, { limb: arm, rz: s * 0.22, seg: 12 }); b.cap(0.29, 0.24, L, s * 1.03, 0.6, 0.32, { limb: arm, seg: 12, rx: -0.15 }); b.cyl(0.29, 0.29, 0.13, '#ffffff', s * 1.03, 0.4, 0.34, { limb: arm, seg: 14 }); b.sph(0.045, '#ffcf1f', s * 1.24, 0.4, 0.48, { limb: arm, seg: 6, glow: 0.5, line: false }); b.sph(0.3, HN, s * 1.03, 0.2, 0.38, { limb: arm, seg: 12, sy: 0.72 }); for (let i = 0; i < 3; i++) b.sph(0.1, HN, s * 1.03 + (i - 1) * 0.17, 0.12, 0.62, { limb: arm, seg: 7, line: false });
      b.sph(0.11, SK, s * 0.4, 1.78, 0.42, { seg: 8, limb: H, sx: 0.6 });
    }
    b.lat([[0, 0], [0.66, 0], [0.8, 0.22], [1, 0.62], [0.96, 0.86], [0.55, 1.04], [0, 1.08]], F, 0, 0.42, -0.04, { sx: 0.82, sy: 1.22, sz: 0.62, seg: 20, rx: 0.22 }); b.sph(0.62, P2, 0, 1.22, -0.32, { sx: 0.95, sy: 0.95, sz: 0.62, seg: 14, line: false });   // lomo plateado
    b.sph(0.52, SK, 0, 1.12, 0.32, { sx: 1.05, sy: 0.86, sz: 0.62, seg: 14 }); for (const s of [-1, 1]) b.sph(0.27, '#9d8f99', s * 0.24, 1.2, 0.5, { seg: 11, sz: 0.62, sy: 0.85, line: false });
    b.box(0.2, 0.15, 0.12, '#ff3b30', 0, 1.44, 0.68, { c: 0.05 }); b.lat([[0, 0], [0.5, 0.12], [1, 0.78], [0.6, 1], [0, 1]], '#ff3b30', 0, 0.78, 0.71, { sx: 0.17, sy: 0.62, sz: 0.06, seg: 10 }); for (const y of [0.95, 1.12]) b.box(0.24, 0.05, 0.05, '#ffd21f', 0, y, 0.765, { rz: 0.5, c: 0.01, line: false });
    b.sph(0.43, F, 0, 1.86, 0.36, { seg: 17, limb: H, sy: 1.08 }); b.sph(0.26, L, 0, 2.18, 0.24, { seg: 12, limb: H, sy: 1.05, line: false }); b.sph(0.32, SK, 0, 1.9, 0.54, { seg: 14, limb: H, sx: 1.08, sy: 0.8, sz: 0.7, line: false }); b.sph(0.32, SK, 0, 1.68, 0.6, { seg: 14, limb: H, sx: 1.12, sy: 0.76, sz: 0.86 });
    b.box(0.7, 0.13, 0.2, F, 0, 2.05, 0.7, { c: 0.06, limb: H }); for (const s of [-1, 1]) { b.sph(0.05, '#2a1a1f', s * 0.08, 1.8, 0.86, { limb: H, seg: 7, sx: 1.3, line: false }); b.cone(0.055, 0.13, '#ffffff', s * 0.17, 1.625, 0.855, { limb: H, seg: 6, line: false }); } b.box(0.48, 0.075, 0.06, '#2a1a1f', 0, 1.575, 0.845, { limb: H, c: 0.02, line: false }); b.box(0.12, 0.08, 0.05, '#ffcf1f', 0.05, 1.575, 0.875, { limb: H, c: 0.01, glow: 0.5, line: false });
    eyes(b, { hy: 1.86, hr: 0.43, z: 0.4, x: 0.36, y: 0.14, s: 0.22, limb: H, brow: F, mood: 1.2, white: '#ffe9a0' });
    for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; b.sph(0.13, ['#3fb868', '#2f9e57', '#56c96f'][i % 3], Math.sin(a) * 0.35, 2.17 + Math.cos(a) * 0.03, 0.26 + Math.cos(a) * 0.33, { limb: H, seg: 7, sy: 1.5, sz: 0.5, ry: a, rx: 0.2, line: false }); } for (const s of [-1, 0, 1]) b.sph(0.085, s ? '#ff5a8a' : '#ffcf1f', s * 0.2, 2.22, 0.6 - Math.abs(s) * 0.06, { limb: H, seg: 7, line: false }); b.cone(0.09, 0.32, '#ffcf1f', 0, 2.42, 0.4, { limb: H, seg: 6, line: false, glow: 0.3 });
    return b.build();
  },
};

/* ---------- OBJETOS ---------- */
export const ITEM_GEO = {
  bill() { const b = new B(); b.box(0.5, 0.17, 0.29, '#38c96b', 0, 0, 0, { c: 0.03, glow: 0.3 }); b.box(0.13, 0.19, 0.31, '#fff6cf', 0, 0, 0, { c: 0.01, glow: 0.35 }); for (const s of [-1, 1]) for (const t of [-1, 1]) b.cyl(0.07, 0.07, 0.02, '#c9ffd2', s * 0.155, t * 0.085, 0, { seg: 8, glow: 0.4 }); return b.build(); },
  box() { const b = new B(); b.box(0.52, 0.44, 0.52, '#dfa05a', 0, 0, 0, { c: 0.05, glow: 0.12 }); b.box(0.13, 0.455, 0.535, '#ffe08a', 0, 0, 0, { c: 0.01, glow: 0.3 }); b.box(0.2, 0.14, 0.545, '#ff3b30', 0.14, -0.08, 0, { c: 0.01 }); b.box(0.08, 0.05, 0.55, '#ffffff', 0.14, -0.08, 0, { c: 0.01 }); return b.build(); },
  bell() { const b = new B(); b.cyl(0.09, 0.09, 1.04, '#eef2f7', 0, 0, 0, { rz: PI / 2, seg: 8 }); for (const s of [-1, 1]) { b.cyl(0.43, 0.43, 0.2, INK, s * 0.42, 0, 0, { rz: PI / 2, seg: 16 }); b.cyl(0.33, 0.33, 0.16, '#ff3b30', s * 0.58, 0, 0, { rz: PI / 2, seg: 16 }); b.cyl(0.13, 0.13, 0.04, GOLD, s * 0.67, 0, 0, { rz: PI / 2, seg: 10, glow: 0.3, line: false }); } return b.build(); },
  ingot() { const b = new B(); b.box(0.46, 0.22, 0.26, GOLD, 0, 0, 0, { c: 0.07, glow: 0.35 }); b.box(0.28, 0.23, 0.12, '#ffe58a', 0, 0, 0, { c: 0.02, glow: 0.5 }); return b.build(); },
  rocket() { const b = new B(); b.lat([[0, 0], [0.09, 0], [0.13, 0.14], [0.12, 0.4], [0, 0.4]], '#ffffff', 0, 0, -0.24, { rx: PI / 2, seg: 12 }); b.lat([[0.12, 0], [0.08, 0.14], [0, 0.24]], '#ff3b30', 0, 0, 0.15, { rx: PI / 2, seg: 12 }); b.cyl(0.133, 0.133, 0.05, '#4fd0ff', 0, 0, 0.0, { rx: PI / 2, seg: 12, glow: 0.5, line: false }); for (let i = 0; i < 3; i++) b.box(0.05, 0.24, 0.18, '#ff3b30', Math.sin(i * 2.09) * 0.14, Math.cos(i * 2.09) * 0.14, -0.18, { rz: -i * 2.09, line: true }); b.sph(0.1, '#ffd21f', 0, 0, -0.29, { glow: 1, seg: 7, line: false }); return b.build(); },
  ticket() { const b = new B(); b.box(0.44, 0.06, 0.62, '#ffffff', 0, 0, 0, { c: 0.01, glow: 0.45, line: true }); b.box(0.32, 0.075, 0.13, '#ff3b30', 0, 0, 0.17, { c: 0.01, glow: 0.7 }); for (const z of [-0.02, -0.12, -0.22]) b.box(z < -0.2 ? 0.18 : 0.32, 0.075, 0.045, '#7b8494', z < -0.2 ? -0.07 : 0, 0, z, { c: 0.01 }); return b.build(); },
  pizza() { const b = new B(); b.tor(0.42, 0.075, '#d98a35', 0, 0, 0, { rx: PI / 2, seg: 18, glow: 0.1, line: false }); b.cyl(0.49, 0.45, 0.08, '#d98a35', 0, -0.02, 0, { seg: 18, line: 'only' }); b.cyl(0.42, 0.42, 0.09, '#ffc93f', 0, 0.01, 0, { seg: 18, glow: 0.35, line: false }); for (let i = 0; i < 6; i++) b.cyl(0.08, 0.08, 0.04, '#e2311f', Math.cos(i * 1.05) * 0.23, 0.07, Math.sin(i * 1.05) * 0.23, { seg: 9, glow: 0.2 }); for (let i = 0; i < 3; i++) b.sph(0.035, '#1faa59', Math.cos(i * 2.1 + 0.5) * 0.12, 0.07, Math.sin(i * 2.1 + 0.5) * 0.12, { seg: 5 }); return b.build(); },
  scoop() { const b = new B(); b.sph(0.28, '#ff8fc0', 0, 0.05, 0, { seg: 12, glow: 0.15 }); b.sph(0.19, '#fff3d0', 0.03, 0.27, 0.02, { seg: 10, glow: 0.15 }); b.sph(0.06, '#e2231f', 0.04, 0.48, 0.02, { seg: 7 }); b.cone(0.2, 0.44, '#e0a052', 0, -0.26, 0, { rx: PI, seg: 10 }); return b.build(); },
  bag() { const b = new B(); b.box(0.54, 0.42, 0.24, '#c4572e', 0, 0, 0, { c: 0.07, glow: 0.1 }); for (const s of [-1, 1]) { b.box(0.08, 0.435, 0.26, '#ffd21f', s * 0.15, 0, 0, { c: 0.01, glow: 0.2 }); b.sph(0.04, '#ffffff', s * 0.15, 0.06, 0.14, { seg: 6, glow: 0.4 }); } b.tor(0.09, 0.025, INK, 0, 0.21, 0, { arc: PI, seg: 8 }); return b.build(); },
  dog() {
    const b = new B({ lod: 0.8 }), c = '#d99a55', d = '#8a5527'; b.cap(0.18, 0.32, c, 0, 0.38, -0.04, { rx: PI / 2, seg: 11 }); b.sph(0.25, c, 0, 0.7, 0.3, { seg: 14 }); b.sph(0.13, '#fff1d6', 0, 0.63, 0.5, { seg: 10, sx: 1.1, sy: 0.85, line: false }); b.sph(0.055, INK, 0, 0.7, 0.61, { seg: 7, line: false }); b.cap(0.035, 0.07, '#ff6b7d', 0, 0.54, 0.57, { rx: -0.4, seg: 6, line: false });
    eyes(b, { hy: 0.73, hr: 0.25, z: 0.3, y: 0.14, x: 0.42, s: 0.26, mood: 0 }); for (const s of [-1, 1]) { b.cap(0.075, 0.17, d, s * 0.25, 0.7, 0.27, { rz: s * 0.45, seg: 8, sz: 0.7 }); for (const t of [-1, 1]) { b.cap(0.065, 0.13, c, s * 0.11, 0.2, t * 0.19 - 0.02, { seg: 7 }); b.sph(0.08, '#fff1d6', s * 0.11, 0.07, t * 0.19, { seg: 7, sz: 1.25, line: false }); } } b.tor(0.18, 0.04, '#ff3b30', 0, 0.52, 0.2, { rx: 0.9, seg: 12, glow: 0.2, line: false }); b.cap(0.045, 0.2, d, 0, 0.62, -0.3, { rx: -0.6, seg: 7, line: true }); return b.build();
  },
  laser() { const b = new B(); b.box(0.1, 0.1, 1, '#ffffff', 0, 0, 0.5, { c: 0, glow: 1, line: false }); for (const s of [-1, 1]) { b.box(0.07, 0.07, 1, '#ff3bd0', s * 0.085, 0, 0.5, { c: 0, glow: 1, line: false }); } return b.build(); },
  safe() { const b = new B(); b.box(1.5, 1.5, 1.4, '#4f6180', 0, 0.8, 0, { c: 0.17, gloss: 0.3 }); b.box(1.2, 1.2, 0.1, '#6f84a8', 0, 0.8, 0.69, { c: 0.05, line: false }); for (const s of [-1, 1]) for (const t of [-1, 1]) b.sph(0.06, GOLD, s * 0.48, 0.8 + t * 0.48, 0.74, { seg: 7, line: false }); b.cyl(0.33, 0.33, 0.14, GOLD, 0, 0.8, 0.78, { rx: PI / 2, seg: 18, glow: 0.25 }); for (let i = 0; i < 3; i++) { b.box(0.8, 0.08, 0.08, '#fff1d6', 0, 0.8, 0.87, { rz: i * PI / 3, c: 0.01, line: false }); for (const s of [-1, 1]) b.sph(0.07, '#ff3b30', Math.cos(i * PI / 3) * 0.4 * s, 0.8 + Math.sin(i * PI / 3) * 0.4 * s, 0.87, { seg: 7, line: false }); } for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(0.26, 0.12, 0.26, INK, x * 0.55, 0.05, z * 0.5); return b.build(); },
  drone() { const b = new B(); b.sph(0.2, '#ff7a1a', 0, 0, 0, { sy: 0.65, seg: 12 }); b.sph(0.09, '#5ff2ff', 0, -0.02, 0.15, { glow: 1, seg: 8, line: false }); for (const x of [-1, 1]) for (const z of [-1, 1]) { b.box(0.06, 0.05, 0.3, INK, x * 0.17, 0.04, z * 0.17, { ry: x * z * PI / 4 }); b.cyl(0.18, 0.18, 0.025, '#e9f3ff', x * 0.27, 0.1, z * 0.27, { seg: 11, glow: 0.4 }); b.sph(0.035, '#ff3b30', x * 0.27, 0.13, z * 0.27, { seg: 5, line: false }); } return b.build(); },
};
export function rockGeo() {
  const b = new B();
  b.ico(0.42, '#9a94a8', 0, 0.2, 0, { sy: 0.8, ry: 0.4 }); b.ico(0.28, '#bdb8ca', 0.32, 0.13, 0.12, { ry: 1.3 }); b.ico(0.2, '#7d778a', -0.3, 0.1, 0.22, { ry: 2 }); b.sph(0.09, '#6fcf5f', -0.12, 0.05, 0.42, { seg: 6, sy: 0.8, line: false }); b.sph(0.07, '#57b64d', 0.02, 0.04, 0.45, { seg: 6, sy: 0.8, line: false });
  return b.build();
}
// Corona del campeón: remata la torre al ganar
export function crownGeo() {
  const b = new B(); b.cyl(0.74, 0.66, 0.34, GOLD, 0, 0.2, 0, { seg: 22, gloss: 0.8 }); b.tor(0.68, 0.075, '#ffe27a', 0, 0.06, 0, { rx: PI / 2, seg: 24, glow: 0.3 }); b.cyl(0.6, 0.6, 0.1, '#d3142c', 0, 0.36, 0, { seg: 18, line: false });
  for (let i = 0; i < 6; i++) { const a = i * PI / 3, x = Math.cos(a), z = Math.sin(a); b.cone(0.27, 0.62, GOLD, x * 0.6, 0.62, z * 0.6, { seg: 6, gloss: 0.8 }); b.sph(0.13, i % 2 ? '#ff3b30' : '#ffffff', x * 0.62, 0.98, z * 0.62, { seg: 10 }); b.sph(0.095, i % 2 ? '#27e0d0' : '#ff3b30', Math.cos(a + PI / 6) * 0.72, 0.24, Math.sin(a + PI / 6) * 0.72, { seg: 9, line: false }); }
  return b.build();
}

/* ---------- PORTADORES ---------- */
// Cada uno devuelve {root, tray, top, anim(t, vel)}: 'top' es la altura donde se apoya la torre.
const part = (fn, x = 0, y = 0, z = 0, base = null) => { const b = new B(); fn(b); const m = mesh(b.build(), true, base || undefined); m.receiveShadow = false; /* siempre están a la sombra de la torre: así se les ve la cara */ m.position.set(x, y, z); return m; };
const tray = y => part(b => { b.box(1.66, 0.15, 1.66, '#ff3b30', 0, -0.01, 0, { c: 0.07 }); b.box(1.42, 0.05, 1.42, '#ffd9a0', 0, 0.075, 0, { c: 0.02, line: false }); four(b, () => { b.sph(0.075, GOLD, 0.74, 0.0, 0.74, { seg: 8, glow: 0.2, line: false }); }); }, 0, y, 0);
// Los ojos van aparte para poder parpadear
const blink = (y, hr, z, o = {}) => part(b => eyes(b, { hy: 0, hr, z: 0, mood: 0, ...o }), 0, y, z);
const wink = (e, t) => { const k = t % 3.4; e.scale.y = k < 0.13 || (k > 0.3 && k < 0.4 && t % 10 < 3.4) ? 0.12 : 1; };

export const CARRIER = {
  bici() {
    const g = new T.Group(), sk = '#d99a6c', N0 = '#ff7a1a', F = '#00b3a4';
    const wheel = z => part(b => { b.tor(0.36, 0.075, INK, 0, 0, 0, { ry: PI / 2, seg: 24 }); b.tor(0.29, 0.024, '#ffffff', 0, 0, 0, { ry: PI / 2, seg: 20, line: false }); for (let i = 0; i < 4; i++) b.cyl(0.013, 0.013, 0.6, '#dfe6ee', 0, 0, 0, { rx: i * PI / 4, seg: 5 }); b.cyl(0.07, 0.07, 0.16, GOLD, 0, 0, 0, { rz: PI / 2, seg: 10, line: false }); }, 0, 0.42, z);
    const w1 = wheel(-0.62), w2 = wheel(0.66);
    const frame = part(b => {
      const t = { seg: 9, line: true };
      b.cyl(0.055, 0.055, 0.78, F, 0, 0.62, -0.28, { rx: 1.05, ...t }); b.cyl(0.055, 0.055, 0.86, F, 0, 0.8, 0.12, { rx: 1.5, ...t }); b.cyl(0.055, 0.055, 0.72, F, 0, 0.62, 0.18, { rx: -0.95, ...t }); b.cyl(0.05, 0.05, 0.68, F, 0, 0.7, 0.58, { rx: -0.25, ...t });
      b.lat([[0, 0], [0.8, 0], [1, 0.4], [0.7, 1], [0, 1]], INK, 0, 0.94, -0.32, { sx: 0.17, sy: 0.1, sz: 0.24 }); b.cyl(0.035, 0.035, 0.64, STEEL, 0, 1.06, 0.5, { rz: PI / 2, seg: 8 }); for (const s of [-1, 1]) b.cap(0.055, 0.1, '#ff3b30', s * 0.3, 1.06, 0.5, { rz: PI / 2, seg: 8 });
      b.cyl(0.11, 0.09, 0.12, STEEL, 0, 0.93, 0.68, { rx: PI / 2, seg: 12 }); b.sph(0.09, '#fff3a6', 0, 0.93, 0.74, { glow: 1, seg: 9, line: false }); b.box(0.36, 0.05, 0.4, F, 0, 0.84, 0.72, { rx: 0.1, c: 0.02, line: true }); b.box(0.1, 0.08, 0.06, '#ff3b30', 0, 0.84, -0.6, { glow: 0.7, c: 0.02 }); b.cyl(0.14, 0.14, 0.05, STEEL, 0.06, 0.5, 0.06, { rz: PI / 2, seg: 12 });
    });
    const body = part(b => {
      b.lat(TORSO, N0, 0, 1.0, -0.2, { sx: 0.32, sy: 0.72, sz: 0.27, rx: 0.1 }); b.lat([[0, 0], [0.84, 0], [1.02, 0.12], [1.02, 0.24], [0, 0.24]], '#35507a', 0, 0.99, -0.2, { sx: 0.32, sy: 0.72, sz: 0.27, rx: 0.1, line: false }); b.cyl(0.322, 0.325, 0.075, '#fff6a8', 0, 1.34, -0.17, { rx: 0.1, sz: 0.86, seg: 16, glow: 0.7, line: false });
      for (const s of [-1, 1]) b.box(0.065, 0.36, 0.05, '#fff6a8', s * 0.13, 1.5, 0.06, { rx: -0.28, glow: 0.7, c: 0.01 });
      b.sph(0.36, sk, 0, 1.86, 0.02, { seg: 18, sy: 0.98 }); for (const s of [-1, 1]) b.sph(0.08, sk, s * 0.35, 1.82, 0.02, { seg: 7, sx: 0.7 });
      b.dome(0.385, '#ffffff', 0, 2.0, 0, { seg: 18, sy: 0.92 }); b.cyl(0.39, 0.39, 0.06, '#ff3b30', 0, 2.02, 0, { seg: 18, line: false }); b.lat([[0, 0], [1, 0], [1, 0.1], [0, 0.18]], '#ffffff', 0, 2.03, 0.27, { sx: 0.3, sy: 0.3, sz: 0.22, rx: -0.1 }); b.cap(0.05, 0.34, '#ff3b30', 0, 2.3, 0.0, { rx: PI / 2, seg: 8, line: false }); for (const s of [-1, 1]) { b.cap(0.035, 0.24, '#ff3b30', s * 0.17, 2.25, 0, { rx: PI / 2, seg: 7, line: false }); b.box(0.035, 0.26, 0.04, INK, s * 0.32, 1.8, 0.08, { rz: s * 0.25, c: 0.01 }); }
      b.sph(0.06, '#c98058', 0, 1.79, 0.37, { seg: 8, line: false }); b.tor(0.1, 0.024, '#7a2b1a', 0, 1.71, 0.325, { arc: PI, rz: PI, seg: 10, line: false }); for (const s of [-1, 1]) b.sph(0.06, '#ff8f70', s * 0.24, 1.73, 0.26, { seg: 7, sz: 0.5, gloss: 0, line: false });
      for (const s of [-1, 1]) { b.sph(0.13, N0, s * 0.33, 1.52, -0.14, { seg: 9 }); b.cap(0.1, 0.34, N0, s * 0.43, 1.74, -0.1, { rz: -s * 0.24, seg: 10 }); b.cap(0.085, 0.24, sk, s * 0.49, 2.1, -0.08, { seg: 9 }); b.sph(0.125, '#ffffff', s * 0.49, 2.33, -0.08, { seg: 10 }); b.box(0.2, 0.05, 0.2, '#35507a', s * 0.49, 2.24, -0.08, { c: 0.02, line: false }); }
    });
    const ey = blink(1.875, 0.36, 0.025, { y: 0, s: 0.29, x: 0.34 });
    const leg = s => part(b => { b.cap(0.125, 0.3, '#35507a', 0, -0.2, 0.08, { rx: -0.5, seg: 10 }); b.cap(0.09, 0.26, sk, 0, -0.52, 0.18, { rx: 0.25, seg: 9 }); b.cyl(0.095, 0.095, 0.1, '#ffffff', 0, -0.62, 0.15, { rx: 0.25, seg: 10, line: false }); b.sph(0.13, '#ff3b30', 0, -0.73, 0.2, { sy: 0.68, sz: 1.45, seg: 10 }); b.box(0.22, 0.05, 0.36, '#ffffff', 0, -0.79, 0.2, { c: 0.02, line: false }); }, s * 0.18, 1.04, -0.14);
    const l1 = leg(1), l2 = leg(-1), up = new T.Group(); up.add(body, ey);
    const tr = tray(2.48); g.add(w1, w2, frame, up, l1, l2, tr);
    return { root: g, tray: tr, top: 2.56, anim(t, v) { w1.rotation.x = w2.rotation.x += v * 0.045; const a = w1.rotation.x * 0.8; l1.position.y = 1.06 + Math.sin(a) * 0.1; l1.rotation.x = -0.15 + Math.cos(a) * 0.35; l2.position.y = 1.06 - Math.sin(a) * 0.1; l2.rotation.x = -0.15 - Math.cos(a) * 0.35; up.rotation.z = Math.sin(a) * 0.04; wink(ey, t); } };
  },
  sumo() {
    const g = new T.Group(), sk = '#f0b68c', R3 = '#ff3b30';
    const body = part(b => {
      b.lat([[0, 0], [0.62, 0.02], [0.92, 0.2], [1, 0.42], [0.9, 0.66], [0.66, 0.88], [0.3, 1], [0, 1]], sk, 0, 0.5, 0, { sx: 0.7, sy: 1.2, sz: 0.66, seg: 22 }); b.sph(0.03, '#b9714a', 0, 1.08, 0.665, { seg: 6, line: false }); for (const s of [-1, 1]) b.tor(0.17, 0.018, '#c98058', s * 0.23, 1.36, 0.47, { arc: PI, rz: PI, rx: -0.45, ry: s * 0.4, seg: 10, line: false });
      b.lat([[0, 0], [0.9, 0], [1.02, 0.5], [1, 1], [0, 1]], R3, 0, 0.6, 0, { sx: 0.68, sy: 0.26, sz: 0.64, seg: 22 }); b.box(0.44, 0.56, 0.12, R3, 0, 0.56, 0.62, { c: 0.05 }); b.cyl(0.13, 0.13, 0.06, GOLD, 0, 0.7, 0.69, { rx: PI / 2, seg: 14, glow: 0.3, line: false }); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) b.cap(0.035, 0.2, GOLD, s * (0.29 + i * 0.13), 0.52 + i * 0.02, 0.585 - i * 0.075, { seg: 7, rx: -0.12, line: false });
      b.sph(0.43, sk, 0, 1.9, 0.06, { seg: 20, sy: 0.94 }); b.sph(0.435, INK, 0, 2.0, -0.05, { seg: 18, sy: 0.86 }); b.sph(0.17, INK, 0, 2.42, -0.05, { seg: 11 }); b.cyl(0.1, 0.13, 0.08, '#ffffff', 0, 2.3, -0.05, { seg: 10 });
      for (const s of [-1, 1]) { b.sph(0.1, sk, s * 0.42, 1.86, 0.06, { seg: 8, sx: 0.7 }); b.box(0.24, 0.075, 0.09, INK, s * 0.16, 2.08, 0.43, { rz: s * 0.35, c: 0.03, line: false }); b.sph(0.11, '#ff9d86', s * 0.27, 1.78, 0.33, { seg: 9, sz: 0.5, gloss: 0, line: false }); b.sph(0.24, sk, s * 0.56, 1.42, 0, { seg: 12 }); b.cap(0.18, 0.44, sk, s * 0.7, 1.74, 0, { rz: -s * 0.2, seg: 12 }); b.cap(0.15, 0.24, sk, s * 0.77, 2.18, 0, { seg: 11 }); b.sph(0.18, sk, s * 0.77, 2.42, 0, { seg: 11 }); b.cyl(0.165, 0.165, 0.09, '#ffffff', s * 0.77, 2.26, 0, { seg: 12, line: false }); }
      b.sph(0.075, '#e09a70', 0, 1.84, 0.48, { seg: 8, line: false }); b.cap(0.022, 0.14, '#a34b34', 0, 1.71, 0.44, { rz: PI / 2, seg: 6, line: false });
    });
    const ey = blink(1.92, 0.43, 0.07, { y: 0.02, s: 0.22, x: 0.36 }), up = new T.Group(); up.add(body, ey);
    const leg = s => part(b => { b.cap(0.27, 0.16, sk, 0, -0.16, 0, { seg: 13 }); b.sph(0.26, sk, 0, -0.42, 0.1, { sy: 0.5, sz: 1.3, seg: 12 }); for (let i = 0; i < 4; i++) b.sph(0.07, sk, -0.165 + i * 0.11, -0.46, 0.4 - Math.abs(i - 1.5) * 0.03, { seg: 7, line: false }); }, s * 0.36, 0.54, 0);
    const l1 = leg(1), l2 = leg(-1); const tr = tray(2.62); g.add(up, l1, l2, tr);
    let ph = 0;
    return { root: g, tray: tr, top: 2.7, anim(t, v) { ph += v * 0.028; const a = Math.min(1, v / 4); l1.rotation.x = Math.sin(ph) * 0.75 * a; l2.rotation.x = -Math.sin(ph) * 0.75 * a; up.rotation.z = Math.sin(ph) * 0.09 * a; up.position.y = Math.abs(Math.cos(ph)) * 0.06 * a; wink(ey, t); } };
  },
  exo() {
    const g = new T.Group(), Y = '#ffc400', K = '#2d3448', F = '#00b3a4', sk = '#f0b68c';
    const body = part(b => {
      b.box(1.14, 0.98, 0.9, Y, 0, 1.62, -0.05, { c: 0.24 }); b.box(0.84, 0.78, 0.12, K, 0, 1.7, 0.4, { c: 0.12 }); b.sph(0.29, sk, 0, 1.72, 0.38, { seg: 16, line: false }); b.dome(0.325, F, 0, 1.78, 0.36, { seg: 16, line: false }); b.cyl(0.33, 0.33, 0.05, '#ffffff', 0, 1.79, 0.36, { seg: 16, line: false }); b.sph(0.05, '#d98e68', 0, 1.67, 0.67, { seg: 7, line: false }); b.tor(0.08, 0.018, '#7a2b1a', 0, 1.61, 0.63, { arc: PI, rz: PI, seg: 8, line: false });
      b.box(0.9, 0.2, 0.56, K, 0, 1.12, 0, { c: 0.08 }); for (let i = 0; i < 6; i++) b.box(0.13, 0.17, 0.05, i % 2 ? INK : '#ffe27a', -0.325 + i * 0.13, 1.25, 0.41, { rz: 0.45, c: 0.01 });
      for (const s of [-1, 1]) {
        b.lat([[0, 0], [1, 0], [1, 0.7], [0.7, 0.9], [0.7, 1], [0, 1]], STEEL, s * 0.32, 1.36, -0.6, { sx: 0.16, sy: 0.72, sz: 0.16, seg: 12 }); b.sph(0.11, '#ff6a2a', s * 0.32, 2.1, -0.6, { glow: 1, seg: 9, line: false }); b.sph(0.29, K, s * 0.74, 1.94, -0.05, { seg: 14 }); b.cyl(0.13, 0.13, 0.12, GOLD, s * 1.0, 1.94, -0.05, { rz: PI / 2, seg: 12, line: false });
        b.box(0.34, 0.74, 0.36, Y, s * 0.84, 2.28, -0.05, { c: 0.11 }); b.box(0.35, 0.1, 0.37, INK, s * 0.84, 2.3, -0.05, { c: 0.02, line: false }); b.cyl(0.08, 0.08, 0.72, STEEL, s * 0.62, 2.32, 0.1, { seg: 10 }); b.box(0.48, 0.24, 0.52, K, s * 0.82, 2.72, -0.05, { c: 0.09 }); b.cyl(0.12, 0.1, 0.1, STEEL, s * 0.46, 2.04, 0.4, { rx: PI / 2, seg: 12 }); b.sph(0.1, '#5ff2ff', s * 0.46, 2.04, 0.45, { glow: 1, seg: 9, line: false });
      }
    });
    const ey = blink(1.72, 0.29, 0.39, { y: -0.02, s: 0.28 }), up = new T.Group(); up.add(body, ey);
    const leg = s => part(b => { b.sph(0.23, K, 0, 0, 0, { seg: 12 }); b.box(0.36, 0.62, 0.4, Y, 0, -0.32, 0.06, { c: 0.13, rx: -0.2 }); b.box(0.37, 0.09, 0.41, INK, 0, -0.34, 0.06, { c: 0.02, rx: -0.2, line: false }); b.cyl(0.07, 0.07, 0.56, STEEL, s * 0.2, -0.4, -0.08, { seg: 9, rx: 0.2 }); b.box(0.3, 0.44, 0.32, K, 0, -0.72, 0.04, { c: 0.1, rx: 0.2 }); b.box(0.52, 0.22, 0.82, Y, 0, -0.98, 0.1, { c: 0.1 }); b.box(0.54, 0.08, 0.3, INK, 0, -0.96, 0.36, { c: 0.02, line: false }); }, s * 0.38, 1.1, 0);
    const l1 = leg(1), l2 = leg(-1); const tr = tray(2.9); g.add(up, l1, l2, tr);
    let ph = 0;
    return { root: g, tray: tr, top: 2.98, anim(t, v) { ph += v * 0.024; const a = Math.min(1, v / 4); l1.rotation.x = Math.sin(ph) * 0.7 * a; l2.rotation.x = -Math.sin(ph) * 0.7 * a; up.position.y = Math.abs(Math.cos(ph)) * 0.09 * a - 0.04; wink(ey, t); } };
  },
};
