// Rótulos de las tiendas y vallas de las azoteas. Se pintan a mano en un lienzo, uno a uno, y se pegan a las fachadas.
import * as T from '../lib/three.module.min.js';
import { canvasTex, toon, mesh } from './gfx.js';

const SLAB = '"Alfa Slab One", Bungee, serif', CURSIVA = 'Yellowtail, "Brush Script MT", cursive', ROTU = '"Permanent Marker", "Comic Sans MS", cursive', GORDA = 'Bungee, Impact, sans-serif', LISA = 'Rubik, sans-serif';
export const SIGN_FONTS = [['60px "Alfa Slab One"', 'BAR'], ['60px Yellowtail', 'Casa'], ['60px "Permanent Marker"', 'SE']];
const W = 512, H = 128, AH = 256, COLS = 2;   // rótulos de 4:1 y vallas de 2:1, a dos columnas

/* ---- Dibujitos ---- */
const ICON = {
  tijeras(x) { x.lineWidth = 7; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 15, 24, 11, 0, 7); x.stroke(); x.beginPath(); x.moveTo(s * 9, 15); x.lineTo(-s * 15, -36); x.stroke(); } },
  pez(x) { x.beginPath(); x.ellipse(-6, 0, 32, 17, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(20, 0); x.lineTo(42, -17); x.lineTo(36, 0); x.lineTo(42, 17); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(-22, -4, 4, 0, 7); x.fill(); x.lineWidth = 3; for (const i of [-6, 4, 14]) { x.beginPath(); x.moveTo(i, -9); x.lineTo(i - 5, 0); x.lineTo(i, 9); x.stroke(); } x.globalCompositeOperation = 'destination-over'; },
  llave(x) { x.rotate(0.7); x.fillRect(-6, -18, 12, 56); x.beginPath(); x.arc(0, -26, 17, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; x.fillRect(-6, -48, 12, 24); x.globalCompositeOperation = 'destination-over'; },
  tornillo(x) { x.rotate(-0.35); x.fillRect(-20, -38, 40, 14); x.beginPath(); x.moveTo(-9, -22); x.lineTo(9, -22); x.lineTo(5, 30); x.lineTo(0, 42); x.lineTo(-5, 30); x.fill(); x.lineWidth = 4; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(-13, -10 + i * 12); x.lineTo(13, -16 + i * 12); x.stroke(); } },
  jarra(x) { x.fillRect(-22, -20, 34, 52); x.lineWidth = 8; x.strokeRect(12, -8, 16, 26); for (const [a, b, r] of [[-18, -24, 12], [-4, -30, 14], [10, -23, 11]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } },
  gallo(x) { x.beginPath(); x.arc(0, 6, 22, 0, 7); x.fill(); x.beginPath(); x.moveTo(-20, 0); x.quadraticCurveTo(-46, -8, -36, -38); x.quadraticCurveTo(-22, -26, -8, -12); x.fill(); x.beginPath(); x.arc(20, -22, 12, 0, 7); x.fill(); x.beginPath(); x.moveTo(30, -26); x.lineTo(46, -19); x.lineTo(30, -14); x.fill(); for (const i of [12, 20, 28]) { x.beginPath(); x.arc(i, -36, 5, 0, 7); x.fill(); } x.lineWidth = 5; x.beginPath(); x.moveTo(-4, 26); x.lineTo(-6, 42); x.moveTo(8, 26); x.lineTo(8, 42); x.stroke(); },
  folios(x) { x.rotate(-0.12); for (const [a, b] of [[12, 10], [0, 0], [-12, -10]]) { x.globalCompositeOperation = 'destination-out'; x.fillRect(a - 27, b - 34, 54, 68); x.globalCompositeOperation = 'source-over'; x.lineWidth = 5; x.strokeRect(a - 22, b - 29, 44, 58); } x.lineWidth = 4; for (const y of [-24, -12, 0]) { x.beginPath(); x.moveTo(-26, y); x.lineTo(2, y); x.stroke(); } },
  corazon(x) { x.beginPath(); x.moveTo(0, 36); x.bezierCurveTo(-62, -4, -30, -50, 0, -18); x.bezierCurveTo(30, -50, 62, -4, 0, 36); x.fill(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 5; x.beginPath(); x.moveTo(-44, 16); x.lineTo(46, -20); x.stroke(); x.globalCompositeOperation = 'source-over'; x.lineWidth = 5; x.beginPath(); x.moveTo(-54, 20); x.lineTo(-30, 10); x.moveTo(32, -14); x.lineTo(54, -23); x.stroke(); },
};

/* ---- Letras ---- */
const fit = (x, font, t, size, max, w8 = '') => { x.font = `${w8} ${size}px ${font}`; const w = x.measureText(t).width; if (w > max) { size *= max / w; x.font = `${w8} ${size}px ${font}`; } return size; };
// Letra a letra, cada una con su pulso: nadie rotula dos iguales
const suelta = (x, t, cx, cy, r, k = 1, each) => { const ws = [...t].map(c => x.measureText(c).width), w = ws.reduce((a, b) => a + b, 0); let X = cx - w / 2; x.textAlign = 'center'; [...t].forEach((c, i) => { x.save(); x.translate(X + ws[i] / 2, cy + (r() - 0.5) * 7 * k); x.rotate((r() - 0.5) * 0.1 * k); each?.(i, c); x.fillText(c, 0, 0); x.restore(); X += ws[i]; }); };
const sub = (x, t, y, c, max = W - 70) => { x.fillStyle = c; x.textAlign = 'center'; x.letterSpacing = '2px'; fit(x, LISA, t, 21, max, 700); x.fillText(t, W / 2, y); x.letterSpacing = '0px'; };
const icon = (x, k, X, Y, c, s = 1) => { const o = document.createElement('canvas'); o.width = o.height = 128; const q = o.getContext('2d'); q.translate(64, 64); q.fillStyle = q.strokeStyle = c; q.lineCap = 'round'; ICON[k](q); x.drawImage(o, X - 64 * s, Y - 64 * s, 128 * s, 128 * s); };

// Estilos de rótulo. d = { t: nombre, s: coletilla, a: fondo, b: letra, c: acento, i: dibujo }
const STYLE = {
  cursiva(x, d) { x.save(); x.translate(W / 2, d.s ? 47 : 64); x.rotate(-0.035); fit(x, CURSIVA, d.t, d.s ? 80 : 90, W - 60); x.textAlign = 'center'; x.fillStyle = d.c; x.fillText(d.t, 4, 5); x.fillStyle = d.b; x.fillText(d.t, 0, 0); const w = Math.min(W - 90, x.measureText(d.t).width) / 2; x.strokeStyle = d.b; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(-w * 0.7, 36); x.quadraticCurveTo(w * 0.1, 27, w, 33); x.stroke(); x.restore(); if (d.s) sub(x, d.s, 111, d.b); },
  bloque(x, d) { const y = d.s ? 53 : 65; fit(x, GORDA, d.t, 62, W - 54); x.textAlign = 'center'; x.fillStyle = d.c; for (let i = 7; i > 0; i--) x.fillText(d.t, W / 2 + i, y + i); x.fillStyle = d.b; x.fillText(d.t, W / 2, y); if (d.s) sub(x, d.s, 108, d.b); },
  marco(x, d) { x.strokeStyle = d.c; x.lineWidth = 4; x.strokeRect(13, 13, W - 26, H - 26); x.lineWidth = 2; x.strokeRect(20, 20, W - 40, H - 40); x.fillStyle = d.b; x.textAlign = 'center'; fit(x, SLAB, d.t, 52, W - 74); x.fillText(d.t, W / 2, d.s ? 55 : 66); if (d.s) sub(x, d.s, 95, d.c, W - 100); },
  dibujo(x, d) { x.fillStyle = d.c; x.fillRect(0, 0, 118, H); icon(x, d.i, 59, 64, d.a, 0.95); x.fillStyle = d.b; x.textAlign = 'left'; const y = d.s ? 53 : 66; fit(x, SLAB, d.t, 54, W - 156); x.fillText(d.t, 136, y); if (d.s) { fit(x, LISA, d.s, 22, W - 156, 700); x.fillStyle = d.c; x.fillText(d.s, 138, 98); } },
  mano(x, d, r) { x.fillStyle = d.b; fit(x, ROTU, d.t, 66, W - 50); suelta(x, d.t, W / 2, d.s ? 52 : 66, r); if (d.s) { fit(x, ROTU, d.s, 28, W - 60); x.fillStyle = d.c; suelta(x, d.s, W / 2, 103, r, 0.5); } x.fillStyle = d.b; for (let i = 0; i < 4; i++) { const X = 60 + r() * 390, l = 8 + r() * 18; x.globalAlpha = 0.8; x.fillRect(X, 70, 3, l); x.beginPath(); x.arc(X + 1.5, 70 + l, 3, 0, 7); x.fill(); x.globalAlpha = 1; } },
  neon(x, d, r) { // tubo doblado: halo, color y alma blanca. 'x' marca la letra fundida
    const y = d.s ? (d.f ? 46 : 52) : 66, f = d.f === 1 ? CURSIVA : GORDA; fit(x, f, d.t, d.f === 1 ? 76 : 56, W - 64); x.lineJoin = 'round'; const ws = [...d.t].map(c => x.measureText(c).width), w = ws.reduce((a, b) => a + b, 0); let X = W / 2 - w / 2; x.textAlign = 'left';
    [...d.t].forEach((c, i) => { const off = i === d.x; x.shadowColor = d.b; x.shadowBlur = off ? 0 : 20; x.strokeStyle = off ? '#5b5480' : d.b; x.lineWidth = 6; x.strokeText(c, X, y); x.shadowBlur = 0; if (!off) { x.strokeStyle = '#ffffff'; x.lineWidth = 1.6; x.strokeText(c, X, y); } X += ws[i]; }); if (d.s) sub(x, d.s, 108, d.c); },
};
function board(x, d, r) {
  x.fillStyle = d.a; x.fillRect(0, 0, W, H); if (d.k === 'mano') { x.globalAlpha = 0.12; x.fillStyle = '#6b4a2a'; for (let i = 0; i < 4; i++) x.fillRect(0, i * 32 + 30, W, 2); x.globalAlpha = 1; }
  x.textBaseline = 'middle'; STYLE[d.k](x, d, r);
  // el tiempo: chorretones bajo los tornillos y algún desconchón
  for (const X of [14, W - 14]) { const g = x.createLinearGradient(0, 12, 0, 70); g.addColorStop(0, 'rgba(70,35,20,.34)'); g.addColorStop(1, 'rgba(70,35,20,0)'); x.fillStyle = g; x.fillRect(X - 3, 12, 5 + r() * 3, 40 + r() * 50); x.fillStyle = 'rgba(30,15,20,.75)'; x.beginPath(); x.arc(X, 12, 4, 0, 7); x.fill(); }
  if (d.k !== 'neon') for (let i = 0; i < 5; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.18)' : 'rgba(40,20,20,.14)'; x.beginPath(); x.ellipse(r() * W, r() < 0.5 ? r() * 14 : H - r() * 14, 5 + r() * 20, 2 + r() * 4, r(), 0, 7); x.fill(); }
}
// Valla: titular a dos líneas, coletilla y dibujo
function ad(x, d, r) {
  x.fillStyle = d.a; x.fillRect(0, 0, W, AH); x.textBaseline = 'middle'; d.p?.(x, d, r); const L = d.t.split('|'), f = { c: CURSIVA, s: SLAB, m: ROTU, g: GORDA }[d.f], cx = d.x ?? W / 2, max = d.w ?? W - 50; x.textAlign = 'center';
  const size = Math.min(...L.map(t => fit(x, f, t, d.z ?? (L.length > 1 ? 76 : 100), max))); x.font = `${size}px ${f}`; L.forEach((t, i) => { const y = 100 + (i - (L.length - 1) / 2) * size * 1.04; x.fillStyle = d.c; x.fillText(t, cx + 4, y + 5); x.fillStyle = d.b; x.fillText(t, cx, y); });
  if (d.s) { x.fillStyle = d.b; fit(x, LISA, d.s, 32, max, 800); x.fillText(d.s, cx, 214); }
}
const rayos = (x, d) => { x.save(); x.globalAlpha = 0.35; x.fillStyle = d.c; x.translate(d.x ?? W / 2, 120); for (let i = 0; i < 14; i++) { x.rotate(Math.PI / 7); x.beginPath(); x.moveTo(0, 0); x.lineTo(-40, -420); x.lineTo(40, -420); x.fill(); } x.restore(); };
const cara = x => { // el candidato, con el bigote que le ha pintado algún vecino
  x.fillStyle = '#ff6a00'; x.fillRect(20, 200, 150, 60); x.fillStyle = '#cf8b5c'; x.beginPath(); x.ellipse(95, 130, 58, 70, 0, 0, 7); x.fill(); x.fillStyle = '#221d34'; x.beginPath(); x.ellipse(95, 84, 62, 40, 0, Math.PI, 0); x.fill(); x.fillStyle = '#ffd21f'; x.fillRect(33, 78, 124, 14); x.fillStyle = '#1d1016'; x.fillRect(46, 106, 98, 26); x.fillStyle = '#fff'; x.fillRect(68, 168, 54, 14); x.fillStyle = '#ffd21f'; x.fillRect(98, 168, 12, 14);
  x.strokeStyle = '#1b2a8a'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(95, 152); x.bezierCurveTo(70, 146, 56, 158, 40, 140); x.moveTo(95, 152); x.bezierCurveTo(120, 146, 136, 160, 152, 138); x.stroke(); x.lineWidth = 5; x.beginPath(); x.moveTo(60, 66); x.lineTo(48, 28); x.moveTo(128, 66); x.lineTo(142, 30); x.stroke(); };
const botella = x => { x.save(); x.translate(430, 126); x.rotate(0.16); x.fillStyle = '#bff3e6'; x.fillRect(-28, -30, 56, 130); x.beginPath(); x.moveTo(-28, -30); x.quadraticCurveTo(-12, -60, -11, -96); x.lineTo(11, -96); x.quadraticCurveTo(12, -60, 28, -30); x.fill(); x.fillStyle = '#ff3b30'; x.fillRect(-28, 0, 56, 46); x.fillRect(-14, -108, 28, 14); x.fillStyle = '#ffffff'; for (const [a, b, r] of [[-10, 80, 5], [12, 66, 4], [-4, -14, 4], [8, -44, 3]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } x.restore(); };
const frasco = x => { x.fillStyle = '#ffb3ea'; x.fillRect(364, 100, 96, 110); x.fillStyle = '#ff5ad0'; x.fillRect(364, 150, 96, 60); x.fillStyle = '#ffe23d'; x.fillRect(392, 58, 40, 42); };

/* ---- Quién tiene tienda en cada escenario ---- */
const S = (k, t, s, a, b, c, o) => ({ k, t, s, a, b, c, ...o }), A = (f, t, s, a, b, c, o) => ({ f, t, s, a, b, c, ...o });
const TOWN = [
  { signs: [
    S('cursiva', 'Casa Paqui', 'COMIDAS Y CENAS', '#a81f2d', '#fff3d9', '#5c0d18'), S('bloque', 'BAR EL ATASCO', 'HAY CARACOLES', '#12665a', '#ffd84a', '#083a33'), S('dibujo', 'MARI LOLI', 'Peluquería. También perros', '#fff1e4', '#c2246b', '#ff7fab', { i: 'tijeras' }),
    S('dibujo', 'EL TORNILLO SUELTO', 'Ferretería', '#ffd23a', '#2a1a1f', '#d2371f', { i: 'tornillo' }), S('dibujo', 'LA RASPA', 'Pescadería. Lunes no hay', '#e9f7ff', '#0d4f86', '#1f7fc2', { i: 'pez' }), S('marco', 'ULTRAMARINOS BENITO', 'CASA FUNDADA EN 1961', '#1f3d2b', '#f7e3b0', '#d9a93f'),
    S('bloque', 'AUTOESCUELA CALADO', 'APROBADOS: ALGUNOS', '#ffffff', '#1c56b8', '#a9c8f5'), S('cursiva', 'Churrería Amparo', '', '#fff0c9', '#b3331d', '#f3c27a'), S('marco', 'MERCERÍA EL DEDAL', 'BOTONES SUELTOS', '#f8d6dc', '#7a2340', '#b8506f'),
    S('dibujo', 'EL PARCHE', 'Taller. Se fía poco', '#dfe5ea', '#25313d', '#ff7a1a', { i: 'llave' }), S('mano', 'SE TRASPASA', 'razón: bar El Atasco', '#f6efe0', '#c5281c', '#2a1a1f'), S('cursiva', 'Zapatos Juanete', 'ANCHOS ESPECIALES', '#5a3420', '#ffe2b3', '#2c170c')],
  ads: [A('s', 'VOTA A|FAJARDO', '¿Y quién si no?', '#ffe08a', '#c22a1c', '#fff6dc', { x: 336, w: 300, p: cara }), A('c', 'Gaseosa|La Chispa', 'Pica, pero poco', '#1f8f7f', '#ffffff', '#0d5249', { x: 200, w: 350, z: 96, p: (x, d) => { rayos(x, d); botella(x); } }), A('g', 'COLCHONES|MORFEO', 'Hasta la hora de comer', '#2f3f8f', '#ffe27a', '#1a2459'), A('m', 'ESTE ESPACIO|SE ALQUILA', 'Lleva así desde 1998', '#f4ecd8', '#2a1a1f', '#e3d3ac')] },
  { signs: [
    S('marco', 'GESTORÍA PAPELEO', 'VUELVA USTED MAÑANA', '#f4efe2', '#23405e', '#8a6d3b'), S('bloque', 'SEGUROS QUIZÁS', 'YA IREMOS VIENDO', '#ffffff', '#0f7f86', '#a8dfe0'), S('marco', 'PÉREZ, PÉREZ Y CUÑADO', 'ABOGADOS', '#1f2b3f', '#f0d9a0', '#c79b4a'),
    S('bloque', 'LA BURBUJA', 'INMOBILIARIA', '#ff6f59', '#ffffff', '#b33a29'), S('cursiva', 'Café La Corbata', 'MENÚ DE NEGOCIOS', '#4a2b1c', '#ffe9c9', '#22110a'), S('bloque', 'BANCO DEL FONDO', 'A LA DERECHA', '#17324d', '#ffffff', '#e0a526'),
    S('dibujo', 'TRIPLICADO', 'Fotocopias, fotocopias, fotocopias', '#ffffff', '#30343f', '#ffb81f', { i: 'folios' }), S('marco', 'NOTARÍA ROMERAL', 'TERCERO IZQUIERDA', '#5b1f2a', '#f6e4c6', '#d4a75a'), S('bloque', 'HUMO CONSULTORES', 'CARO PERO RÁPIDO', '#2d2a4a', '#8ff0e0', '#141229'),
    S('mano', 'SE ALQUILA OFICINA', 'con goteras, sin fantasmas', '#fdf6e4', '#1f4fa0', '#c5281c'), S('bloque', 'CRÉDITOS YA', 'EL SUSTO, LUEGO', '#ffd31a', '#c21c1c', '#ffffff'), S('cursiva', 'Trajes Benítez', 'CABALLEROS CON PRISA', '#12233a', '#f3e7cf', '#000000')],
  ads: [A('g', '¿AGOBIO?|OTRO EDIFICIO', 'Inmobiliaria La Burbuja', '#ff6f59', '#ffffff', '#a83222', { p: rayos }), A('s', 'DOÑA VIRTUDES|LO SABE', 'Entregue sus facturas', '#e9f4f4', '#17646a', '#b9dcdc', { z: 60 }), A('c', 'Corbatas Garrote', 'Aprietan, pero lucen', '#23315c', '#ffd9a0', '#101833'), A('m', 'ESTE ESPACIO|TAMBIÉN', 'Llame. Por favor', '#f4ecd8', '#2a1a1f', '#e3d3ac')] },
  { signs: [
    S('neon', 'KARAOKE EL GALLO', '', '#1a1138', '#ff5ad0', '#8ff7ff', { x: 3 }), S('neon', 'Bingo La Abuela', 'HOY TOCA', '#241046', '#ffe23d', '#ff9be4', { f: 1 }), S('neon', 'HOSTAL PARAÍSO', 'VISTAS AL PATIO', '#101a3f', '#5ff2ff', '#ffe23d', { x: 8 }), S('bloque', 'RECREATIVOS 2000', 'NO SE DA CAMBIO', '#ff3d8b', '#fff36b', '#6b0f4a'),
    S('neon', 'CHURROS 24 H', '', '#2a0f2e', '#ff9a3d', '#ffffff'), S('dibujo', 'AMOR DE MADRE', 'Tatuajes. No se borra', '#150f2b', '#ff8fd8', '#5ff2ff', { i: 'corazon' }), S('neon', 'Tarot Doña Nieves', 'YA SABÍA QUE VENDRÍAS', '#1d0f3d', '#b98cff', '#5ff2ff', { f: 1 }), S('bloque', 'BILLARES LA BANDA', '', '#0f5a4a', '#ffffff', '#06241d'),
    S('neon', 'SALA TUGURIO', 'ENTRADA CON CARA SERIA', '#0d0d26', '#7dff8a', '#ff5ad0', { x: 1 }), S('dibujo', 'POLLOS ASADOS', 'Hasta que se acaben', '#ffcf1f', '#7a1220', '#ff3b30', { i: 'gallo' }), S('neon', 'Cine Emperador', 'SESIÓN DOBLE', '#2b0d18', '#ff5a5a', '#ffe23d', { f: 1 }), S('mano', 'CERRADO', 'vuelvo en cinco minutos (martes)', '#d9d2f5', '#5a1fa0', '#2a1a1f')],
  ads: [A('s', 'MONOPOLIO S. A.', 'Gracias por no tener elección', '#120d2b', '#ffd21f', '#7a2bd6', { p: rayos }), A('c', 'Perfume N.º 3', 'El 1 y el 2 olían peor', '#3a1259', '#ffc9f3', '#12041f', { x: 188, w: 330, p: frasco }), A('g', 'PRÓXIMAMENTE', 'Aún no sabemos qué', '#0d3b56', '#5ff2ff', '#06202f'), A('g', 'RADIO|INSOMNIO', 'Toda la noche dando la lata', '#ff3d8b', '#ffffff', '#7a0f45')] },
  { signs: [ // El Oeste
    S('marco', 'SALOON LA ESPUELA', 'SE DISPARA FUERA', '#5a2a18', '#ffe2a8', '#e0a23c'), S('bloque', 'DINAMITA LOLA', 'TRATO DELICADO', '#c9301e', '#ffe9b8', '#6b140c'), S('mano', 'BANCO', 'ya robado. vuelva el lunes', '#f0dcb0', '#7a2a14', '#3a1d14'),
    S('dibujo', 'EL HERRADOR', 'Caballos y zapatos', '#e8c98a', '#4a2414', '#8f4a22', { i: 'llave' }), S('marco', 'SHERIFF', 'SIESTA DE DOS A SEIS', '#23405e', '#ffe2a8', '#ffc93d'), S('cursiva', 'Hotel Cactus', 'CAMAS SIN PINCHOS', '#2f6b4a', '#fff0cf', '#14382a')],
  ads: [A('s', 'SE BUSCA|FAJARDO', 'Recompensa: un café', '#f0dcb0', '#4a2414', '#d8b87c'), A('m', 'PRÓXIMA SOMBRA|A 40 KM', 'Ánimo', '#d2602a', '#fff0cf', '#7a2a14')] },
  { signs: [ // La Sierra
    S('cursiva', 'Chocolate Abuela', 'QUEMA, PERO COMPENSA', '#6b2f1c', '#fff0d8', '#3a150c'), S('bloque', 'ESQUÍS BATACAZO', 'ALQUILER Y ESCAYOLAS', '#1f5fae', '#ffffff', '#0d3468'), S('marco', 'BAR EL CARÁMBANO', 'TODO MUY FRÍO', '#0f3f5c', '#d9f3ff', '#8fd0ee'),
    S('mano', 'REFUGIO SIN WIFI', 'pero con sopa', '#f3e4c8', '#8a2c1c', '#3a2a1f'), S('dibujo', 'EL TRINEO', 'Taller. Frenos aparte', '#ffffff', '#23405e', '#d2371f', { i: 'tornillo' }), S('cursiva', 'Quesos Marcial', 'SE HUELEN DESDE EL VALLE', '#ffd54a', '#5a3410', '#ffefb0')],
  ads: [A('g', 'PISTA NEGRA|MUY NEGRA', 'Usted verá', '#1a2438', '#ffffff', '#46618f'), A('c', 'Mantas Eulalia', 'Pican, pero abrigan', '#c2352b', '#fff0d8', '#6b140c')] },
  { signs: [ // La Feria
    S('bloque', 'TREN DE LA BRUJA', 'LA ESCOBA VA EN SERIO', '#6a2fb0', '#ffe23d', '#32115c'), S('bloque', 'TÓMBOLA ANTOJO', 'SIEMPRE TOCA (UN PEINE)', '#ffd21f', '#d21f4e', '#ffffff'), S('cursiva', 'Algodón Dulce', 'SE COME Y SE LLEVA PUESTO', '#ff8fc4', '#ffffff', '#c93b7e'),
    S('marco', 'TIRO AL PATO', 'EL PATO YA LO SABE', '#0f7f86', '#fff3c4', '#ffd21f'), S('bloque', 'CASA DEL TERROR', 'LOS PRECIOS, DENTRO', '#1d1433', '#8dff7a', '#3a1f66'), S('cursiva', 'Gofres Maruja', 'CON TODO', '#fff0c9', '#c4461d', '#f3c27a')],
  ads: [A('g', 'PERRITO|PILOTO', 'Aún no lo ha ganado nadie', '#27b5c9', '#ffffff', '#0d5f6d', { p: rayos }), A('s', 'LA NORIA|NO PARA', 'Literalmente', '#ff3f6e', '#fff3c4', '#8f1238', { p: rayos })] },
  { signs: [ // El Puerto
    S('dibujo', 'LONJA EL PULPO', 'Fresco. Casi todo', '#e9f7ff', '#0d4f86', '#1f7fc2', { i: 'pez' }), S('bloque', 'ADUANAS', '¿ALGO QUE DECLARAR?', '#173a52', '#ffffff', '#ff6a3d'), S('dibujo', 'CANTINA EL ANCLA', 'Se bebe de pie', '#ffd23a', '#2a1a1f', '#b5281c', { i: 'jarra' }),
    S('bloque', 'GRÚAS SUJETA', 'CASI NUNCA SE NOS CAE', '#ffc928', '#23252e', '#ffffff'), S('marco', 'NAUFRAGIOS S. L.', 'COMPRA Y VENTA', '#22384a', '#f0e2c0', '#7fc4d6'), S('mano', 'ALMACÉN 13', 'no preguntar', '#d9dfe3', '#b5281c', '#23252e')],
  ads: [A('g', 'CAJAS FUERTES|MUY FUERTES', 'Probadas desde arriba', '#1c4a63', '#ffd21f', '#0b2433'), A('c', 'Cruceros Mareo', 'Bolsa incluida', '#ff6a3d', '#ffffff', '#9c2f12')] },
  { signs: [ // La costa
    S('mano', 'CHIRINGUITO PEPE', 'paella sobre las tres', '#fff3d6', '#0f7f9c', '#ff6a3d'), S('cursiva', 'Helados Siroco', 'CORRA', '#ff8fb8', '#ffffff', '#c93b6e'), S('marco', 'HAMACAS DE ORO', 'NO ES UNA FORMA DE HABLAR', '#1a1a24', '#ffd76a', '#d9a93f'),
    S('bloque', 'SURF SIN OLAS', 'HAY QUE CREER', '#18a5b8', '#ffffff', '#0b5f70'), S('bloque', 'FACTOR 100', 'CREMAS Y CEMENTOS', '#ffb52e', '#ffffff', '#c4611a'), S('cursiva', 'Hostal Marea Alta', 'TRAIGA BOTAS', '#23507a', '#e6faff', '#0f2c47')],
  ads: [A('c', 'Costa Dorada', 'Se ruega no arañar', '#ffcf3d', '#7a3d0c', '#fff0b8', { p: rayos }), A('g', 'PISOS A PIE|DE AGUA', 'A veces dentro', '#18a5b8', '#ffffff', '#0b5f70')] },
  { signs: [ // La Luna
    S('neon', 'GRAVEDAD CERO', 'LAS COPAS SE VAN SOLAS', '#11152e', '#5ff2ff', '#ffe23d'), S('bloque', 'OXÍGENO A GRANEL', 'RESPIRE Y PAGUE', '#e9eef8', '#2f5fd0', '#a9bdf0'), S('neon', 'Motel El Cráter', 'SILENCIO TOTAL', '#1a1138', '#ff8fd8', '#8ff7ff', { f: 1 }),
    S('dibujo', 'QUESO LUNAR', 'Eran piedras. Perdón', '#ffe07a', '#3d3a5c', '#8a7fc0', { i: 'jarra' }), S('dibujo', 'TALLER PLATILLO', 'Abducciones aparte', '#d9dff0', '#23264a', '#6a5cff', { i: 'llave' }), S('mano', 'SE VENDE PARCELA', 'soleada catorce días seguidos', '#eef0f7', '#c5281c', '#3d3a5c')],
  ads: [A('g', 'LA TIERRA|QUEDA LEJOS', 'Compre aquí', '#1a2a6b', '#5ff2ff', '#0b1236'), A('s', 'MONOPOLIO S. A.', '¿Qué se creía?', '#120d2b', '#ffd21f', '#7a2bd6', { p: rayos })] },
  { signs: [ // La Selva
    S('mano', 'BAR LA LIANA', 'se entra colgado', '#f0dfb4', '#2f7a3a', '#c9563d'), S('dibujo', 'PLÁTANOS PACO', 'Por kilos o por monos', '#ffd21f', '#3d2412', '#2f8f4a', { i: 'corazon' }), S('marco', 'HOTEL EL TEMPLO', 'MIL AÑOS SIN REFORMAR', '#4a5a44', '#f7e9b8', '#d9a93f'),
    S('bloque', 'SAFARI TOÑÍN', 'VUELVEN CASI TODOS', '#c9563d', '#fff0b8', '#6e2417'), S('cursiva', 'Zumos Coco', 'CON SOMBRILLA', '#1f8a6a', '#fff6d8', '#0d4a38'), S('mano', 'NO DAR DE COMER', 'a los monos. Ya comen solos', '#fff6e0', '#c5281c', '#3d2412')],
  ads: [A('s', 'REPELENTE|ZUMBA', 'A veces los atrae', '#2f8f4a', '#fff0b8', '#123f22', { p: rayos }), A('m', 'SE BUSCA MONO|RESPONSABLE', 'Abstenerse el resto', '#f0dfb4', '#3d2412', '#d9c08a')] },
];

// Acumula carteles y los convierte en una sola malla con una sola textura
export class Signs {
  constructor(zi, r) { this.zi = zi; this.r = r; this.N = TOWN[zi].signs.length; this.A = TOWN[zi].ads.length; this.rows = Math.ceil(this.N / COLS); this.th = this.rows * H + Math.ceil(this.A / COLS) * AH; this.n = r() * this.N | 0; this.m = r() * this.A | 0; this.p = []; this.c = []; this.f = []; this.uv = []; this.nr = []; }
  next(near) { return near ? this.q = ((this.q ?? this.n) + 1) % this.N : this.n = (this.n + 5) % this.N; }   // la primera fila no repite tienda
  color(i) { const d = TOWN[this.zi].signs[i]; return d.k === 'mano' ? '#8a5a36' : d.c; }
  // esquinas a, b, c, d (abajo izq., abajo dcha., arriba dcha., arriba izq.); kind: rótulo o valla
  put(q, n, i, wide, beat, glow) {
    const x0 = i % COLS * W, y0 = wide ? this.rows * H + (i / COLS | 0) * AH : (i / COLS | 0) * H, h = wide ? AH : H, U = [[x0 + 2, y0 + h - 2], [x0 + W - 2, y0 + h - 2], [x0 + W - 2, y0 + 2], [x0 + 2, y0 + 2]].map(([a, b]) => [a / (W * COLS), 1 - b / this.th]);
    for (const k of [0, 1, 2, 0, 2, 3]) { this.p.push(...q[k]); this.uv.push(...U[k]); this.nr.push(...n); this.c.push(1, 1, 1); this.f.push(glow, beat, 0); }
  }
  ad(q, n, beat, glow) { this.put(q, n, this.m = (this.m + 1) % this.A, true, beat, glow); }
  // Los rótulos de un mismo sitio comparten lámina: se pinta una vez y sirve para todas las manzanas
  static sheet(zi, r) { const { signs, ads } = TOWN[zi], th = Math.ceil(signs.length / COLS) * H + Math.ceil(ads.length / COLS) * AH, rows = Math.ceil(signs.length / COLS), mat = toon(false, true); mat.map = canvasTex(W * COLS, th, x => { const cell = (X, Y, h, go) => { x.save(); x.beginPath(); x.rect(X, Y, W, h); x.clip(); x.translate(X, Y); go(); x.restore(); }; signs.forEach((d, i) => cell(i % COLS * W, (i / COLS | 0) * H, H, () => board(x, d, r))); ads.forEach((d, i) => cell(i % COLS * W, rows * H + (i / COLS | 0) * AH, AH, () => ad(x, d, r))); }, { aniso: 8 }); return mat; }
  build(mat = Signs.sheet(this.zi, this.r)) {
    const g = new T.BufferGeometry(), at = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n)); at('position', this.p, 3); at('normal', this.nr, 3); at('color', this.c, 3); at('aFx', this.f, 3); at('uv', this.uv, 2);
    const m = mesh(g, false, mat, true); m.receiveShadow = false; m.matrixAutoUpdate = false; return m;
  }
}
