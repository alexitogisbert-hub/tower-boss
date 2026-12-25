// Reto por enlace e imagen para compartir: la foto de la torre con los metros encima.
import { t } from './text.js';

const SITE = 'https://towerboss.vercel.app/', INK = '#2a1a1f', SUN = '#ffcf1f', RED = '#ff3b30', FONT = 'Bungee, "Arial Black", Impact, sans-serif';
export const PHOTO = { w: 1080, h: 1350, foot: 214 };   // 4:5: se ve entera en WhatsApp, Instagram y TikTok
// ?reto=84 en la dirección: metros que ha hecho quien envía el enlace
export const reto = Math.min(3000, Math.max(0, parseInt(new URLSearchParams(location.search).get('reto'), 10) || 0));

export function poster(shot, m, logo) {
  const { w, h, foot } = PHOTO, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; x.drawImage(shot, 0, 0, w, h); x.lineJoin = 'round';
  const txt = (s, X, Y, size, col, lw = size * 0.2, al = 'left') => { x.font = `${size}px ${FONT}`; x.textAlign = al; x.strokeStyle = INK; x.lineWidth = lw; x.strokeText(s, X, Y); x.fillStyle = col; x.fillText(s, X, Y); };
  x.save(); x.translate(58, 250); x.rotate(-0.06); const big = String(m), size = big.length > 3 ? 190 : 250; txt(big, 0, 0, size, SUN); const bw = x.measureText(big).width; txt('m', bw + 16, 0, size * 0.52, '#ffffff'); x.restore();
  x.save(); x.translate(66, 352); x.rotate(-0.06); x.font = `44px ${FONT}`; const q = t('¿Me superas?'), tw = x.measureText(q).width; x.fillStyle = INK; x.beginPath(); x.roundRect(-18, -50, tw + 36, 70, 16); x.fill(); x.fillStyle = '#ffffff'; x.textAlign = 'left'; x.fillText(q, 0, 0); x.restore();
  // pie: el toldo del juego, el logo y la dirección
  const y = h - foot, n = 9, s = w / n; x.fillStyle = SUN; x.fillRect(0, y, w, foot); for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? '#ffffff' : RED; x.fillRect(i * s, y - 34, s, 34); x.beginPath(); x.ellipse((i + 0.5) * s, y, s / 2, 30, 0, 0, Math.PI); x.fill(); }
  const L = 136, lx = 54, ly = y + 53; if (logo?.naturalWidth) { x.save(); x.beginPath(); x.roundRect(lx, ly, L, L, 36); x.fillStyle = INK; x.fill(); x.beginPath(); x.roundRect(lx + 6, ly + 6, L - 12, L - 12, 31); x.clip(); x.drawImage(logo, lx + 6, ly + 6, L - 12, L - 12); x.restore(); }
  txt('TOWER BOSS', lx + L + 30, ly + 66, 68, '#ffffff', 16); x.font = '800 36px Rubik, sans-serif'; x.fillStyle = INK; x.fillText('towerboss.vercel.app', lx + L + 32, ly + 118);
  return c;
}

export class Sharer {
  // Se prepara antes de que pulsen: el menú de compartir solo se abre si no hay esperas entre el toque y la llamada
  ready(canvas, m, won) { this.m = m; this.file = null; this.url = `${SITE}?reto=${m}`; this.text = t(won ? 'Reto superado: {} m en Tower Boss. Te toca.' : 'He llegado a {} m en Tower Boss. ¿Me superas?', m); canvas?.toBlob(b => { if (b && this.m === m) this.file = new File([b], `tower-boss-${m}m.jpg`, { type: 'image/jpeg' }); }, 'image/jpeg', 0.9); }
  // Devuelve 'sent', 'copied' o '' (cancelado)
  async send() {
    const text = `${this.text} ${this.url}`, files = this.file ? [this.file] : [];
    if (navigator.share) try { await navigator.share(files.length && navigator.canShare?.({ files }) ? { files, text } : { text }); return 'sent'; } catch (e) { if (e.name === 'AbortError') return ''; }
    try { await navigator.clipboard.writeText(text); return 'copied'; } catch { const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok ? 'copied' : ''; }
  }
}
