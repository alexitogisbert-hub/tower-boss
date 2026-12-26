// Progreso permanente: localStorage siempre, y copia en la cuenta si la página define window.cuenta().
import { CITY, UP_MAX, newCity, planted, unpack, LANDS } from './lands.js';
import { FLOORS, UPGRADES, MASTER, CARRIERS, MAX_LVL } from './config.js';
// Con ?ciudad en la dirección se prueba la ciudad con una partida aparte, sin tocar la de verdad
export const DEMO = new URLSearchParams(location.search).has('ciudad');
const KEY = DEMO ? 'tower-boss-prueba-ciudad' : 'imperio-a-cuestas-1';   // nombre antiguo del juego: se mantiene para no perder partidas guardadas
const fresh = () => ({ v: 1, capital: 0, earned: 0, spent: 0, lvl: {}, mast: {}, biz: [], carrier: 'bici', owned: ['bici'], zone: 0, sel: 0, best: {}, runs: 0, inf: 0, mute: false, quiet: false, whip: false, city: null });
// mute: sin sonidos · quiet: sin música. Antes un solo botón apagaba las dos cosas: quien lo tenía apagado sigue sin ninguna
const merge = s => fix({ ...fresh(), quiet: !!s.mute, ...JSON.parse(JSON.stringify(s)) });
// Pasado el nivel 10 se juega en tu ciudad. Quien ya iba por delante la encuentra con una torre en la plaza
const OLD = [['cafe', 3], ['gym', 2], ['bank', 2], ['casino', 3], ['cafe', 3], ['gym', 3]].map(([k, lvl]) => ({ k, lvl }));
function fix(d) { if (d.zone >= CITY) { d.zone = CITY; d.city ||= newCity(planted(OLD, d.best[CITY - 1] || 20000)); if (d.city.z.length >= LANDS.length) d.city.built = false; } d.sel = Math.min(d.sel, d.zone); return d; }
const demo = () => fix({ ...fresh(), capital: 60000, earned: 60000, spent: 1, runs: 9, whip: true, zone: CITY, sel: CITY, lvl: { steel: 7, power: 7, health: 7, magnet: 6, income: 7, seed: 6, haggle: 5, speed: 3, rescue: 3, whip: 5 }, biz: ['pizza', 'ice', 'clinic', 'tesla', 'disco'], mast: { cafe: 3, gym: 2, bank: 2 }, carrier: 'sumo', owned: ['bici', 'sumo'] });
const valid = d => d && d.v === 1 && typeof d.capital === 'number';

/* Código para llevarse la partida: TB1.<datos>.<suma de control>. Lo que llega de fuera no se usa tal cual: se rehace campo a campo con lo que el juego conoce */
const sum = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(36).padStart(7, '0'); };
const num = (v, max = 1e12) => Number.isFinite(v) ? Math.min(Math.max(v, 0), max) : 0, int = (v, max) => Math.floor(num(v, max)), list = v => Array.isArray(v) ? [...new Set(v)] : [];
const tower = t => typeof t === 'string' && t.length < 400 && unpack(t).every(([k, l]) => Object.hasOwn(FLOORS, k) && l >= 1 && l <= MAX_LVL);
function clean(s) {
  const d = fresh(); for (const k of ['capital', 'earned', 'spent']) d[k] = num(s[k]); for (const k of ['runs', 'inf']) d[k] = int(s[k], 1e6); d.zone = int(s.zone, CITY); d.sel = int(s.sel, d.zone); d.whip = !!s.whip;
  for (const k in UPGRADES) { const l = int(s.lvl?.[k], UPGRADES[k].max); if (l) d.lvl[k] = l; } for (const k in FLOORS) { const l = int(s.mast?.[k], MASTER.max); if (l) d.mast[k] = l; } for (let z = 0; z < CITY; z++) if (num(s.best?.[z])) d.best[z] = num(s.best[z]);
  d.biz = list(s.biz).filter(k => typeof k === 'string' && Object.hasOwn(FLOORS, k) && FLOORS[k].unlock); d.owned = ['bici', ...list(s.owned).filter(k => typeof k === 'string' && k !== 'bici' && Object.hasOwn(CARRIERS, k))]; if (d.owned.includes(s.carrier)) d.carrier = s.carrier;
  const c = s.city; if (d.zone >= CITY && c) { const z = []; for (const p of list(c.z).slice(0, LANDS.length)) { if (!p || !tower(p.t)) return null; z.push({ t: p.t, v: num(p.v), up: int(p.up, UP_MAX), p: num(p.p), b: num(p.b), at: Math.min(num(p.at, Infinity), Date.now()) }); } if (!z.length) return null; d.city = { z, paid: num(c.paid), built: !!c.built && z.length < LANDS.length }; }
  return fix(d);
}
export class Save {
  constructor(onRemote) { this.changed = onRemote; this.d = fresh(); this.ref = null; try { const s = JSON.parse(localStorage.getItem(KEY)); if (valid(s)) this.d = merge(s); } catch { /* sin almacenamiento */ } if (DEMO) { if (!this.d.city) this.d = demo(); return; } this.link(onRemote); }
  rank(d) { return d.earned + d.spent; }   // ambas solo crecen: gana la partida más avanzada
  async link(cb) {
    try {
      const [db, user] = await window.cuenta?.() || []; if (!db || !user) return;
      const id = await user.id(); if (!id) return; const ref = db.doc(`data/users/${id}/save`), snap = await ref.get(), r = snap.exists ? snap.data() : null;
      if (!snap.exists && snap.metadata?.fromCache) return;
      this.ref = ref; if (valid(r) && this.rank(r) > this.rank(this.d)) { this.d = merge(r); this.local(); cb?.(); } else if (this.rank(this.d) > 0 && (!r || this.rank(r) < this.rank(this.d))) this.push();
    } catch { /* sin copia remota: se sigue en local */ }
  }
  local() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch { /* sin almacenamiento */ } }
  async push() { if (!this.ref) return; if (this.busy) { this.again = true; return; } this.busy = true; try { await this.ref.set(JSON.parse(JSON.stringify(this.d))); } catch { /* se reintenta en el próximo guardado */ } this.busy = false; if (this.again) { this.again = false; this.push(); } }
  write() { this.local(); this.push(); }
  code() { const s = btoa(JSON.stringify(this.d)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return `TB1.${s}.${sum(s)}`; }
  // Partida que hay en un código, ya revisada, o null si está cortado, cambiado o no es nuestro. Los saltos de línea que meten los chats dan igual
  read(text) { try { const m = /TB1\.([\w-]+)\.([0-9a-z]{7})/.exec(text.replace(/\s+/g, '')); if (!m || sum(m[1]) !== m[2]) return null; const s = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))); return valid(s) ? clean(s) : null; } catch { return null; } }
  restore(d) { const { mute, quiet } = this.d; this.d = { ...d, mute, quiet }; this.write(); this.changed?.(); }   // la música y los sonidos se quedan como los tenga este móvil
}
