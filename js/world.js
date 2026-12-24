// Los tres escenarios: suelo, ciudad, obstáculos y luz.
import * as T from '../lib/three.module.min.js';
import { B, mesh, alive, canvasTex, shared, rng, damp } from './gfx.js';
import { City } from './city.js';
import { Signs } from './signs.js';
import { rockGeo } from './models.js';

export const R = 22;               // radio de la plaza
const dim = c => '#' + new T.Color(c).multiplyScalar(0.62).getHexString(), PI = Math.PI, SIZE = 84;     // lado del suelo pintado

const CALM = matchMedia('(prefers-reduced-motion: reduce)');   // sin balanceos si el sistema pide menos movimiento

export const THEMES = [
  { name: 'El Barrio', boss: 'Don Fajardo', sky: '#7fdcd6', haze: '#a9e8df', plaza: '#f3cfa0', tile: '#e8bd88', road: '#7d7589', walk: '#ecdcc8', out: '#dcb98c', mark: '#fff4d9',
    walls: ['#ff7f5e', '#ffb09a', '#ffc94d', '#fff0d8', '#35b8a6', '#f2587a'], roof: '#c9553d', win: '#3f6d86', winGlow: 0.15, lit: '#ffe9a8',
    hemi: ['#ffffff', '#c79a8a', 1.75], sun: ['#fff0cf', 2.6, [-9, 17, 9]], rim: '#fff3d0', rimK: 0.28 },
  { name: 'Distrito Financiero', boss: 'Doña Virtudes', sky: '#ff9468', haze: '#ffb088', plaza: '#8fcfcb', tile: '#7cc0be', road: '#46506e', walk: '#e9ddd0', out: '#6fa9ad', mark: '#fff1d6',
    walls: ['#2b6f9e', '#3d86b8', '#4f5fa8', '#f3e6dc', '#24588a', '#e9745a'], roof: '#3f3a5c', win: '#ffd9a0', winGlow: 0.6, lit: '#ffe9c0',
    hemi: ['#fff3ea', '#7f86b0', 1.75], sun: ['#ffd9b0', 2.5, [-13, 13, 6]], rim: '#ffc09a', rimK: 0.4 },
  { name: 'Avenida Neón', boss: 'Monopolio S. A.', sky: '#2a1a5e', haze: '#4a2a86', plaza: '#6a5aa8', tile: '#5d4d9a', road: '#2c2352', walk: '#7f6fc0', out: '#3c2f74', mark: '#5ff2ff',
    walls: ['#33286b', '#43307f', '#28306f', '#5a2f7d', '#203a74', '#3a2360'], roof: '#1f1748', win: '#ff5ad0', winGlow: 1, lit: '#5ff2ff',
    hemi: ['#c9c2ff', '#5a3f9c', 1.9], sun: ['#d5d0ff', 1.9, [-9, 17, 9]], rim: '#8fe9ff', rimK: 0.55 },
];

// Suelo pintado: baldosas con bisel, juntas, desgaste y sombras de contacto bajo todo lo que se apoya en él.
function paintGround(th, z, spots) {
  const px = 2048, k = px / SIZE, dk = (a, c = '40,18,40') => `rgba(${c},${a})`, lt = a => `rgba(255,255,255,${a})`;
  return canvasTex(px, px, x => {
    const r = rng(77 + z); x.fillStyle = th.out; x.fillRect(0, 0, px, px); x.translate(px / 2, px / 2); x.scale(k, k);
    const disc = (rad, c) => { x.fillStyle = c; x.beginPath(); x.arc(0, 0, rad, 0, PI * 2); x.fill(); };
    const ring = (rad, w, c) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(0, 0, rad, 0, PI * 2); x.stroke(); };
    // Baldosa: cara plana, luz arriba a la izquierda y sombra abajo a la derecha
    const slab = (i, j, s, c, a) => { x.globalAlpha = a; x.fillStyle = c; x.fillRect(i, j, s, s); x.globalAlpha = 1; const e = s * 0.045; x.fillStyle = lt(0.2); x.fillRect(i, j, s, e); x.fillRect(i, j, e, s); x.fillStyle = dk(0.11); x.fillRect(i, j + s - e, s, e); x.fillRect(i + s - e, j, e, s); };
    x.save(); x.rotate(PI / 4);
    for (let i = -20; i < 20; i++) for (let j = -20; j < 20; j++) if ((i + j) & 1) { x.fillStyle = r() < 0.5 ? lt(0.05) : dk(0.045); x.fillRect(i * 3, j * 3, 3, 3); }
    // calles en diagonal, para la lectura isométrica
    x.fillStyle = dk(0.16); x.fillRect(-7.7, -60, 15.4, 120); x.fillRect(-60, -7.7, 120, 15.4); x.fillStyle = th.walk; x.fillRect(-7.5, -60, 15, 120); x.fillRect(-60, -7.5, 120, 15);
    x.fillStyle = dk(0.22); x.fillRect(-5.75, -60, 11.5, 120); x.fillRect(-60, -5.75, 120, 11.5); x.fillStyle = th.road; x.fillRect(-5.5, -60, 11, 120); x.fillRect(-60, -5.5, 120, 11);
    x.fillStyle = th.mark; for (let i = -60; i < 60; i += 3) { x.fillRect(-0.14, i, 0.28, 1.6); x.fillRect(i, -0.14, 1.6, 0.28); }
    x.restore();
    // anillo de calzada y acera con losas
    disc(31.7, dk(0.16)); disc(31.5, th.walk); x.strokeStyle = dk(0.12); x.lineWidth = 0.07; for (let i = 0; i < 100; i++) { const a = i / 100 * PI * 2; x.beginPath(); x.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); x.lineTo(Math.cos(a) * 31.5, Math.sin(a) * 31.5); x.stroke(); }
    disc(30.2, dk(0.3)); disc(30, th.road); ring(29.4, 0.12, th.mark); ring(25.2, 0.12, th.mark);
    for (let i = 0; i < 70; i++) { const a = r() * PI * 2, d = 25 + r() * 4.6; x.fillStyle = r() < 0.5 ? lt(0.05) : dk(0.07); x.beginPath(); x.ellipse(Math.cos(a) * d, Math.sin(a) * d, 0.4 + r() * 1.3, 0.2 + r() * 0.4, a + PI / 2, 0, PI * 2); x.fill(); }
    x.strokeStyle = th.mark; x.lineWidth = 0.28; x.setLineDash([1.8, 1.8]); x.beginPath(); x.arc(0, 0, 27.4, 0, PI * 2); x.stroke(); x.setLineDash([]);
    for (let q = 0; q < 4; q++) { x.save(); x.rotate(PI / 4 + q * PI / 2); x.fillStyle = th.mark; for (let i = -5; i <= 5; i++) x.fillRect(25, i * 1.0 - 0.28, 4.6, 0.56); x.restore(); }
    // bocas de las avenidas: la calzada corta la acera, con ceda el paso para el que entra
    for (let q = 0; q < 4; q++) { x.save(); x.rotate(PI / 4 + q * PI / 2); x.fillStyle = th.road; x.fillRect(29.2, -5.5, 3, 11); x.fillStyle = th.mark; x.fillRect(30.4, -0.14, 1.8, 0.28); for (let i = 0; i < 4; i++) x.fillRect(30.4, -5.1 + i * 1.25, 0.42, 0.8); x.restore(); }
    for (let i = 0; i < 6; i++) { const a = 0.3 + i * 1.05, X = Math.cos(a) * 26.3, Y = Math.sin(a) * 26.3; x.fillStyle = dk(0.4); x.beginPath(); x.arc(X, Y, 0.62, 0, PI * 2); x.fill(); x.fillStyle = lt(0.16); x.beginPath(); x.arc(X, Y, 0.5, 0, PI * 2); x.fill(); x.fillStyle = dk(0.4); for (let j = -1; j < 2; j++) x.fillRect(X - 0.32, Y + j * 0.22 - 0.05, 0.64, 0.1); }
    // bordillo y plaza
    disc(24.85, dk(0.3)); disc(24.6, th.walk); x.strokeStyle = dk(0.13); x.lineWidth = 0.07; for (let i = 0; i < 76; i++) { const a = i / 76 * PI * 2; x.beginPath(); x.moveTo(Math.cos(a) * 23.4, Math.sin(a) * 23.4); x.lineTo(Math.cos(a) * 24.6, Math.sin(a) * 24.6); x.stroke(); } ring(24.5, 0.14, lt(0.35)); disc(23.55, dk(0.16)); disc(23.4, th.plaza);
    x.save(); x.beginPath(); x.arc(0, 0, 23.4, 0, PI * 2); x.clip(); x.rotate(PI / 4);
    for (let i = -12; i < 12; i++) for (let j = -12; j < 12; j++) {
      const odd = (i + j) & 1, m = r();
      if (m < 0.16) for (let q = 0; q < 4; q++) slab(i * 2 + (q % 2), j * 2 + (q >> 1), 1, (q % 3 ? 1 : 0) ^ odd ? th.tile : th.plaza, 0.9);   // algunas van partidas en cuatro
      else slab(i * 2, j * 2, 2, odd ? th.tile : th.plaza, odd ? 0.78 + r() * 0.22 : 1);
      if (r() < 0.05) { x.strokeStyle = dk(0.16); x.lineWidth = 0.05; x.beginPath(); let X = i * 2 + r() * 2, Y = j * 2; x.moveTo(X, Y); for (let q = 0; q < 3; q++) x.lineTo(X += r() * 0.7 - 0.3, Y += 0.4 + r() * 0.2); x.stroke(); }
    }
    x.restore();
    ring(22.4, 0.5, dk(0.1)); ring(22.4, 0.34, th.mark); ring(21.85, 0.1, th.mark);
    // rosetón central
    disc(6.45, dk(0.14)); disc(6.2, th.walk); ring(5.95, 0.1, dk(0.12)); disc(5.7, th.tile);
    for (let i = 0; i < 12; i++) for (const m of [-1, 1]) { x.save(); x.rotate(i * PI / 6); x.fillStyle = th.plaza; x.beginPath(); x.moveTo(0, 0); x.lineTo(1.25 * m, -4.6); x.lineTo(0, -5.4); x.fill(); x.fillStyle = m > 0 ? dk(0.08) : lt(0.2); x.beginPath(); x.moveTo(0, 0); x.lineTo(1.25 * m, -4.6); x.lineTo(0, -5.4); x.fill(); x.restore(); }
    historia(x, th, z, dk, lt);
    disc(1.75, dk(0.14)); disc(1.6, th.walk); disc(1.1, th.mark); ring(1.1, 0.08, dk(0.15));
    // luz suave en el centro y borde algo más oscuro
    let g = x.createRadialGradient(0, 0, 2, 0, 0, 24); g.addColorStop(0, lt(0.12)); g.addColorStop(0.6, lt(0)); g.addColorStop(1, dk(0.1)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 24.6, 0, PI * 2); x.fill();
    for (const [X, Y, R2, a = 0.42] of spots) { g = x.createRadialGradient(X, Y, R2 * 0.35, X, Y, R2); g.addColorStop(0, dk(a)); g.addColorStop(1, dk(0)); x.fillStyle = g; x.beginPath(); x.arc(X, Y, R2, 0, PI * 2); x.fill(); }
  }, { aniso: 8 });
}

// Lo que deja la gente en el suelo: parches, frenazos, manchas, tizas y chicles
function historia(x, th, z, dk, lt) {
  const r = rng(410 + z), en = (a, d, go, t = 0) => { x.save(); x.translate(Math.cos(a) * d, Math.sin(a) * d); x.rotate(a + PI / 2 + t); go(); x.restore(); };
  for (let i = 0; i < 9; i++) en(r() * 6.28, 26 + r() * 3, () => { const w = 1 + r() * 2.2, h = 0.7 + r() * 0.9; x.fillStyle = dk(0.2); x.fillRect(-w / 2, -h / 2, w, h); x.strokeStyle = dk(0.3); x.lineWidth = 0.08; x.strokeRect(-w / 2, -h / 2, w, h); }, (r() - 0.5) * 0.3);
  for (let i = 0; i < 4; i++) { const a = r() * 6.28, d = 26 + r() * 2.4; x.strokeStyle = dk(0.26); x.lineWidth = 0.24; for (const o of [0, 1.35]) { x.beginPath(); x.arc(0, 0, d + o, a, a + 0.1 + r() * 0.06); x.stroke(); } }
  x.textAlign = 'center'; x.textBaseline = 'middle'; const via = (t, a, d, s) => en(a, d, () => { x.scale(1, 1.5); x.fillStyle = th.mark; x.globalAlpha = 0.75; x.font = `${s}px Bungee, sans-serif`; x.fillText(t, 0, 0); x.globalAlpha = 1; });
  via('TAXI', -1.2, 28.7, 1.25); via('BUS', -2.05, 26.3, 1.2); via(['DESPACIO', 'CARGA', 'VADO'][z], 1.75, 28.7, 1.05);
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

function building(b, th, x, z, w, h, d, r, r2, chim, signs) {
  const beat = 1 + r2() * 0.99, live = (n = 0) => ({ limb: [beat, n] });   // cada casa se mueve a su ritmo
  b.at(x, 0, z, PI / 4); b.def = live();
  const wall = th.walls[r() * th.walls.length | 0], base = th.walls[r() * th.walls.length | 0], neon = th.winGlow === 1, trim = neon ? '#6d5bc0' : '#fff3e2';
  b.box(w, h, d, wall, 0, h / 2, 0, { c: 0.12 }); b.box(w + 0.3, 0.45, d + 0.3, th.roof, 0, h, 0, { c: 0.1 }); b.box(w - 0.5, 0.1, d - 0.5, '#2a1a1f', 0, h + 0.2, 0, { c: 0 }); b.box(w + 0.1, 1.9, d + 0.1, base, 0, 0.95, 0, { c: 0 }); b.box(w + 0.22, 0.16, d + 0.22, trim, 0, 1.98, 0, { c: 0 }); b.box(w + 0.18, 0.14, d + 0.18, trim, 0, h - 0.55, 0, { c: 0 });
  // Rótulo en una fachada (a veces en las dos): ocupa el sitio de la primera fila de ventanas
  const shop = signs && h > 4.2, side = r2() < 0.5 ? 0 : 1, both = r2() < 0.3, has = [shop && (both || side === 0), shop && (both || side === 1)], S = Math.SQRT1_2, glow = th.winGlow === 1 ? 0.95 : 0.32;
  const wall3 = (f, u, y, out) => { const lx = f ? -(w / 2 + out) : u, lz = f ? u : d / 2 + out; return [x + (lx + lz) * S, y, z + (lz - lx) * S]; }, face = (f, cx, cy, W, H, out) => [[cx - W / 2, cy - H / 2], [cx + W / 2, cy - H / 2], [cx + W / 2, cy + H / 2], [cx - W / 2, cy + H / 2]].map(([u, y]) => wall3(f, u, y, out));
  if (shop) { const id = signs.next(Math.hypot(x, z) < 49); for (const f of [0, 1]) if (has[f]) { const W = Math.min(4.6, (f ? d : w) * 0.78), H = W / 4, y = 2.18 + H / 2; b.box(f ? 0.2 : W + 0.18, H + 0.16, f ? W + 0.18 : 0.2, signs.color(id), f ? -w / 2 - 0.08 : 0, y, f ? 0 : d / 2 + 0.08, { c: 0.04 }); signs.put(face(f, 0, y, W, H, 0.2), f ? [-S, 0, S] : [S, 0, S], id, false, beat, glow); } }
  const nx = Math.max(2, Math.round(w / 1.5)), ny = Math.max(1, Math.floor((h - 2.4) / 1.7));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const lit = r() < 0.3, tw = lit || r2() < 0.2, col = tw ? th.lit : th.win, o = { glow: tw ? Math.max(0.5, th.winGlow) : th.winGlow, c: 0.02, ...live(tw ? 0.01 + r2() * 0.98 : 0) }, u = -w / 2 + (i + 0.5) * w / nx, v = -d / 2 + (i + 0.5) * d / nx, y = 2.9 + j * 1.7;
    if (neon && !lit && r() < 0.45) continue;
    if (j || !has[0]) { b.box(w / nx * 0.55, 1.0, 0.1, col, u, y, d / 2, o); if (!neon) b.box(w / nx * 0.68, 0.12, 0.26, trim, u, y - 0.56, d / 2 + 0.05, { c: 0 }); }
    if (j || !has[1]) { b.box(0.1, 1.0, d / nx * 0.55, col, -w / 2, y, v, o); if (!neon) b.box(0.26, 0.12, d / nx * 0.68, trim, -w / 2 - 0.05, y - 0.56, v, { c: 0 }); }
  }
  // Bajos: escaparate, puerta y toldo a rayas en las dos caras que ve la cámara
  for (const f of [0, 1]) {
    const L = f ? d : w, H2 = (f ? w : d) / 2, box = (bw, bh, bd, c, u, y, out, o) => f ? b.box(bd, bh, bw, c, -H2 - out, y, u, o) : b.box(bw, bh, bd, c, u, y, H2 + out, o), door = r() < 0.5 ? -1 : 1, aw = r();
    box(L * 0.46, 1.05, 0.1, neon ? '#ff5ad0' : '#ffe6a3', -door * L * 0.16, 0.98, 0.06, { glow: neon ? 0.9 : 0.45, c: 0 }); box(0.95, 1.5, 0.1, '#5b2b1a', door * L * 0.3, 0.78, 0.06, { c: 0 }); box(0.6, 0.6, 0.12, '#8fe9ff', door * L * 0.3, 1.1, 0.07, { glow: 0.4, c: 0 });
    if (aw < 0.8) { const c = ['#ff3b30', '#ffcf1f', '#00b3a4', '#4f7dff'][aw * 5 | 0], n = 7, W2 = L * 0.86; for (let i = 0; i < n; i++) { const o = { c: 0, glow: neon ? 0.45 : 0, ...(f ? { rz: 0.42 } : { rx: 0.42 }) }; box(W2 / n, 0.09, 0.95, i % 2 ? '#ffffff' : c, -W2 / 2 + (i + 0.5) * W2 / n, 1.86, 0.45, o); } }
  }
  const t = r();
  if (t < 0.3) { b.cyl(0.75, 0.75, 1.25, '#b5793c', 0.3, h + 1.05, 0); b.cyl(0.78, 0.78, 0.1, '#7a4a22', 0.3, h + 1.2, 0); b.cone(0.9, 0.65, th.roof, 0.3, h + 2, 0); }
  else if (t < 0.6) { b.box(1.3, 0.8, 1.1, '#cfd6df', -0.5, h + 0.55, 0.3, { c: 0.08 }); b.cyl(0.36, 0.36, 0.06, '#5b6375', -0.5, h + 0.97, 0.3, { seg: 10 }); b.cyl(0.16, 0.16, 0.9, '#cfd6df', 1, h + 0.6, -0.8, { seg: 8 }); chim.push([x + (1 - 0.8) * Math.SQRT1_2, h + 1.1, z + (-1 - 0.8) * Math.SQRT1_2]); }
  else if (t < 0.8) { b.cyl(0.05, 0.05, 2.6, '#5b6375', 0, h + 1.4, 0, { seg: 6 }); b.sph(0.15, '#ff3b30', 0, h + 2.7, 0, { glow: 1, seg: 8, ...live(1 + r2() * 0.98) }); b.box(1.2, 0.05, 0.05, '#5b6375', 0, h + 2.1, 0, { c: 0 }); }
  else if (h > 6) { b.box(4.5, 2.35, 0.2, '#3a3550', 0, h + 1.75, d * 0.2, { c: 0.05 }); signs?.ad(face(0, 0, h + 1.75, 4.24, 2.12, d * 0.2 - d / 2 + 0.12), [S, 0, S], beat, glow + 0.1); for (let i = 0; i < 6; i++) b.box(0.2, 0.2, 0.2, '#ffffff', (i / 5 - 0.5) * 4, h + 3.02, d * 0.2, { c: 0, glow: 1, ...live(1 + (i % 2) * 0.5) }); b.cyl(0.07, 0.07, 1, '#5b6375', -w * 0.25, h + 0.4, d * 0.2, { seg: 6 }); b.cyl(0.07, 0.07, 1, '#5b6375', w * 0.25, h + 0.4, d * 0.2, { seg: 6 }); }
  if (r2() < 0.4 && t < 0.8) { const X = w / 2 - 0.5, Z = d / 2 - 0.5, c = ['#ff3b30', '#ffcf1f', '#27cbb8', '#ff5ad0'][r2() * 4 | 0]; b.cyl(0.06, 0.06, 2.7, '#fff3e2', X, h + 1.4, Z, { seg: 6 }); for (let i = 0; i < 7; i++) b.box(0.27, 0.95, 0.07, c, X - 0.17 - i * 0.26, h + 2.2, Z, { c: 0, ...live(2 + (i + 0.5) / 7.2) }); }
  b.def = {}; b.at();
}
function tree(b, x, z, s, z3, alta) {
  b.at(x, 0, z, x, s); b.def = { limb: [2 + Math.abs(x * 0.37 + z * 0.61) % 0.99, 0] }; const c = z3 ? ['#ff5ad0', '#d13fd6', '#ff9be4'] : ['#5fc25a', '#43a34a', '#8fdc6a'];
  if (alta) { b.cyl(0.11, 0.15, 0.7, '#8a5a36', 0, 0.35, 0, { seg: 7 }); b.sph(0.6, c[1], 0, 1.15, 0, { seg: 9, gloss: 0 }); b.sph(0.52, c[0], 0.04, 1.85, 0, { seg: 9, gloss: 0, sy: 1.25 }); b.sph(0.34, c[2], -0.03, 2.62, 0, { seg: 8, gloss: 0, sy: 1.5 }); b.def = {}; return b.at(); }
  b.cyl(0.6, 0.66, 0.16, z3 ? '#6d5bc0' : '#d56a45', 0, 0.08, 0, { seg: 10 }); b.cyl(0.13, 0.22, 1.35, '#8a5a36', 0, 0.68, 0, { seg: 8 });
  b.sph(0.82, c[0], 0, 1.95, 0, { seg: 10, gloss: 0 }); b.sph(0.58, c[1], 0.52, 1.62, 0.26, { seg: 8, gloss: 0 }); b.sph(0.55, c[1], -0.48, 1.6, 0.3, { seg: 8, gloss: 0 }); b.sph(0.5, c[0], 0.05, 1.62, -0.52, { seg: 7, gloss: 0 }); b.sph(0.46, c[2], -0.16, 2.42, 0.16, { seg: 8, gloss: 0, line: false }); b.def = {}; b.at();
}
function lamp(b, x, z, lit) { b.at(x, 0, z); b.cyl(0.2, 0.26, 0.3, '#3a3550', 0, 0.15, 0, { seg: 8 }); b.cyl(0.07, 0.1, 3, '#3a3550', 0, 1.5, 0, { seg: 8 }); b.cyl(0.2, 0.12, 0.14, '#3a3550', 0, 2.94, 0, { seg: 8, line: false }); b.sph(0.28, lit ? '#8ff7ff' : '#fff3c2', 0, 3.18, 0, { seg: 10, glow: lit ? 1 : 0.6 }); b.cone(0.24, 0.16, '#3a3550', 0, 3.48, 0, { seg: 8, line: false }); b.at(); }
function cone(b, x, z, down) { b.at(x, down ? 0.18 : 0, z, x, 1, down ? 1.45 : 0); b.box(0.5, 0.07, 0.5, '#2a1a1f', 0, 0.04, 0, { c: 0.02 }); b.cone(0.2, 0.62, '#ff6a1f', 0, 0.36, 0, { seg: 9 }); b.cyl(0.115, 0.145, 0.11, '#ffffff', 0, 0.4, 0, { seg: 9, line: false }); b.at(); }
// Trastos de la calle: miran al centro de la plaza (+z)
const STREET = {
  reciclaje(b, zi, r) { ['#2f9e57', '#ffc72b', '#2f6fd0'].forEach((c, i) => { const X = (i - 1) * 1.28, t = (r() - 0.5) * 0.16; b.box(1.06, 0.98, 0.92, c, X, 0.62, 0, { c: 0.16, ry: t, gloss: 0.3 }); b.box(1.12, 0.2, 0.98, dim(c), X, 1.16, 0, { c: 0.08, ry: t }); b.box(0.5, 0.12, 0.04, '#2a1a1f', X, 0.92, 0.48, { c: 0, ry: t, line: false }); b.box(0.34, 0.26, 0.03, '#ffffff', X, 0.58, 0.47, { c: 0, ry: t, line: false }); }); if (r() < 0.7) { b.box(0.5, 0.42, 0.44, '#c08a52', 2.1, 0.21, 0.3, { c: 0.03, ry: 0.5 }); b.sph(0.28, '#3a3550', 2.0, 0.22, -0.35, { seg: 8, sy: 0.85 }); } },
  banco(b) { for (const y of [0.52, 0.86, 1.1]) b.box(2.1, 0.12, y < 0.6 ? 0.62 : 0.1, '#b5703c', 0, y, y < 0.6 ? 0.06 : -0.27, { c: 0.03 }); for (const s of [-1, 1]) { b.box(0.12, 0.5, 0.6, '#3a3550', s * 0.8, 0.25, 0.04, { c: 0.03 }); b.box(0.1, 0.72, 0.1, '#3a3550', s * 0.8, 0.82, -0.32, { c: 0.02, line: false }); } b.box(0.5, 0.03, 0.36, '#f4ecd8', 0.4, 0.6, 0.08, { c: 0, ry: 0.4, line: false }); },
  buzon(b) { b.cyl(0.38, 0.42, 1.2, '#ffc72b', 0, 0.62, 0, { seg: 12, gloss: 0.4 }); b.dome(0.4, '#ffc72b', 0, 1.2, 0, { seg: 12 }); b.box(0.42, 0.07, 0.06, '#2a1a1f', 0, 1.02, 0.37, { c: 0, line: false }); b.cyl(0.43, 0.43, 0.1, '#1c3f8f', 0, 0.4, 0, { seg: 12, line: false }); },
  parada(b, zi) { const F = '#5b6375'; for (const s of [-1, 1]) b.box(0.1, 2.3, 0.1, F, s * 1.5, 1.15, -0.45, { c: 0.02 }); b.box(3.4, 0.12, 1.5, zi === 2 ? '#ff5ad0' : '#d2371f', 0, 2.36, 0, { c: 0.05 }); b.box(2.9, 1.3, 0.05, '#a9dcec', 0, 1.35, -0.45, { c: 0, glow: 0.2, line: false }); b.box(2.4, 0.1, 0.42, '#b5703c', 0, 0.55, -0.2, { c: 0.03 }); b.box(0.9, 1.4, 0.12, '#ffffff', 1.95, 1.2, 0.1, { c: 0.03, ry: -0.5 }); b.box(0.74, 1.1, 0.14, '#ff8a3d', 1.95, 1.25, 0.11, { c: 0, ry: -0.5, line: false, glow: 0.3 }); },
  moto(b, zi, r) { for (let i = 0; i < 2; i++) { const X = i * 1.15 - 0.5, c = ['#27cbb8', '#ff3b30', '#ffffff', '#ffc72b'][r() * 4 | 0], t = 0.25 + r() * 0.25; for (const s of [-0.62, 0.62]) b.cyl(0.29, 0.29, 0.14, '#2a1a1f', X + s * Math.sin(t), 0.3, s * Math.cos(t), { rz: PI / 2, ry: 0, seg: 12 }); b.box(0.34, 0.3, 0.92, c, X, 0.62, -0.1, { c: 0.1, ry: t, gloss: 0.5 }); b.box(0.3, 0.12, 0.62, '#2a1a1f', X - 0.05, 0.84, -0.24, { c: 0.05, ry: t }); b.box(0.36, 0.7, 0.14, c, X + 0.12, 0.72, 0.42, { c: 0.05, ry: t, rx: -0.2 }); b.box(0.62, 0.06, 0.06, '#2a1a1f', X + 0.11, 1.1, 0.36, { c: 0, ry: t }); } },
  maceta(b, zi, r) { for (const s of [-1, 1]) { b.cyl(0.4, 0.3, 0.52, '#d56a45', s * 0.75, 0.26, 0, { seg: 10 }); b.sph(0.46, zi === 2 ? '#d13fd6' : '#43a34a', s * 0.75, 0.78 + r() * 0.1, 0, { seg: 9, gloss: 0 }); } b.box(0.62, 0.95, 0.08, '#2a1a1f', 0.05, 0.5, 0.35, { c: 0.02, rx: -0.2, ry: 0.15 }); for (let i = 0; i < 4; i++) b.box(0.4 - (i % 2) * 0.12, 0.05, 0.03, '#fff1d6', 0.05, 0.74 - i * 0.14, 0.41 + i * 0.028, { c: 0, rx: -0.2, ry: 0.15, line: false }); },
};
// Techo o sombrilla de gajos a dos colores
const slices = (b, r, h, n, y, c1, c2) => { for (let i = 0; i < n; i++) b.ext(`gajo${r},${h},${n},${i}`, () => new T.ConeGeometry(r, h, 1, 1, true, i * PI * 2 / n, PI * 2 / n), i % 2 ? c1 : c2, 0, y, 0, { line: false }); b.cone(r, h, c1, 0, y, 0, { seg: n, line: 'only' }); };
const bush = (b, y, k) => { b.def = { limb: [2.3, 0] }; b.sph(0.62 * k, '#5fc25a', 0, y + 0.42 * k, 0, { seg: 11, gloss: 0 }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.6; b.sph(0.42 * k, i % 2 ? '#43a34a' : '#52b451', Math.cos(a) * 0.45 * k, y + 0.24 * k, Math.sin(a) * 0.45 * k, { seg: 9, gloss: 0 }); } b.sph(0.36 * k, '#8fdc6a', -0.1 * k, y + 0.78 * k, 0.1 * k, { seg: 9, gloss: 0, line: false }); b.def = {}; };
const SOLID = {
  kiosk(b) { b.cyl(1.15, 1.15, 1.9, '#fff6e6', 0, 0.95, 0, { seg: 8 }); b.cyl(1.24, 1.28, 0.55, '#00b3a4', 0, 0.28, 0, { seg: 8 }); b.cyl(1.3, 1.3, 0.1, '#ffffff', 0, 0.58, 0, { seg: 8, line: false }); slices(b, 1.75, 0.95, 8, 2.38, '#ff3b30', '#ffffff'); b.cyl(1.75, 1.68, 0.16, '#ff3b30', 0, 1.86, 0, { seg: 8 }); b.sph(0.2, '#ffd400', 0, 2.95, 0, { seg: 10 });
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 8, X = Math.sin(a), Z = Math.cos(a); b.box(0.66, 0.74, 0.1, '#5b2b1a', X * 1.04, 1.14, Z * 1.04, { ry: a }); b.box(0.54, 0.62, 0.12, ['#ffcf1f', '#ff7f5e', '#4fd0ff', '#ffcf1f'][i], X * 1.05, 1.14, Z * 1.05, { ry: a, glow: 0.3, line: false }); b.box(0.4, 0.09, 0.14, '#ffffff', X * 1.05, 1.32, Z * 1.05, { ry: a, glow: 0.3, c: 0.01 }); b.box(0.4, 0.24, 0.14, '#2a1a1f', X * 1.05, 1.08, Z * 1.05, { ry: a, c: 0.01 }); } return 1.35; },
  fountain(b) { b.lat([[1.42, 0.5], [1.5, 0.68], [1.74, 0.68], [1.78, 0.5], [1.7, 0.36], [1.85, 0.14], [1.85, 0]].reverse(), '#f3ebf2', 0, 0, 0, { seg: 22, line: false, gloss: 0 }); b.cyl(1.76, 1.85, 0.66, '#f3ebf2', 0, 0.33, 0, { seg: 22, line: 'only' }); b.cyl(1.5, 1.5, 0.1, '#35bdf0', 0, 0.52, 0, { seg: 22, glow: 0.45, line: false }); for (const q of [0.55, 0.95, 1.3]) b.tor(q, 0.03, '#c9f4ff', 0, 0.61, 0, { rx: PI / 2, seg: 20, glow: 0.7, line: false, limb: [4 + q * 0.5, 0] });
    b.lat([[0, 0], [0.4, 0], [0.2, 0.22], [0.17, 0.6], [0.3, 0.8], [0.82, 0.98], [0.86, 1.12], [0, 1.08]], '#f3ebf2', 0, 0.55, 0, { seg: 16, gloss: 0 }); b.cyl(0.74, 0.74, 0.05, '#35bdf0', 0, 1.66, 0, { seg: 16, glow: 0.45, line: false }); for (let i = 0; i < 6; i++) { const a = i * PI / 3; b.cap(0.05, 0.62, '#c9f4ff', Math.cos(a) * 0.92, 1.18, Math.sin(a) * 0.92, { seg: 6, glow: 0.7, line: false, limb: [4 + (i * 0.37) % 0.99, 0] }); } b.sph(0.3, '#8fe6ff', 0, 1.86, 0, { glow: 0.6, seg: 10, limb: [4.2, 0] }); b.sph(0.18, '#e2faff', 0, 2.2, 0, { glow: 0.8, seg: 8, line: false, limb: [4.5, 0] }); return 1.95; },
  planter(b) { b.box(1.7, 0.66, 1.7, '#d56a45', 0, 0.36, 0, { c: 0.12 }); b.box(1.84, 0.2, 1.84, '#ee8a62', 0, 0.66, 0, { c: 0.07 }); b.box(1.46, 0.1, 1.46, '#5a3a24', 0, 0.74, 0, { line: false }); for (const [q, w] of [[0, 0], [1, 1]]) b.box(w ? 1.74 : 0.5, 0.2, w ? 0.5 : 1.74, '#fff1d6', 0, 0.34, 0, { c: 0.02, line: false }); bush(b, 0.74, 1); for (let i = 0; i < 8; i++) { const a = i * 0.8, q = 0.5 + (i % 3) * 0.1; b.sph(0.12, ['#ff5a8a', '#ffd400', '#ffffff'][i % 3], Math.cos(a) * q, 1.22 + (i % 2) * 0.24, Math.sin(a) * q, { seg: 7, line: false }); } return 1.2; },
  neon(b) { b.cyl(1.0, 1.1, 0.5, '#3b2f6d', 0, 0.25, 0, { seg: 6 }); b.cyl(1.03, 1.03, 0.08, '#5ff2ff', 0, 0.46, 0, { seg: 6, glow: 1, line: false }); b.box(0.62, 3, 0.62, '#3b2f6d', 0, 1.7, 0, { c: 0.1 }); for (let i = 0; i < 5; i++) b.box(0.76, 0.14, 0.76, i % 2 ? '#ff5ad0' : '#5ff2ff', 0, 0.85 + i * 0.52, 0, { glow: 1, c: 0.05, line: false, limb: [0, 1 + i * 0.19] }); b.cyl(0.42, 0.3, 0.16, '#6d5bc0', 0, 3.24, 0, { seg: 8 }); b.ico(0.5, '#ffe23d', 0, 3.7, 0, { glow: 0.9 }); return 1.2; },
};
// Cielo en degradado, con nubes de juguete al fondo
const sky = th => canvasTex(4, 256, x => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, th.sky); g.addColorStop(0.75, th.haze); g.addColorStop(1, th.haze); x.fillStyle = g; x.fillRect(0, 0, 4, 256); });

export class World {
  constructor(scene) { this.scene = scene; this.group = null; this.solids = []; this.rocks = []; }
  build(z) {
    const zi = z % 3, th = THEMES[zi], r = rng(1000 + z * 97), r2 = rng(5000 + z * 31), chim = [];   // r2: adornos, sin alterar el reparto de obstáculos
    if (this.group) { this.scene.remove(this.group); this.group.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.dispose?.(); if (!o.material.userData.shared) { o.material.map?.dispose(); o.material.dispose(); } } }); }
    const g = this.group = new T.Group(); this.theme = th; this.solids = []; this.rocks = [];
    this.scene.background?.dispose?.(); this.scene.background = sky(th); this.scene.fog = new T.Fog(th.haze, 46, 118);
    shared.uRim.value.set(th.rim); shared.uRimK.value = th.rimK; shared.uGlow.value = zi === 2 ? 1.3 : 0.5;
    const spots = [];   // sombras de contacto que se pintan en el suelo
    const far = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshLambertMaterial({ color: th.out })); far.rotation.x = -PI / 2; far.position.y = -0.05; g.add(far);
    // Ciudad: rejilla girada 45°. Solo al fondo y a los lados, para no tapar al jugador.
    const b = new B({ lines: false }), near = new B(), cell = 8.4, signs = new Signs(zi, r2);   // 'near' es lo que rodea la plaza: lleva contorno
    for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) {
      const cx = (i + 0.5) * cell, cz = (j + 0.5) * cell, x = (cx + cz) * Math.SQRT1_2, zz = (cz - cx) * Math.SQRT1_2, dist = Math.hypot(x, zz);
      if (dist < 37.5 || dist > 84 || zz > 12 || Math.abs(x) > 62 || (Math.abs(cx) < 9 || Math.abs(cz) < 9)) continue;
      const h = (zi === 0 ? 5 + r() * 6 : zi === 1 ? 9 + r() * 16 : 8 + r() * 14) * (0.8 + Math.min(0.8, (dist - 37) / 50)) * (zz > -4 ? 0.7 : 1);
      building(b, th, x, zz, 5.6 + r() * 1.4, h, 5.6 + r() * 1.4, r, r2, chim, signs);
    }
    for (let i = 0; i < 30; i++) { const a = i / 30 * PI * 2, front = Math.sin(a) > 0.35; if (Math.abs(((a + PI / 4) % (PI / 2)) - 0) < 0.2 || Math.abs(((a + PI / 4) % (PI / 2)) - PI / 2) < 0.2) continue; const a2 = a + (r2() - 0.5) * 0.09, d2 = 33.7 - r2() * 1.1, x = Math.cos(a2) * d2, zz = Math.sin(a2) * d2; if (i % 3 === 0 && !front) { lamp(near, x, zz, zi === 2); spots.push([x, zz, 0.8]); } else { const k = front ? 0.55 + r() * 0.2 : 0.9 + r() * 0.5; tree(near, x, zz, k, zi === 2, r2() < 0.36); spots.push([x, zz, 1.9 * k, 0.36]); } }
    for (let i = 0; i < 9; i++) r();   // hueco de los antiguos coches aparcados: mantiene los niveles como estaban
    // vallas del borde
    for (let i = 0; i < 56; i++) {
      const a = i / 56 * PI * 2; if (i % 7 < 2) { if (i % 7 === 0 && r2() < 0.6) cone(near, Math.cos(a) * 24.2, Math.sin(a) * 24.2, r2() < 0.25); continue; } const q = 24.1 + (r2() - 0.5) * 0.22; near.at(Math.cos(a) * q, 0, Math.sin(a) * q, -a + (r2() - 0.5) * 0.2);
      near.box(0.2, 0.36, 2.1, '#ffffff', 0, 0.58, 0, { c: 0.07 }); for (const t of [-0.72, 0, 0.72]) near.box(0.22, 0.37, 0.36, i % 2 ? '#ff3b30' : zi === 2 ? '#ff5ad0' : '#ff3b30', 0, 0.58, t, { c: 0.02, line: false }); for (const t of [-0.75, 0.75]) near.box(0.3, 0.42, 0.18, '#4a4152', 0, 0.21, t, { c: 0.05 });
      spots.push([Math.cos(a) * 24.1, Math.sin(a) * 24.1, 1.1, 0.26]);
    }
    // Mobiliario de la acera de enfrente, repartido sin compás
    { const P = Object.keys(STREET), n0 = r2() * P.length | 0; for (let i = 0; i < 13; i++) { const a = (i + 0.2 + r2() * 0.6) / 13 * PI * 2, c = ((a + PI / 4) % (PI / 2)) * 2 / PI; if (Math.abs(c - 0.5) > 0.36) continue; const X = Math.cos(a) * 31, Z = Math.sin(a) * 31; near.at(X, 0, Z, -a - PI / 2 + (r2() - 0.5) * 0.12); STREET[P[(n0 + i * 5) % P.length]](near, zi, r2); spots.push([X, Z, 1.5, 0.3]); } }
    if (zi < 2) for (let i = 0; i < 9; i++) { const x = -96 + i * 24 + r() * 8, y = 34 + r() * 16, k = 2.6 + r() * 2.4; for (let q = -2; q <= 2; q++) b.sph(k * (1.15 - Math.abs(q) * 0.26), zi ? '#ffe3d2' : '#ffffff', x + q * k * 0.85, y - Math.abs(q) * k * 0.1, -104, { seg: 10, glow: 0.5, sz: 0.5, sy: 0.72, limb: [3 + i * 0.105, 0] }); }
    g.add(signs.build()); near.at(); for (const o of [b, near]) { const m = alive(o.build(), false); m.receiveShadow = false; m.matrixAutoUpdate = false; g.add(m); }
    // Obstáculos sólidos y piedras traicioneras
    const free = (x, zz, d) => this.solids.every(s => Math.hypot(s.x - x, s.z - zz) > s.r + d) && this.rocks.every(s => Math.hypot(s.x - x, s.z - zz) > d + 0.6);
    const s = new B(), kinds = [['kiosk', 'planter', 'fountain', 'planter'], ['planter', 'fountain', 'planter', 'kiosk'], ['neon', 'planter', 'neon', 'neon']][zi];
    kinds.forEach((k, i) => { const a = PI / 4 + i * PI / 2 + (r() - 0.5) * 0.7, d = 10.5 + r() * 4, x = Math.cos(a) * d, zz = Math.sin(a) * d; s.at(x, 0, zz, PI / 4); const rad = SOLID[k](s); this.solids.push({ x, z: zz, r: rad }); spots.push([x, zz, rad * 1.75, 0.5]); });
    s.at(); g.add(alive(s.build())); this.city = new City(g, zi === 2, chim); this.sway = zi ? 1.2 : 2;   // los rascacielos se mecen menos: son más altos
    const rg = rockGeo(), n = 7 + Math.min(5, z);
    for (let t = 0; this.rocks.length < n && t < 300; t++) { const a = r() * PI * 2, d = 6.5 + r() * 13, x = Math.cos(a) * d, zz = Math.sin(a) * d; if (!free(x, zz, 3)) continue; const m = mesh(rg.clone()); m.position.set(x, 0, zz); m.rotation.y = r() * 6; m.scale.setScalar(1.05 + r() * 0.3); g.add(m); this.rocks.push({ x, z: zz, r: 0.62, cd: 0, m }); spots.push([x, zz, 1.05, 0.4]); }
    const ground = new T.Mesh(new T.PlaneGeometry(SIZE, SIZE), new T.MeshLambertMaterial({ map: paintGround(th, zi, spots) })); ground.rotation.x = -PI / 2; ground.receiveShadow = true; g.add(ground);
    this.scene.add(g); return th;
  }
  // La ciudad se mueve sola y reacciona: salta con los golpes, se dobla con el viento y baila al ganar
  update(rdt, g) {
    const dt = rdt * (g.ts ?? 1), w = g.sim?.wind, s = g.shake || 0, calm = CALM.matches; shared.uTime.value += dt;
    this.dance = damp(this.dance ?? 1, g.state === 'won' ? 3 : 1, 3, rdt); if (s > (this.last || 0) + 0.15) this.vel = (this.vel || 0) + s * 11; this.last = s; this.vel = ((this.vel || 0) - (this.jump || 0) * 170 * rdt) * Math.exp(-5 * rdt); this.jump = (this.jump || 0) + this.vel * rdt;
    shared.uDance.value = calm ? 0 : this.dance; shared.uHouse.value = calm ? 0 : Math.min(this.dance, 2.2) * this.sway; shared.uThump.value = calm ? 0 : this.jump; const v = shared.uWind.value; v.x = damp(v.x, calm || !w ? 0 : w.x / 60, 3, rdt); v.y = damp(v.y, calm || !w ? 0 : w.z / 60, 3, rdt);
    this.city?.update(dt, this.dance);
  }
  // Empuja un círculo fuera de los obstáculos. Devuelve la normal del choque si lo hay.
  collide(o, rad) {
    let hit = null;
    for (const s of this.solids) { const dx = o.x - s.x, dz = o.z - s.z, d = Math.hypot(dx, dz), m = s.r + rad; if (d < m && d > 1e-4) { o.x = s.x + dx / d * m; o.z = s.z + dz / d * m; hit = [dx / d, dz / d]; } }
    return hit;
  }
  clear(x, z, d) { return this.solids.every(s => Math.hypot(s.x - x, s.z - z) > s.r + d) && this.rocks.every(s => Math.hypot(s.x - x, s.z - z) > d); }
}
