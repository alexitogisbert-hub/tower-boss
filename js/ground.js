// Suelos pintados: uno por escenario. Baldosas, tierra, nieve, arena o polvo de luna, con calles, desgaste y sombras de contacto.
import * as T from '../lib/three.module.min.js';
import { canvasTex, rng } from './gfx.js';

export const SIZE = 84;     // lado del suelo pintado
const PI = Math.PI, TAU = PI * 2, NEON = ['#ff5ad0', '#5ff2ff', '#ffe23d', '#8a5cff'];

const star = (x, n, R, q, a0 = -PI / 2) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = a0 + i * PI / n, d = i % 2 ? q : R; x.lineTo(Math.cos(a) * d, Math.sin(a) * d); } x.closePath(); };
// Trozo de corona circular: entarimados, gajos y bandas
const wedge = (x, r0, r1, a0, a1, c) => { x.fillStyle = c; x.beginPath(); x.arc(0, 0, r1, a0, a1); x.arc(0, 0, r0, a1, a0, true); x.closePath(); x.fill(); };
const planks = ({ x, r, dk, ring }, r0, r1, n, C) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; wedge(x, r0, r1, a, a + TAU / n + 0.002, C[r() * C.length | 0]); x.strokeStyle = dk(0.3); x.lineWidth = 0.05; x.beginPath(); x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); x.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); x.stroke(); for (const d of [r0 + 0.25, r1 - 0.25]) { x.fillStyle = dk(0.4); x.beginPath(); x.arc(Math.cos(a + PI / n) * d, Math.sin(a + PI / n) * d, 0.045, 0, 7); x.fill(); } } ring(r0, 0.12, dk(0.28)); };
const blots = ({ x, r }, n, R0, R1, size, cs) => { for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(R0 * R0 + r() * (R1 * R1 - R0 * R0)), s = size * (0.6 + r() * 1.2), col = cs[r() * cs.length | 0], g = x.createRadialGradient(0, 0, 0, 0, 0, s); g.addColorStop(0, col); g.addColorStop(0.45, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); x.save(); x.translate(Math.cos(a) * d, Math.sin(a) * d); x.rotate(r() * 3); x.scale(1, 0.4 + r() * 0.4); x.fillStyle = g; x.beginPath(); x.arc(0, 0, s, 0, 7); x.fill(); x.restore(); } };
// Huellas o rodadas que cruzan la plaza en curva
const trail = ({ x, r }, n, go) => { for (let i = 0; i < n; i++) { let a = r() * TAU, X = Math.cos(a) * 22, Y = Math.sin(a) * 22; a += PI + (r() - 0.5); const t = (r() - 0.5) * 0.09, P = []; for (let k = 0; k < 90 && Math.hypot(X, Y) < 23.4; k++) { P.push([X, Y, a]); X += Math.cos(a) * 0.5; Y += Math.sin(a) * 0.5; a += t; } go(P); } };
const twin = (x, P, w, c, lw) => { x.strokeStyle = c; x.lineWidth = lw; for (const s of [-w, w]) { x.beginPath(); P.forEach(([X, Y, a]) => x.lineTo(X - Math.sin(a) * s, Y + Math.cos(a) * s)); x.stroke(); } };
const steps = (x, P, c, rx, ry) => { x.fillStyle = c; P.forEach(([X, Y, a], i) => { if (i % 2) return; const s = i % 4 ? 0.2 : -0.2; x.beginPath(); x.ellipse(X - Math.sin(a) * s, Y + Math.cos(a) * s, rx, ry, a, 0, 7); x.fill(); }); };
const crater = (h, X, Y, R) => { const { x, dk, lt } = h, g = x.createRadialGradient(X - R * 0.2, Y - R * 0.2, R * 0.1, X, Y, R); g.addColorStop(0, dk(0.3, '20,22,50')); g.addColorStop(0.85, dk(0.12, '20,22,50')); g.addColorStop(1, dk(0)); x.fillStyle = g; x.beginPath(); x.arc(X, Y, R, 0, 7); x.fill(); x.lineWidth = R * 0.13; x.strokeStyle = lt(0.34); x.beginPath(); x.arc(X, Y, R, 0.1, 2.2); x.stroke(); x.strokeStyle = dk(0.2, '20,22,50'); x.beginPath(); x.arc(X, Y, R * 0.94, 3.2, 5.4); x.stroke(); };

/* ---- Alrededores: lo que queda fuera de la calle ---- */
const OUT = {
  losa({ x, r, lt, dk }) { x.save(); x.rotate(PI / 4); for (let i = -20; i < 20; i++) for (let j = -20; j < 20; j++) if ((i + j) & 1) { x.fillStyle = r() < 0.5 ? lt(0.05) : dk(0.045); x.fillRect(i * 3, j * 3, 3, 3); } x.restore(); },
  tierra(h) { blots(h, 160, 30, 60, 3, [h.dk(0.05, '120,40,10'), h.lt(0.06), h.dk(0.07, '120,40,10')]); },
  nieve(h) { blots(h, 170, 30, 60, 3.2, ['rgba(120,170,220,.12)', h.lt(0.5), 'rgba(120,160,215,.09)']); },
  carpa(h) { blots(h, 160, 30, 60, 2.4, [h.lt(0.07), h.dk(0.05)]); for (let i = 0; i < 260; i++) { const a = h.r() * TAU, d = 32 + h.r() * 26; h.x.fillStyle = ['#ffffff', '#ffe23d', '#ff8fc4'][i % 3]; h.x.globalAlpha = 0.7; h.x.beginPath(); h.x.arc(Math.cos(a) * d, Math.sin(a) * d, 0.1, 0, 7); h.x.fill(); } h.x.globalAlpha = 1; },
  hormigon({ x, r, lt, dk }) { for (let i = -7; i < 7; i++) for (let j = -7; j < 7; j++) { x.fillStyle = r() < 0.5 ? lt(r() * 0.09) : dk(r() * 0.07); x.fillRect(i * 6, j * 6, 6, 6); x.strokeStyle = dk(0.2); x.lineWidth = 0.09; x.strokeRect(i * 6, j * 6, 6, 6); } },
  arena(h) { const { x, disc, lt } = h; x.fillStyle = h.th.sea; x.fillRect(-60, -60, 120, 120); disc(37.6, lt(0.35)); disc(37.1, h.th.sea); disc(36.6, lt(0.75)); disc(36.1, '#d9b57c'); disc(35.5, h.th.out); blots(h, 60, 31, 35, 1.4, [h.dk(0.05), h.lt(0.12)]); },
  luna(h) { const { x, r } = h; x.clearRect(-60, -60, 120, 120);   // fuera de la roca no hay suelo: se ve el vacío
    for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; x.beginPath(); x.arc((r() - 0.5) * SIZE, (r() - 0.5) * SIZE, 0.04 + r() * r() * 0.13, 0, 7); x.fill(); } const rim = (d, c, k) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 140; i++) { const a = i / 140 * TAU; x.lineTo(Math.cos(a) * (d + Math.sin(a * 9) * k + Math.sin(a * 23 + 1) * k), Math.sin(a) * (d + Math.sin(a * 9) * k + Math.sin(a * 23 + 1) * k)); } x.fill(); }; rim(36.4, '#4d5273', 0.45); rim(35.4, h.th.out, 0.45); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 32.6 + r() * 1.8; crater(h, Math.cos(a) * d, Math.sin(a) * d, 0.35 + r() * 0.7); } },
};
OUT.granito = OUT.disco = OUT.losa;
OUT.selva = h => { blots(h, 170, 30, 60, 3.4, ['rgba(30,90,50,.13)', h.lt(0.07), 'rgba(30,90,50,.1)', 'rgba(210,235,120,.12)']); };

/* ---- Piso de la plaza (radio 23,4) ---- */
const FLOOR = {
  losa({ x, th, r, dk, lt, slab, ring }) {
    x.save(); x.rotate(PI / 4);
    for (let i = -12; i < 12; i++) for (let j = -12; j < 12; j++) {
      const odd = (i + j) & 1, m = r();
      if (m < 0.16) for (let q = 0; q < 4; q++) slab(i * 2 + (q % 2), j * 2 + (q >> 1), 1, (q % 3 ? 1 : 0) ^ odd ? th.tile : th.plaza, 0.9);   // algunas van partidas en cuatro
      else slab(i * 2, j * 2, 2, odd ? th.tile : th.plaza, odd ? 0.78 + r() * 0.22 : 1);
      if (r() < 0.05) { x.strokeStyle = dk(0.16); x.lineWidth = 0.05; x.beginPath(); let X = i * 2 + r() * 2, Y = j * 2; x.moveTo(X, Y); for (let q = 0; q < 3; q++) x.lineTo(X += r() * 0.7 - 0.3, Y += 0.4 + r() * 0.2); x.stroke(); }
    }
    x.restore(); ring(22.4, 0.5, dk(0.1)); ring(22.4, 0.34, th.mark); ring(21.85, 0.1, th.mark);
  },
  // Financiero: mármol en anillos con junquillo de latón, como el vestíbulo de un banco
  granito({ x, th, r, dk, lt, ring }) {
    for (let q = 0; q < 5; q++) { const a = 6.4 + q * 3.4, n = 12 + q * 6, o = q * 0.13; for (let i = 0; i < n; i++) { const A = o + i / n * TAU, B = o + (i + 1) / n * TAU; wedge(x, a, a + 3.4, A, B + 0.003, q & 1 ? th.tile : th.plaza); x.fillStyle = i & 1 ? lt(0.03 + r() * 0.1) : dk(r() * 0.07); x.fill(); x.strokeStyle = dk(0.18); x.lineWidth = 0.06; x.stroke(); x.save(); x.clip(); x.strokeStyle = lt(0.16); x.lineWidth = 0.07; for (let k = 0; k < 2; k++) { const g = A + r() * (B - A); let X = Math.cos(g) * a, Y = Math.sin(g) * a; x.beginPath(); x.moveTo(X, Y); for (let s = 0; s < 6; s++) x.lineTo(X += Math.cos(g) * 0.7 + r() - 0.5, Y += Math.sin(g) * 0.7 + r() - 0.5); x.stroke(); } x.restore(); } ring(a + 3.4, 0.24, dk(0.12)); ring(a + 3.4, 0.14, '#f0cf7a'); }
  },
  // Neón: pista de baile, con baldosas encendidas aquí y allá
  disco({ x, th, r, lt }) {
    x.save(); x.rotate(PI / 4); for (let i = -12; i < 12; i++) for (let j = -12; j < 12; j++) { const X = i * 2, Y = j * 2; x.fillStyle = (i + j) & 1 ? th.tile : th.plaza; x.fillRect(X, Y, 2, 2); if (r() < 0.24) { const c = NEON[r() * 4 | 0], g = x.createRadialGradient(X + 1, Y + 1, 0.1, X + 1, Y + 1, 1.4); g.addColorStop(0, c); g.addColorStop(1, c + '55'); x.globalAlpha = 0.24 + r() * 0.3; x.fillStyle = g; x.fillRect(X + 0.09, Y + 0.09, 1.82, 1.82); x.globalAlpha = 1; } x.fillStyle = lt(0.1); x.fillRect(X + 0.09, Y + 0.09, 1.82, 0.08); }
    x.strokeStyle = '#1c1247'; x.lineWidth = 0.1; for (let i = -12; i <= 12; i++) { x.beginPath(); x.moveTo(i * 2, -24); x.lineTo(i * 2, 24); x.moveTo(-24, i * 2); x.lineTo(24, i * 2); x.stroke(); } x.restore();
    for (const [d, c] of [[22.3, '#ff5ad0'], [21.6, '#5ff2ff']]) { x.strokeStyle = c; x.globalAlpha = 0.25; x.lineWidth = 0.7; x.beginPath(); x.arc(0, 0, d, 0, 7); x.stroke(); x.globalAlpha = 1; x.lineWidth = 0.2; x.stroke(); }
  },
  // El Oeste: tierra cuarteada, rodadas de carro y acera de tablones
  tierra(h) {
    const { x, r, dk, lt } = h, m = '110,40,10'; blots(h, 150, 0, 22, 2.6, [dk(0.05, m), lt(0.07), dk(0.07, m)]); trail(h, 4, P => twin(x, P, 0.62, dk(0.13, m), 0.26)); trail(h, 5, P => { x.fillStyle = x.strokeStyle = dk(0.2, m); P.forEach(([X, Y, a], i) => { if (i % 3) return; x.save(); x.translate(X, Y); x.rotate(a + PI / 2); x.lineWidth = 0.09; x.beginPath(); x.arc(i % 2 ? 0.25 : -0.25, 0, 0.15, PI * 0.8, PI * 2.2); x.stroke(); x.restore(); }); });
    x.lineWidth = 0.09; for (let i = 0; i < 34; i++) { const a = r() * TAU, d = 7 + r() * 13; let X = Math.cos(a) * d, Y = Math.sin(a) * d, g = r() * TAU; x.strokeStyle = dk(0.2, m); x.beginPath(); x.moveTo(X, Y); for (let k = 0; k < 5; k++) { x.lineTo(X += Math.cos(g) * 0.55, Y += Math.sin(g) * 0.55); g += (r() - 0.5) * 1.6; if (k === 2) { x.lineTo(X + Math.cos(g + 1.2) * 0.6, Y + Math.sin(g + 1.2) * 0.6); x.moveTo(X, Y); } } x.stroke(); }
    for (let i = 0; i < 200; i++) { const a = r() * TAU, d = 6 + r() * 15; x.fillStyle = i % 3 ? dk(0.2, m) : lt(0.28); x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, 0.05 + r() * 0.07, 0, 7); x.fill(); }
    planks(h, 21.2, 23.4, 150, ['#b87a45', '#a86a38', '#c98a52', '#9c6033']);
  },
  // La Sierra: nieve pisada, huellas de esquí y placas de hielo
  nieve(h) {
    const { x, r, lt } = h, B = a => `rgba(95,140,200,${a})`; blots(h, 140, 0, 23, 2.8, [B(0.07), lt(0.5), B(0.1)]);
    for (let i = 0; i < 7; i++) { const a = r() * TAU, d = 9 + r() * 10, X = Math.cos(a) * d, Y = Math.sin(a) * d, s = 1.1 + r() * 1.1; x.save(); x.translate(X, Y); x.rotate(r() * 3); x.fillStyle = B(0.2); x.beginPath(); x.ellipse(0, 0.12, s * 1.06, s * 0.6, 0, 0, 7); x.fill(); x.fillStyle = '#bfe4f7'; x.beginPath(); x.ellipse(0, 0, s, s * 0.55, 0, 0, 7); x.fill(); x.strokeStyle = lt(0.8); x.lineWidth = 0.07; for (const q of [-0.3, 0.1]) { x.beginPath(); x.moveTo(-s * 0.5, q * s); x.lineTo(s * 0.35, q * s - 0.22); x.stroke(); } x.restore(); }
    trail(h, 5, P => { P.forEach((p, i) => { const s = Math.sin(i * 0.22) * 0.9; p[0] -= Math.sin(p[2]) * s; p[1] += Math.cos(p[2]) * s; }); twin(x, P, 0.2, B(0.42), 0.13); }); trail(h, 6, P => steps(x, P, B(0.34), 0.17, 0.1));
    for (let i = 0; i < 240; i++) { const a = r() * TAU, d = 6 + r() * 17; x.fillStyle = '#ffffff'; x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, 0.04 + r() * 0.06, 0, 7); x.fill(); }
    for (let i = 0; i < 90; i++) { const a = i / 90 * TAU + r() * 0.05, d = 23.3 + r() * 0.3, s = 0.6 + r() * 0.7; x.fillStyle = B(0.22); x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d + 0.14, s, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, s, 0, 7); x.fill(); }
  },
  // La Feria: pista de circo en gajos, con confeti por el suelo
  carpa({ x, th, r, dk, lt, ring }) {
    const n = 20; for (let i = 0; i < n; i++) wedge(x, 6, 23.4, i / n * TAU, (i + 1) / n * TAU + 0.002, i & 1 ? th.tile : th.plaza); ring(14.6, 0.5, th.walk); ring(14.6, 0.16, th.tile); for (let i = 0; i < 40; i++) { const a = (i + 0.5) / 40 * TAU; x.fillStyle = th.tile; x.beginPath(); x.arc(Math.cos(a) * 14.6, Math.sin(a) * 14.6, 0.14, 0, 7); x.fill(); }
    for (let i = 0; i < n * 2; i++) { const a = (i + 0.5) / n / 2 * TAU; x.fillStyle = th.walk; x.beginPath(); x.arc(Math.cos(a) * 23.4, Math.sin(a) * 23.4, 1.75, 0, 7); x.fill(); x.strokeStyle = '#ff4f86'; x.lineWidth = 0.18; x.beginPath(); x.arc(Math.cos(a) * 23.4, Math.sin(a) * 23.4, 1.45, 0, 7); x.stroke(); }
    for (let i = 0; i < 320; i++) { const a = r() * TAU, d = 5 + r() * 18; x.save(); x.translate(Math.cos(a) * d, Math.sin(a) * d); x.rotate(r() * 3); x.globalAlpha = 0.85; x.fillStyle = ['#ff4f86', '#ffd21f', '#27b5c9', '#ffffff', '#8a5cff'][i % 5]; x.fillRect(-0.12, -0.06, 0.24, 0.12); x.restore(); } x.fillStyle = dk(0.05); for (let i = 0; i < 12; i++) { x.beginPath(); x.ellipse((r() - 0.5) * 34, (r() - 0.5) * 34, 1 + r(), 0.6 + r() * 0.5, r() * 3, 0, 7); x.fill(); }
  },
  // El Puerto: losas de hormigón, raíles, plazas numeradas y borde de peligro
  hormigon({ x, r, dk, lt }) {
    for (let i = -6; i < 6; i++) for (let j = -6; j < 6; j++) { x.fillStyle = r() < 0.5 ? lt(r() * 0.13) : dk(r() * 0.09); x.fillRect(i * 4, j * 4, 4, 4); x.fillStyle = lt(0.2); x.fillRect(i * 4, j * 4, 4, 0.09); x.fillStyle = dk(0.26); x.fillRect(i * 4, j * 4 + 3.92, 4, 0.08); x.fillRect(i * 4 + 3.92, j * 4, 0.08, 4); }
    for (const X of [-13.6]) { x.fillStyle = dk(0.2); for (let i = -30; i < 30; i++) x.fillRect(X - 0.2, i * 0.8, 2.6, 0.34); for (const o of [0.3, 1.7]) { x.fillStyle = '#5d6470'; x.fillRect(X + o - 0.09, -24, 0.32, 48); x.fillStyle = '#e8edf2'; x.fillRect(X + o - 0.02, -24, 0.1, 48); } }
    x.textAlign = 'center'; x.textBaseline = 'middle'; [['A1', 4, -16.4], ['A2', 10.4, -16.4], ['B7', 12.2, 9], ['C3', 1.5, 15.4], ['C4', -5.4, 15.4]].forEach(([t, X, Y]) => { x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 0.16; x.strokeRect(X - 2.8, Y - 1.7, 5.6, 3.4); x.fillStyle = 'rgba(255,255,255,.6)'; x.font = '1.7px Bungee, sans-serif'; x.fillText(t, X, Y + 0.1); });
    for (let i = 0; i < 22; i++) { const a = r() * TAU, d = 7 + r() * 13, s = 0.4 + r() * 1.1, X = Math.cos(a) * d, Y = Math.sin(a) * d, g = x.createRadialGradient(X, Y, 0.05, X, Y, s); g.addColorStop(0, dk(0.34, '20,24,40')); g.addColorStop(0.6, dk(0.16, '20,24,40')); g.addColorStop(1, dk(0)); x.fillStyle = g; x.beginPath(); x.arc(X, Y, s, 0, 7); x.fill(); }
    for (let i = 0; i < 96; i++) { const a = i / 96 * TAU, q = 0.035; x.fillStyle = i & 1 ? '#33343f' : '#ffc928'; x.beginPath(); for (const [d, o] of [[21.5, 0], [22.6, q], [22.6, q + TAU / 96 + 0.002], [21.5, TAU / 96 + 0.002]]) x.lineTo(Math.cos(a + o) * d, Math.sin(a + o) * d); x.fill(); }
  },
  // La costa: arena peinada, pisadas, toallas y paseo de madera
  arena(h) {
    const { x, r, dk, lt } = h, m = '170,110,40'; blots(h, 120, 0, 22, 2.6, [dk(0.06, m), lt(0.16), dk(0.08, m)]);
    for (let i = 0; i < 46; i++) { const a = r() * TAU, d = 6 + r() * 14, X = Math.cos(a) * d, Y = Math.sin(a) * d, w = 1.4 + r() * 2.4; for (const [o, c] of [[0, dk(0.13, m)], [0.1, lt(0.4)]]) { x.strokeStyle = c; x.lineWidth = 0.08; x.beginPath(); for (let k = 0; k <= 12; k++) x.lineTo(X + (k / 12 - 0.5) * w, Y + o + Math.sin(k * 1.1) * 0.1); x.stroke(); } }
    trail(h, 8, P => steps(x, P, dk(0.17, m), 0.17, 0.095)); [[8.6, 13.6, 0.5, '#ff5a5a'], [-15.6, -5.6, -0.4, '#2aa7d8'], [15.4, -8.4, 1.1, '#ffc928']].forEach(([X, Y, a, c]) => { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = dk(0.16, m); x.fillRect(-0.92, -1.62, 2, 3.5); for (let i = 0; i < 7; i++) { x.fillStyle = i & 1 ? '#ffffff' : c; x.fillRect(-1, -1.75 + i * 0.5, 2, 0.5); } x.restore(); });
    for (let i = 0; i < 16; i++) { const a = r() * TAU, d = 7 + r() * 13; x.save(); x.translate(Math.cos(a) * d, Math.sin(a) * d); x.rotate(r() * 6); x.fillStyle = i % 3 ? '#fff6ea' : '#ff8a5c'; if (i % 3) { x.beginPath(); x.arc(0, 0, 0.24, PI, TAU); x.lineTo(0, 0.2); x.fill(); } else { star(x, 5, 0.38, 0.16); x.fill(); } x.restore(); } planks(h, 21.2, 23.4, 150, ['#ecd6ae', '#e2c898', '#f3e2c0', '#d8bb8a']);
  },
  // La Luna: polvo gris, cráteres, rodadas y pisadas que no borra nadie
  luna(h) {
    const { x, r, dk, lt } = h, m = '20,22,50'; blots(h, 130, 0, 23, 2.8, [dk(0.07, m), lt(0.07), dk(0.1, m)]); for (let i = 0; i < 24; i++) { const a = r() * TAU, d = 8 + r() * 13; crater(h, Math.cos(a) * d, Math.sin(a) * d, 0.4 + r() * r() * 1.9); }
    trail(h, 3, P => { twin(x, P, 0.6, dk(0.16, m), 0.34); x.setLineDash([0.16, 0.16]); twin(x, P, 0.6, dk(0.2, m), 0.34); x.setLineDash([]); }); trail(h, 6, P => steps(x, P, dk(0.26, m), 0.19, 0.11)); for (let i = 0; i < 180; i++) { const a = r() * TAU, d = 6 + r() * 17; x.fillStyle = i % 3 ? dk(0.24, m) : lt(0.3); x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, 0.05 + r() * 0.08, 0, 7); x.fill(); }
    for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; wedge(x, 21.6, 23.4, a, a + TAU / 48 - 0.006, i % 4 ? '#6d7494' : '#5d6382'); if (i % 4 === 0) wedge(x, 22.2, 22.8, a + 0.03, a + TAU / 48 - 0.036, '#5ff2ff'); }
  },
  // La Selva: losas viejas con musgo en las juntas, raíces y hojas caídas
  selva(h) {
    const { x, th, r, dk, lt, slab } = h, m = '30,70,40'; x.fillStyle = '#7fae5c'; x.fillRect(-24, -24, 48, 48); blots(h, 60, 0, 23, 2.4, [dk(0.08, m), lt(0.1)]); x.save(); x.rotate(PI / 4);
    for (let i = -12; i < 12; i++) for (let j = -12; j < 12; j++) { const q = r(); if (q < 0.1) continue; const o = 0.07 + r() * 0.06; slab(i * 2 + o, j * 2 + o, 2 - o * 2, (i + j) & 1 ? th.tile : th.plaza, 0.86 + r() * 0.14); if (q < 0.3) { x.fillStyle = `rgba(92,171,82,${0.35 + r() * 0.35})`; x.beginPath(); x.ellipse(i * 2 + (r() < 0.5 ? 0.3 : 1.7), j * 2 + (r() < 0.5 ? 0.3 : 1.7), 0.35 + r() * 0.5, 0.25 + r() * 0.35, r() * 3, 0, 7); x.fill(); } if (q > 0.9) { x.strokeStyle = dk(0.2, m); x.lineWidth = 0.06; x.beginPath(); let X = i * 2 + 0.3 + r(), Y = j * 2 + 0.2; x.moveTo(X, Y); for (let k = 0; k < 3; k++) x.lineTo(X += r() * 0.8 - 0.3, Y += 0.5); x.stroke(); } if (q > 0.45 && q < 0.5) { x.strokeStyle = dk(0.17, m); x.lineWidth = 0.09; x.beginPath(); for (let k = 0; k < 24; k++) { const a = k * 0.5, d = 0.62 - k * 0.022; x.lineTo(i * 2 + 1 + Math.cos(a) * d, j * 2 + 1 + Math.sin(a) * d); } x.stroke(); } }
    x.restore(); for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, d = 23.4 + r() * 0.2; x.fillStyle = ['#5cab52', '#6fbf5e', '#4b9a4a'][i % 3]; x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, 0.5 + r() * 0.8, 0, 7); x.fill(); }
    for (let i = 0; i < 120; i++) { const a = r() * TAU, d = 7 + r() * 15; x.save(); x.translate(Math.cos(a) * d, Math.sin(a) * d); x.rotate(r() * 6); x.fillStyle = ['#3f9a4f', '#d9b43c', '#7cc35a', '#e07b3a'][i % 4]; x.globalAlpha = 0.85; x.beginPath(); x.ellipse(0, 0, 0.2, 0.08, 0, 0, 7); x.fill(); x.restore(); } x.globalAlpha = 1;
  },
};

/* ---- Rosetón del centro ---- */
const ROSE = {
  selva({ x, dk, lt, disc, ring }) { disc(6.6, dk(0.2, '30,70,40')); disc(6.35, '#c9563d'); for (let i = 0; i < 24; i++) { wedge(x, 5.5, 6.2, i / 24 * TAU, (i + 0.55) / 24 * TAU, i & 1 ? '#ffcf3d' : '#2f8f7a'); } disc(5.2, '#8f9a86'); ring(5.2, 0.14, dk(0.25)); ring(4.9, 0.08, lt(0.3));
    for (const s of [-1, 1]) { x.fillStyle = '#7d8a78'; x.beginPath(); x.arc(s * 3.45, -0.5, 1.15, 0, 7); x.fill(); x.fillStyle = '#c9b08a'; x.beginPath(); x.arc(s * 3.45, -0.5, 0.66, 0, 7); x.fill(); } x.fillStyle = '#6d7a69'; x.beginPath(); x.arc(0, -0.2, 3.25, 0, 7); x.fill(); x.fillStyle = '#d9c39c'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 1.15, -0.8, 1.35, 1.5, 0, 0, 7); x.fill(); } x.beginPath(); x.ellipse(0, 1.35, 2.2, 1.45, 0, 0, 7); x.fill();
    for (const s of [-1, 1]) { x.fillStyle = '#2a1a1f'; x.beginPath(); x.arc(s * 1.05, -0.65, 0.52, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(s * 1.05 + 0.18, -0.85, 0.17, 0, 7); x.fill(); x.fillStyle = '#5a4a3a'; x.beginPath(); x.ellipse(s * 0.35, 0.55, 0.16, 0.24, s * 0.4, 0, 7); x.fill(); } x.strokeStyle = '#5a4a3a'; x.lineWidth = 0.2; x.lineCap = 'round'; x.beginPath(); x.arc(0, 0.75, 1.3, 0.35, PI - 0.35); x.stroke(); x.lineCap = 'butt'; },
  losa({ x, th, dk, lt, disc, ring }) { disc(6.45, dk(0.14)); disc(6.2, th.walk); ring(5.95, 0.1, dk(0.12)); disc(5.7, th.tile); for (let i = 0; i < 12; i++) for (const m of [-1, 1]) { x.save(); x.rotate(i * PI / 6); x.fillStyle = th.plaza; x.beginPath(); x.moveTo(0, 0); x.lineTo(1.25 * m, -4.6); x.lineTo(0, -5.4); x.fill(); x.fillStyle = m > 0 ? dk(0.08) : lt(0.2); x.beginPath(); x.moveTo(0, 0); x.lineTo(1.25 * m, -4.6); x.lineTo(0, -5.4); x.fill(); x.restore(); } disc(1.75, dk(0.14)); disc(1.6, th.walk); disc(1.1, th.mark); ring(1.1, 0.08, dk(0.15)); },
  granito({ x, th, dk, disc, ring }) { disc(6.5, dk(0.16)); disc(6.25, th.walk); ring(6, 0.16, '#f0cf7a'); disc(5.6, th.tile); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; x.strokeStyle = '#f0cf7a'; x.lineWidth = 0.1; x.beginPath(); x.moveTo(Math.cos(a) * 4.9, Math.sin(a) * 4.9); x.lineTo(Math.cos(a) * 5.4, Math.sin(a) * 5.4); x.stroke(); } ring(4.6, 0.14, '#f0cf7a'); disc(4.2, th.plaza); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '6.4px "Alfa Slab One", serif'; x.fillStyle = dk(0.2); x.fillText('$', 0.12, 0.42); x.fillStyle = '#f0cf7a'; x.fillText('$', 0, 0.28); },
  disco({ x, lt, disc, ring }) { disc(6.5, '#0d0826'); disc(6.2, '#1b1238'); for (let i = 0; i < 11; i++) ring(2.7 + i * 0.32, 0.05, lt(0.13)); for (const a of [-0.9, PI - 0.9]) for (const q of [0.34, 0.18]) { wedge(x, 2.4, 6.2, a - q, a + q, lt(0.09)); } disc(2.35, '#ff5ad0'); ring(2, 0.08, '#ffffff'); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '0.62px Bungee, sans-serif'; x.fillText('CARA B', 0, -1.1); x.fillText('45 RPM', 0, 1.2); disc(0.34, '#1b1238'); ring(6.35, 0.16, '#5ff2ff'); },
  tierra(h) { const { x, r, dk, disc, ring } = h; disc(6.5, dk(0.22, '110,40,10')); x.save(); x.beginPath(); x.arc(0, 0, 6.2, 0, 7); x.clip(); for (let i = -7; i < 7; i++) { x.fillStyle = ['#b87a45', '#a86a38', '#c98a52'][(r() * 3) | 0]; x.fillRect(-7, i * 0.95, 14, 0.95); x.fillStyle = dk(0.3); x.fillRect(-7, i * 0.95, 14, 0.07); x.fillRect(-6 + r() * 12, i * 0.95, 0.07, 0.95); } x.restore(); ring(6, 0.4, '#7d4a26'); for (const [o, c] of [[0.14, dk(0.35)], [0, '#ffc93d']]) { x.save(); x.translate(o, o); x.fillStyle = c; star(x, 5, 4.5, 2); x.fill(); for (let i = 0; i < 5; i++) { const a = -PI / 2 + i * TAU / 5; x.beginPath(); x.arc(Math.cos(a) * 4.5, Math.sin(a) * 4.5, 0.5, 0, 7); x.fill(); } x.restore(); } x.strokeStyle = '#b8801a'; x.lineWidth = 0.12; star(x, 5, 3.7, 1.7); x.stroke(); ring(1.35, 0.12, '#b8801a'); },
  nieve({ x, lt, disc, ring }) { disc(6.7, 'rgba(95,140,200,.3)'); disc(6.5, '#ffffff'); disc(5.9, '#9ed3ee'); disc(5.75, '#c4e8f8'); x.strokeStyle = lt(0.75); x.lineWidth = 0.06; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(Math.cos(i * 2.4) * 3, Math.sin(i * 2.4) * 3, 1.2 + (i % 4) * 0.5, i, i + 1.7); x.stroke(); } x.strokeStyle = '#ffffff'; x.lineCap = 'round'; x.lineWidth = 0.34; for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -4.7); for (const [y, l] of [[-2, 1.1], [-3.3, 0.9]]) for (const s of [-1, 1]) { x.moveTo(0, y); x.lineTo(s * l, y - l * 0.8); } x.stroke(); x.restore(); } x.lineCap = 'butt'; ring(5.85, 0.14, '#6fb4d8'); },
  carpa({ x, dk, disc, ring }) { disc(6.6, dk(0.16)); disc(6.35, '#ff3f6e'); ring(6.2, 0.14, '#ffe9b8'); ring(4.95, 0.14, '#ffe9b8'); for (let i = 0; i < 14; i++) { x.save(); x.rotate(i / 14 * TAU); x.translate(0, -5.58); x.fillStyle = '#fff6df'; star(x, 5, 0.42, 0.18); x.fill(); x.restore(); } disc(4.85, '#27b5c9'); for (let i = 0; i < 8; i++) wedge(x, 0, 4.85, i / 4 * PI, i / 4 * PI + PI / 8, '#3fc9da'); for (const [o, c] of [[0.14, dk(0.25)], [0, '#ffd21f']]) { x.save(); x.translate(o, o); x.fillStyle = c; star(x, 5, 4, 1.75); x.fill(); x.restore(); } },
  hormigon({ x, dk, disc, ring }) { disc(6.45, dk(0.2)); disc(6.25, '#2f5568'); ring(5.95, 0.12, '#ffffff'); ring(4.5, 0.1, '#ffffff'); for (const [n, R, q, o] of [[4, 3.7, 0.9, PI / 4], [4, 5.2, 0.95, 0]]) for (let i = 0; i < n; i++) for (const s of [-1, 1]) { x.save(); x.rotate(o + i * PI / 2); x.fillStyle = s > 0 ? '#ffffff' : o ? '#8fb3c2' : '#ff6a3d'; x.beginPath(); x.moveTo(0, 0); x.lineTo(s * q, -q); x.lineTo(0, -R); x.fill(); x.restore(); } x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '0.95px Bungee, sans-serif'; [['N', 0.95, -5.05], ['E', 5.1, 0.95], ['S', -0.95, 5.15], ['O', -5.1, -0.9]].forEach(([t, X, Y]) => x.fillText(t, X, Y)); disc(0.5, '#2f5568'); },
  arena({ x, dk, disc, ring }) { disc(6.45, dk(0.14, '170,110,40')); disc(6.2, '#fff3d6'); for (let i = 0; i < 16; i++) { x.save(); x.rotate(i / 16 * TAU); x.fillStyle = i & 1 ? '#ff8f3a' : '#ffb52e'; x.beginPath(); x.moveTo(-0.72, -3); x.lineTo(0, i & 1 ? -4.9 : -5.8); x.lineTo(0.72, -3); x.fill(); x.restore(); } disc(3.3, '#ffcf3d'); ring(3.3, 0.14, '#ff8f3a'); x.fillStyle = '#2a1a1f'; x.fillRect(-2.35, -1.05, 4.7, 0.24); for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 1.18, -0.5, 1, 0.78, 0, 0, 7); x.fill(); } x.strokeStyle = '#ffffff'; x.lineWidth = 0.12; for (const s of [-1.5, 0.86]) { x.beginPath(); x.moveTo(s, -0.4); x.lineTo(s + 0.4, -0.9); x.stroke(); } x.strokeStyle = '#2a1a1f'; x.lineWidth = 0.22; x.lineCap = 'round'; x.beginPath(); x.arc(0, 0.75, 1.25, 0.35, PI - 0.35); x.stroke(); x.lineCap = 'butt'; },
  luna({ x, dk, disc, ring }) { disc(6.6, dk(0.3, '20,22,50')); disc(6.35, '#5d6382'); for (let i = 0; i < 24; i++) wedge(x, 5.5, 6.1, i / 24 * TAU, i / 24 * TAU + TAU / 48, '#ffd21f'); disc(5.2, '#737a9c'); x.strokeStyle = dk(0.2, '20,22,50'); x.lineWidth = 0.08; for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * PI / 3); x.beginPath(); x.moveTo(0, -2.3); x.lineTo(0, -5.2); x.stroke(); x.restore(); } for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * PI / 2); x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(-0.8, -4.7); x.lineTo(0, -3.5); x.lineTo(0.8, -4.7); x.fill(); x.restore(); } ring(2.6, 0.3, '#5ff2ff'); disc(2.1, '#4d5273'); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '2.3px Bungee, sans-serif'; x.fillText('L9', 0, 0.16); },
};

// size: lado del trozo que se pinta · cross: distancia entre avenidas paralelas, en la ciudad, donde se cruzan las de varias zonas · bare: solo el suelo y las avenidas
// gates: en tu ciudad cada sitio es una isla en medio de las calles: solo se pinta hasta la acera, con una boca por cada calle que llega (ángulos)
export function paintGround(th, z, spots, { px = 2048, gates = null } = {}) {
  const k = px / SIZE, dk = (a, c = '40,18,40') => `rgba(${c},${a})`, lt = a => `rgba(255,255,255,${a})`, F = th.floor, dirt = th.dirt;
  return canvasTex(px, px, x => {
    const r = rng(77 + z), A = gates || [0, 1, 2, 3].map(q => PI / 4 + q * PI / 2); if (!gates) { x.fillStyle = th.out; x.fillRect(0, 0, px, px); } x.translate(px / 2, px / 2); x.scale(k, k);
    const disc = (rad, c) => { x.fillStyle = c; x.beginPath(); x.arc(0, 0, rad, 0, TAU); x.fill(); };
    const ring = (rad, w, c) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(0, 0, rad, 0, TAU); x.stroke(); };
    // Baldosa: cara plana, luz arriba a la izquierda y sombra abajo a la derecha
    const slab = (i, j, s, c, a) => { x.globalAlpha = a; x.fillStyle = c; x.fillRect(i, j, s, s); x.globalAlpha = 1; const e = s * 0.045; x.fillStyle = lt(0.2); x.fillRect(i, j, s, e); x.fillRect(i, j, e, s); x.fillStyle = dk(0.11); x.fillRect(i, j + s - e, s, e); x.fillRect(i + s - e, j, e, s); };
    const h = { x, th, r, dk, lt, disc, ring, slab };
    // calles en diagonal, para la lectura isométrica
    if (!gates) { OUT[F](h); x.save(); x.rotate(PI / 4);
    const V = [0], strip = (o, w, c) => { x.fillStyle = c; x.fillRect(o - w / 2, -60, w, 120); x.fillRect(-60, o - w / 2, 120, w); };
    strip(0, 15.4, dk(0.16)); strip(0, 15, th.walk);
    if (th.pier) { x.fillStyle = dk(0.2); for (let i = -60; i < 60; i += 0.7) for (const q of V) { x.fillRect(q - 7.5, i, 15, 0.07); x.fillRect(i, q - 7.5, 0.07, 15); } }
    strip(0, 11.5, dk(dirt ? 0.08 : 0.22)); strip(0, 11, th.road);
    if (dirt) { for (const s of [-3.4, -2.1, 2.1, 3.4]) strip(s, 0.4, dk(0.12, dirt)); } else { x.fillStyle = th.mark; for (let i = -60; i < 60; i += 3) for (const q of V) { x.fillRect(q - 0.14, i, 0.28, 1.6); x.fillRect(i, q - 0.14, 1.6, 0.28); } }
    x.restore(); }
    // anillo de calzada y acera con losas
    disc(31.7, dk(0.16)); disc(31.5, th.walk); if (!dirt) { x.strokeStyle = dk(0.12); x.lineWidth = 0.07; for (let i = 0; i < 100; i++) { const a = i / 100 * TAU; x.beginPath(); x.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); x.lineTo(Math.cos(a) * 31.5, Math.sin(a) * 31.5); x.stroke(); } }
    disc(30.2, dk(dirt ? 0.14 : 0.3)); disc(30, th.road); if (!dirt) { ring(29.4, 0.12, th.mark); ring(25.2, 0.12, th.mark); }
    for (let i = 0; i < 70; i++) { const a = r() * TAU, d = 25 + r() * 4.6; x.fillStyle = r() < 0.5 ? lt(0.05) : dk(0.07); x.beginPath(); x.ellipse(Math.cos(a) * d, Math.sin(a) * d, 0.4 + r() * 1.3, 0.2 + r() * 0.4, a + PI / 2, 0, TAU); x.fill(); }
    if (dirt) { for (const d of [25.6, 26.95, 27.95, 29.3]) ring(d, 0.4, dk(0.12, dirt)); for (const a of A) { x.save(); x.rotate(a); x.fillStyle = th.road; x.fillRect(29.2, -5.5, 3, 11); x.restore(); } }
    else {
      x.strokeStyle = th.mark; x.lineWidth = 0.28; x.setLineDash([1.8, 1.8]); x.beginPath(); x.arc(0, 0, 27.4, 0, TAU); x.stroke(); x.setLineDash([]);
      for (const a of A) { x.save(); x.rotate(a); wedge(x, 25, 29.6, -0.112, 0.112, th.road); for (let i = 0; i < 5; i++) wedge(x, 25.35 + i * 0.9, 25.85 + i * 0.9, -0.1, 0.1, th.mark); x.restore(); }   // paso de cebra: las rayas, a lo largo de la calzada; se cruza de una a otra
      // bocas de las avenidas: la calzada corta la acera, con ceda el paso para el que entra
      for (const a of A) { x.save(); x.rotate(a); x.fillStyle = th.road; x.fillRect(29.2, -5.5, 3, 11); x.fillStyle = th.mark; x.fillRect(30.4, -0.14, 1.8, 0.28); for (let i = 0; i < 4; i++) x.fillRect(30.4, -5.1 + i * 1.25, 0.42, 0.8); x.restore(); }
      for (let i = 0; i < 6; i++) { const a = 0.3 + i * 1.05, X = Math.cos(a) * 26.3, Y = Math.sin(a) * 26.3; x.fillStyle = dk(0.4); x.beginPath(); x.arc(X, Y, 0.62, 0, TAU); x.fill(); x.fillStyle = lt(0.16); x.beginPath(); x.arc(X, Y, 0.5, 0, TAU); x.fill(); x.fillStyle = dk(0.4); for (let j = -1; j < 2; j++) x.fillRect(X - 0.32, Y + j * 0.22 - 0.05, 0.64, 0.1); }
    }
    // bordillo y plaza
    disc(24.85, dk(0.3)); disc(24.6, th.walk); x.strokeStyle = dk(0.13); x.lineWidth = 0.07; for (let i = 0; i < 76; i++) { const a = i / 76 * TAU; x.beginPath(); x.moveTo(Math.cos(a) * 23.4, Math.sin(a) * 23.4); x.lineTo(Math.cos(a) * 24.6, Math.sin(a) * 24.6); x.stroke(); } ring(24.5, 0.14, lt(0.35)); disc(23.55, dk(0.16)); disc(23.4, th.plaza);
    x.save(); x.beginPath(); x.arc(0, 0, F === 'nieve' ? 24.2 : 23.4, 0, TAU); x.clip(); FLOOR[F](h); x.restore();
    if (z < 3) { historia(h, z); ROSE[F](h); } else { ROSE[F](h); if (!dirt) historia(h, z); }
    // luz suave en el centro y borde algo más oscuro
    let g = x.createRadialGradient(0, 0, 2, 0, 0, 24); g.addColorStop(0, lt(0.12)); g.addColorStop(0.6, lt(0)); g.addColorStop(1, dk(0.1)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 24.6, 0, TAU); x.fill();
    for (const [X, Y, R2, a = 0.42] of spots) { g = x.createRadialGradient(X, Y, R2 * 0.35, X, Y, R2); g.addColorStop(0, dk(a)); g.addColorStop(1, dk(0)); x.fillStyle = g; x.beginPath(); x.arc(X, Y, R2, 0, TAU); x.fill(); }
    if (th.tint) { x.globalCompositeOperation = 'multiply'; x.fillStyle = th.tint; x.fillRect(-60, -60, 120, 120); x.globalCompositeOperation = 'source-over'; }
  }, { aniso: 8 });
}

// Lo que deja la gente en el suelo: parches, frenazos, manchas, tizas y chicles
function historia({ x, th, dk, lt, ring }, z) {
  const r = rng(410 + z), en = (a, d, go, t = 0) => { x.save(); x.translate(Math.cos(a) * d, Math.sin(a) * d); x.rotate(a + PI / 2 + t); go(); x.restore(); };
  for (let i = 0; i < 9; i++) en(r() * 6.28, 26 + r() * 3, () => { const w = 1 + r() * 2.2, h = 0.7 + r() * 0.9; x.fillStyle = dk(0.2); x.fillRect(-w / 2, -h / 2, w, h); x.strokeStyle = dk(0.3); x.lineWidth = 0.08; x.strokeRect(-w / 2, -h / 2, w, h); }, (r() - 0.5) * 0.3);
  for (let i = 0; i < 4; i++) { const a = r() * 6.28, d = 26 + r() * 2.4; x.strokeStyle = dk(0.26); x.lineWidth = 0.24; for (const o of [0, 1.35]) { x.beginPath(); x.arc(0, 0, d + o, a, a + 0.1 + r() * 0.06); x.stroke(); } }
  x.textAlign = 'center'; x.textBaseline = 'middle'; const via = (t, a, d, s) => en(a, d, () => { x.scale(1, 1.5); x.fillStyle = th.mark; x.globalAlpha = 0.75; x.font = `${s}px Bungee, sans-serif`; x.fillText(t, 0, 0); x.globalAlpha = 1; });
  via(th.via[0], -1.2, 28.7, 1.25); via(th.via[1], -2.05, 26.3, 1.2); via(th.via[2], 1.75, 28.7, 1.05);
  if (z > 2) { x.globalAlpha = 1; return; }
  for (let i = 0; i < 16; i++) en(r() * 6.28, 7 + r() * 15, () => { x.fillStyle = dk(0.035 + r() * 0.04); for (let j = 0; j < 3; j++) { x.beginPath(); x.ellipse(r() * 0.8, r() * 0.8, 0.3 + r() * 0.8, 0.2 + r() * 0.5, r() * 3, 0, 7); x.fill(); } });
  for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = 7 + r() * 16; x.fillStyle = i % 3 ? dk(0.2) : lt(0.3); x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, 0.05 + r() * 0.05, 0, 7); x.fill(); }
  // tiza de colores, siempre fuera del centro
  const tiza = (c, w = 0.09) => { x.strokeStyle = x.fillStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.globalAlpha = 0.62; };
  if (z === 0) en(2.45, 18.6, () => { tiza('#ffffff'); x.font = '0.62px "Permanent Marker", cursive'; let y = 0, n = 1; for (const k of [1, 1, 2, 1, 2, 1]) { for (let i = 0; i < k; i++) { const X = (i - (k - 1) / 2) * 0.95 + (r() - 0.5) * 0.07; x.strokeRect(X - 0.45, y - 0.45, 0.9 + (r() - 0.5) * 0.06, 0.9); x.fillText(n++, X, y + 0.04); } y -= 0.95; } x.beginPath(); x.arc(0, y - 0.1, 0.62, 0, 7); x.stroke(); x.font = '0.42px "Permanent Marker", cursive'; x.fillText('CIELO', 0, y - 0.08); }, 0.35);
  if (z < 2) en(z ? 0.4 : -0.25, 17.8, () => { tiza('#ff5a8a', 0.12); x.beginPath(); x.moveTo(0, 0.95); x.bezierCurveTo(-1.7, -0.2, -0.85, -1.35, 0, -0.45); x.bezierCurveTo(0.85, -1.35, 1.7, -0.2, 0, 0.95); x.stroke(); tiza('#ffffff'); x.font = '0.52px "Permanent Marker", cursive'; x.fillText(z ? 'M+J' : 'L+P', 0, 0.02); }, 0.5);
  if (z === 1) en(2.7, 18, () => { tiza('#ffffff'); x.strokeRect(-1.2, -1.2, 2.4, 2.4); for (const i of [-0.4, 0.4]) { x.beginPath(); x.moveTo(i, -1.2); x.lineTo(i, 1.2); x.moveTo(-1.2, i); x.lineTo(1.2, i); x.stroke(); } x.font = '0.8px "Permanent Marker", cursive'; [['X', 0, 0], ['O', -1, -1], ['X', 1, -1], ['O', 1, 1], ['X', -1, 1], ['O', 0, -1]].forEach(([t, a, b]) => x.fillText(t, a * 0.8, b * 0.8 + 0.05)); }, 0.2);
  if (z === 2) for (let i = 0; i < 7; i++) en(r() * 6.28, 9 + r() * 12, () => { const c = i % 2 ? '255,90,208' : '95,242,255', g = x.createRadialGradient(0, 0, 0.1, 0, 0, 1.5); g.addColorStop(0, `rgba(${c},.3)`); g.addColorStop(1, `rgba(${c},.05)`); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 1.5, 0.7, 0, 0, 7); x.ellipse(0.9, 0.5, 0.7, 0.35, 0.4, 0, 7); x.fill(); });
  x.globalAlpha = 1; x.lineCap = 'butt';
}

/* ================= Tu ciudad: el suelo que hay entre un sitio y otro ================= */
export const TILE = 12, LANE = 8.4;   // metros que mide el dibujo del suelo y el de la calle antes de repetirse
const wrap = (x, X, Y, go) => { for (const a of [-TILE, 0, TILE]) for (const b of [-TILE, 0, TILE]) if (Math.abs(X + a - TILE / 2) < TILE && Math.abs(Y + b - TILE / 2) < TILE) { x.save(); x.translate(X + a, Y + b); go(); x.restore(); } };
// Acera de la ciudad o la tierra, la nieve, la hierba… que cada sitio extiende a su alrededor
export function paintTile(th) {
  const px = 512, t = canvasTex(px, px, x => {
    const r = rng(907), dk = (a, c = '40,18,40') => `rgba(${c},${a})`, lt = a => `rgba(255,255,255,${a})`, F = th.floor, many = (n, go) => { for (let i = 0; i < n; i++) { const s = r(), q = r() * 3; wrap(x, r() * TILE, r() * TILE, () => { x.rotate(q); go(s, i); }); } };
    x.scale(px / TILE, px / TILE); x.fillStyle = th.out; x.fillRect(0, 0, TILE, TILE);
    if (F === 'losa' || F === 'granito' || F === 'disco') { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) & 1 ? lt(0.05 + r() * 0.03) : dk(0.03 + r() * 0.03); x.fillRect(i * 3, j * 3, 3, 3); x.strokeStyle = dk(0.07); x.lineWidth = 0.06; x.strokeRect(i * 3, j * 3, 3, 3); } return; }
    const c = { selva: '20,80,40', carpa: '20,90,50', nieve: '110,160,215', tierra: '120,40,10', arena: '150,100,40', hormigon: '40,50,60', luna: '30,32,70' }[F];
    many(26, (s, i) => { const R = 0.8 + s * 1.7, g = x.createRadialGradient(0, 0, 0, 0, 0, R), k = i % 2 ? c : '255,255,255', a = i % 2 ? 0.13 : F === 'nieve' ? 0.5 : 0.09; g.addColorStop(0, `rgba(${k},${a})`); g.addColorStop(0.5, `rgba(${k},${a})`); g.addColorStop(1, `rgba(${k},0)`); x.scale(1, 0.55); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill(); });
    if (F === 'selva' || F === 'carpa') many(150, (s, i) => { x.rotate(-0.8); x.strokeStyle = i % 3 ? dk(0.2, c) : 'rgba(220,245,130,.4)'; x.lineWidth = 0.07; x.beginPath(); for (const q of [-0.14, 0, 0.14]) { x.moveTo(q, 0.12); x.lineTo(q * 2.1, -0.16 - s * 0.16); } x.stroke(); });
    if (F === 'carpa') many(40, (s, i) => { x.fillStyle = ['#ffffff', '#ffe23d', '#ff8fc4'][i % 3]; x.beginPath(); x.arc(0, 0, 0.1, 0, 7); x.fill(); });
    if (F === 'tierra') many(9, s => { x.strokeStyle = dk(0.2, c); x.lineWidth = 0.06; x.beginPath(); x.moveTo(-0.9, 0); x.lineTo(-0.3, 0.2 * s); x.lineTo(0.2, -0.15); x.lineTo(0.9, 0.25); x.moveTo(-0.3, 0.2 * s); x.lineTo(-0.1, 0.7); x.stroke(); });
    if (F === 'arena') many(34, s => { x.strokeStyle = s > 0.5 ? lt(0.35) : dk(0.12, c); x.lineWidth = 0.07; x.rotate(-0.6); x.beginPath(); x.moveTo(-0.5, 0); x.quadraticCurveTo(-0.25, -0.16, 0, 0); x.quadraticCurveTo(0.25, 0.16, 0.5, 0); x.stroke(); });
    if (F === 'luna') many(11, s => crater({ x, dk, lt }, 0, 0, 0.25 + s * 0.6));
    if (F === 'hormigon') { x.strokeStyle = dk(0.2); x.lineWidth = 0.09; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) x.strokeRect(i * 6, j * 6, 6, 6); }
  }, { aniso: 8 }); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
// Un tramo de calle a lo ancho: acera, bordillo y dos carriles; en los sitios de tierra, un camino con rodadas
export function paintRoad(th) {
  const W = LANE * 2, t = canvasTex(1024, 512, x => {
    const r = rng(331), dk = (a, c = '40,18,40') => `rgba(${c},${a})`, lt = a => `rgba(255,255,255,${a})`, dirt = th.dirt; x.scale(1024 / W, 512 / LANE); x.translate(W / 2, 0); const col = (q, w, c) => { x.fillStyle = c; x.fillRect(q - w / 2, -1, w, LANE + 2); };
    if (dirt) { for (let i = 0; i < 9; i++) { x.globalAlpha = 0.16; col(0, 13.4 - i * 0.42, th.road); } x.globalAlpha = 1; col(0, 9.6, th.road); for (const s of [-3.3, -2, 2, 3.3]) col(s, 0.42, dk(0.13, dirt)); }
    else {
      col(0, W, dk(0.16)); col(0, W - 0.3, th.walk); x.strokeStyle = dk(0.12); x.lineWidth = 0.06; for (let y = 0; y < LANE - 0.01; y += LANE / 6) for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 5.7, y); x.lineTo(s * W / 2, y); x.stroke(); } for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 7, 0); x.lineTo(s * 7, LANE); x.stroke(); }
      col(0, 11.6, dk(0.3)); for (const s of [-1, 1]) col(s * 5.86, 0.12, lt(0.4)); col(0, 11, th.road); for (const s of [-1, 1]) col(s * 5.1, 0.12, th.mark); x.fillStyle = th.mark; for (let i = 0; i < 3; i++) x.fillRect(-0.14, 0.6 + i * LANE / 3, 0.28, 1.6);
    }
    for (let i = 0; i < 16; i++) { x.fillStyle = r() < 0.5 ? lt(0.05) : dk(0.07); x.beginPath(); x.ellipse((r() - 0.5) * 8.6, 1.3 + r() * (LANE - 2.6), 0.2 + r() * 0.3, 0.4 + r() * 0.8, 0, 0, 7); x.fill(); }
  }, { aniso: 8 }); t.wrapT = T.RepeatWrapping; return t;
}
// Paso de cebra
export const paintZebra = th => canvasTex(256, 64, x => { x.fillStyle = th.mark; for (let i = 0; i < 11; i++) x.fillRect(4 + i * 23, 4, 13, 56); }, { aniso: 8 });
// Hasta dónde llega el suelo de un sitio: entero alrededor de su plaza y, según te alejas, manchas cada vez más sueltas. road: distancia a la calle más cercana
export const REACH = 172;
export function paintMask(seed, road, inn) {
  const t = canvasTex(1024, 1024, x => {
    const r = rng(seed); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); x.scale(1024 / REACH, 1024 / REACH); x.translate(REACH / 2, REACH / 2); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, d = 43 + Math.sin(a * 7 + seed) * 1.6 + Math.sin(a * 17) * 1.3 + r(); x.lineTo(Math.cos(a) * d, Math.sin(a) * d); } x.fill();
    for (let i = 0; i < 1700; i++) { const a = r() * TAU, d = 40 + Math.sqrt(r()) * 42, k = (83 - d) / 42, X = Math.cos(a) * d, Y = Math.sin(a) * d, on = road(X, Y) < 0.5, R = (0.35 + 2.7 * k * k) * (0.6 + r() * 0.8) * (on ? 0.66 : 1), q = r(); if (!inn(X, Y, R * 1.8) || (on && d > 47) || q > k ** 1.5 * (on ? 0.75 : 1.15) + 0.03) continue; for (let j = 0; j < 4; j++) { x.beginPath(); x.ellipse(X + (r() - 0.5) * R * 1.5, Y + (r() - 0.5) * R * 1.1, R * (0.5 + r() * 0.5), R * (0.3 + r() * 0.4), 0, 0, 7); x.fill(); } }
  }); t.colorSpace = T.NoColorSpace; return t;
}
