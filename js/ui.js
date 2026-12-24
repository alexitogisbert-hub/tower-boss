// Interfaz DOM: marcador, menú, mejoras y resultado.
import { FLOORS, UPGRADES, MASTER, CARRIERS, BOSS_AT, upCost, masterCost, news } from './config.js';
import { money } from './game.js';
import { audio } from './audio.js';

const $ = id => document.getElementById(id);
const again = (el, cls) => { el.className = cls || ''; void el.offsetWidth; el.classList.add('on'); };

// Móvil: el menú es una portada con panel desplegable. Ordenador: panel lateral siempre abierto.
const PHONE = matchMedia('(max-width: 899px), (max-height: 500px)');

export class UI {
  constructor(save) { this.save = save; this.tab = 'up'; this.open = false; this.last = {}; this.shownCash = 0; }
  bind(app) {
    this.app = app; const d = this.save.d;
    $('play').onclick = () => { audio.play('tap'); app.play(this.save.d.sel); };
    $('zPrev').onclick = () => this.pickZone(-1); $('zNext').onclick = () => this.pickZone(1);
    $('snd').onclick = () => { this.save.d.mute = !this.save.d.mute; audio.set(!this.save.d.mute); this.sound(); this.save.write(); };
    $('tabs').onclick = e => { const t = e.target.closest('button')?.dataset.t; if (t) { this.open = !(PHONE.matches && this.open && t === this.tab); this.tab = t; audio.play('tap'); this.menu(); } };
    $('shut').onclick = () => this.shut(); PHONE.addEventListener('change', () => this.menu());
    $('cards').onclick = e => { const b = e.target.closest('[data-buy]'); if (b) this.buy(b.dataset.buy, b.dataset.k); };
    $('again').onclick = () => { audio.play('tap'); this.skip(); app.play(this.nextZone); }; $('toMenu').onclick = () => { audio.play('tap'); this.skip(); this.tab = 'up'; app.menu(true); };
    this.sound(); audio.set(!d.mute);
  }
  sound() { $('snd').querySelector('use').setAttribute('href', this.save.d.mute ? '#i-off' : '#i-on'); $('snd').setAttribute('aria-label', this.save.d.mute ? 'Activar sonido' : 'Silenciar'); }
  screen(s) { clearTimeout(this.bt); if (s !== 'game') for (const i of ['banner', 'shout']) $(i).className = ''; $('vig').style.opacity = 0; this.vig = 0; $('menu').hidden = s !== 'menu'; $('hud').hidden = s !== 'game'; $('end').hidden = s !== 'end'; if (s !== 'game') { $('stick').hidden = true; $('hint').hidden = true; } }
  pickZone(k) { const d = this.save.d, z = d.sel + k; if (z < 0 || z > d.zone) return; d.sel = z; this.save.write(); audio.play('tap'); this.menu(); this.app.zone(z); }

  shut() { if (this.open && PHONE.matches) { this.open = false; audio.play('tap'); this.menu(); } }

  /* ---- Menú y mejoras ---- */
  ups() { const d = this.save.d; return Object.keys(UPGRADES).filter(k => (d.lvl[k] || 0) < UPGRADES[k].max).map(k => upCost(k, d.lvl[k] || 0)); }
  bizs() { const d = this.save.d; return Object.keys(FLOORS).filter(k => (d.mast[k] || 0) < MASTER.max).map(k => this.has(k) ? masterCost(k, d.mast[k] || 0) : FLOORS[k].unlock); }
  has(k) { return !FLOORS[k].unlock || this.save.d.biz.includes(k); }
  afford(t) { const d = this.save.d, cost = t === 'up' ? this.ups() : t === 'biz' ? this.bizs() : Object.keys(CARRIERS).filter(k => !d.owned.includes(k)).map(k => CARRIERS[k].cost); return cost.some(c => c <= d.capital); }
  menu() {
    const d = this.save.d, z = d.sel, open = this.open || !PHONE.matches; $('menu').classList.toggle('open', open); $('capital').textContent = money(d.capital); $('zName').textContent = 'Nivel ' + (z + 1); $('zBest').textContent = d.best[z] ? 'Récord ' + money(d.best[z]) : news(z); $('zPrev').disabled = z === 0; $('zNext').disabled = z >= d.zone;
    for (const b of $('tabs').children) { const on = open && b.dataset.t === this.tab; b.classList.toggle('on', on); b.setAttribute('aria-expanded', on); b.classList.toggle('dot', !on && this.afford(b.dataset.t)); }
    const btn = (type, k, cost, label = '') => `<button class="buy${cost > d.capital ? ' no' : ''}${label === 'Abrir' ? ' new' : ''}" data-buy="${type}" data-k="${k}">${label && `<small>${label}</small>`}${money(cost)}</button>`, tag = t => `<span class="buy eq">${t}</span>`;
    const row = (icon, name, lvl, text, action, cls = '') => `<div class="card ${cls}">${icon}<div><b>${name}${lvl ? ` <i>${lvl}</i>` : ''}</b><p>${text}</p></div>${action}</div>`; let h = '';
    if (this.tab === 'up') for (const k in UPGRADES) { const u = UPGRADES[k], l = d.lvl[k] || 0; h += row(`<svg class="ic"><use href="#u-${k}"/></svg>`, u.name, `${l}/${u.max}`, u.desc + (l && u.fmt ? `: <em>${u.fmt(l)}</em>` : ''), l >= u.max ? tag('Máximo') : btn('up', k, upCost(k, l))); }
    if (this.tab === 'biz') for (const k in FLOORS) { const f = FLOORS[k], l = d.mast[k] || 0, own = this.has(k); h += row(`<img class="ic" alt="" src="${this.thumbs?.[k] || ''}">`, f.name, own ? `${l}/${MASTER.max}` : '', own && l ? `${f.desc} <em>+${Math.round(l * MASTER.per * 100)} %</em>` : f.desc, !own ? btn('biz', k, f.unlock, 'Abrir') : l >= MASTER.max ? tag('Máximo') : btn('mast', k, masterCost(k, l), 'Subir'), own ? '' : 'lock'); }
    if (this.tab === 'car') for (const k in CARRIERS) { const c = CARRIERS[k]; h += row(`<img class="ic" alt="" src="${this.thumbs?.[k] || ''}">`, c.name, '', c.desc, d.carrier === k ? tag('En uso') : d.owned.includes(k) ? `<button class="buy" data-buy="use" data-k="${k}">Usar</button>` : btn('car', k, c.cost)); }
    const box = $('cards'), y = this.shownTab === this.tab ? box.scrollTop : 0; box.innerHTML = h; box.scrollTop = y; this.shownTab = this.tab;
  }
  buy(type, k) {
    const d = this.save.d, cost = { up: () => upCost(k, d.lvl[k] || 0), mast: () => masterCost(k, d.mast[k] || 0), biz: () => FLOORS[k].unlock, car: () => CARRIERS[k].cost, use: () => 0 }[type]();
    if (cost > d.capital) { audio.play('deny'); return; } d.capital -= cost; d.spent += cost;
    if (type === 'up') d.lvl[k] = (d.lvl[k] || 0) + 1; if (type === 'mast') d.mast[k] = (d.mast[k] || 0) + 1; if (type === 'biz') d.biz.push(k); if (type === 'car') { d.owned.push(k); d.carrier = k; } if (type === 'use') d.carrier = k;
    audio.play(type === 'use' ? 'tap' : 'up'); this.save.write(); this.menu(); this.app.refresh(type, k);
  }

  /* ---- Marcador ---- */
  set(id, v) { if (this.last[id] !== v) { this.last[id] = v; $(id).textContent = v; return true; } }
  width(id, v) { v = Math.round(v * 200) / 2; if (this.last[id] !== v) { this.last[id] = v; $(id).style.width = v + '%'; } }
  hud(g) {
    const c = Math.floor(g.cash); if (this.set('cash', money(c)) && c > this.shownCash) { const e = $('cash'); e.classList.add('up'); clearTimeout(this.ct); this.ct = setTimeout(() => e.classList.remove('up'), 90); } this.shownCash = c;
    this.set('val', money(g.value)); this.set('flo', `${g.n}/${g.cap}`); this.width('hpFill', g.hp / g.maxHp); this.width('trackFill', Math.min(1, g.t / BOSS_AT)); const low = g.hp < g.maxHp * 0.35; if (low !== this.low) { this.low = low; document.querySelector('.hp').classList.toggle('low', low); }
    const vig = Math.max(g.hurtF * 0.8, low && g.state === 'play' ? 0.35 + 0.2 * Math.sin(g.clock * 6) : 0); if (Math.abs(vig - (this.vig || 0)) > 0.02) { this.vig = vig; $('vig').style.opacity = vig.toFixed(2); }
    if (this.hintOn && (g.t > 9 || g.n > 0)) { this.hintOn = false; $('hint').hidden = true; } else if (this.hintOn && hypot(g) > 2 && !this.h2) { this.h2 = true; $('hintT').textContent = 'Golpea y pisa el círculo para construir'; $('hint').classList.add('top'); }
  }
  hint() { this.hintOn = true; this.h2 = false; $('hint').hidden = false; $('hintT').textContent = 'Arrastra el dedo para correr'; $('hint').classList.remove('top'); }
  // En el móvil avisos y gritos comparten la franja bajo el marcador: nunca tapan la torre ni se pisan
  banner(a, b, cls = '') { clearTimeout(this.bt); const w = PHONE.matches && cls !== 'win' ? (this.sh || 0) + 1250 - performance.now() : 0; if (w > 0) this.bt = setTimeout(() => this.put(a, b, cls), w); else this.put(a, b, cls); }
  put(a, b, cls) { const e = $('banner'); e.firstElementChild.textContent = a; e.lastElementChild.textContent = b || ''; e.lastElementChild.style.display = b ? '' : 'none'; again(e, cls); }
  hush() { clearTimeout(this.bt); $('banner').className = ''; }
  shout(t, cls) { if (PHONE.matches) $('banner').className = ''; this.sh = performance.now(); const e = $('shout'); e.textContent = t; again(e, cls); }
  boss(on, name) { $('bossBar').hidden = !on; $('track').hidden = on; if (on) { $('bossName').textContent = name; this.width('bossFill', 1); } }
  bossHp(v) { this.width('bossFill', Math.max(0, v)); }
  hurt() { /* el destello rojo lo lleva hud() */ }

  /* ---- Resultado ---- */
  results(r) {
    const d = this.save.d, gain = Math.round(r.value * r.keep), rec = r.win && gain > (d.best[r.zone] || 0);
    d.capital += gain; d.earned += gain; d.runs++; if (rec) d.best[r.zone] = gain; if (r.win && r.zone === d.zone) d.zone++; this.nextZone = r.win ? r.zone + 1 : r.zone; if (r.win) d.sel = Math.min(d.zone, r.zone + 1); this.save.write();
    $('eTitle').textContent = r.win ? `¡Nivel ${r.zone + 1} superado!` : 'En bancarrota'; $('eValT').textContent = r.win ? 'Valor de tu torre' : 'Valor al caer'; $('eNext').hidden = !r.win; $('eNext').textContent = `Nivel ${r.zone + 2}: ${news(r.zone + 1).toLowerCase()}`; $('eKeepRow').hidden = r.win; $('eRec').hidden = true; $('again').textContent = r.win ? 'Siguiente nivel' : 'Otra más';
    $('eStats').innerHTML = [['Pisos máx.', r.stats.max], ['Perdidos', r.stats.lost], ['Salvados', r.stats.saved], ['Derribados', r.stats.kills]].map(([a, b]) => `<li><b>${b}</b>${a}</li>`).join('');
    const st = $('eStack'); st.className = r.floors.length > 12 ? 'many' : ''; st.innerHTML = r.floors.length ? '' : `<p>${r.win ? 'Acabaste sin torre: solo cuenta el efectivo.' : 'Tu torre se vino abajo.'}</p>`; $('eGain').textContent = '+$0'; $('eVal').textContent = '$0'; this.screen('end');
    clearInterval(this.iv); const t0 = performance.now(); let shown = 0; this.fin = () => { clearInterval(this.iv); $('eVal').textContent = money(r.value); $('eGain').textContent = '+' + money(gain); $('eRec').hidden = !rec; this.fin = null; };
    this.iv = setInterval(() => { const t = (performance.now() - t0) / 1000, T = 1.5, q = Math.min(1, t / T), k = 1 - (1 - q) ** 3; while (shown < r.floors.length && shown < q * r.floors.length) { const f = r.floors[shown++], s = document.createElement('span'); s.style.background = f.k === 'gym' ? '#c79300' : FLOORS[f.k].color; s.textContent = money(f.value); st.append(s); audio.play('cash'); } $('eVal').textContent = money(r.value * k); $('eGain').textContent = '+' + money(gain * k); if (q >= 1) this.fin?.(); }, 40);
  }
  skip() { this.fin?.(); clearInterval(this.iv); }
}
const hypot = g => Math.hypot(g.vx, g.vz);
