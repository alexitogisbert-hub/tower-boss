// Progreso permanente: localStorage siempre, y copia en la cuenta si la página define window.cuenta().
const KEY = 'imperio-a-cuestas-1';   // nombre antiguo del juego: se mantiene para no perder partidas guardadas
const fresh = () => ({ v: 1, capital: 0, earned: 0, spent: 0, lvl: {}, mast: {}, biz: [], carrier: 'bici', owned: ['bici'], zone: 0, sel: 0, best: {}, runs: 0, inf: 0, mute: false, quiet: false, whip: false });
// mute: sin sonidos · quiet: sin música. Antes un solo botón apagaba las dos cosas: quien lo tenía apagado sigue sin ninguna
const merge = s => ({ ...fresh(), quiet: !!s.mute, ...JSON.parse(JSON.stringify(s)) });
const valid = d => d && d.v === 1 && typeof d.capital === 'number';
export class Save {
  constructor(onRemote) { this.d = fresh(); this.ref = null; try { const s = JSON.parse(localStorage.getItem(KEY)); if (valid(s)) this.d = merge(s); } catch { /* sin almacenamiento */ } this.link(onRemote); }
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
}
