// Interfaz DOM: marcador, menú, mejoras y resultado.
import { FLOORS, EVENTS, UPGRADES, MASTER, CARRIERS, DRIFT, BOSS_AT, DEATH_KEEP, INF, upCost, masterCost, news } from './config.js';
import { BOSSES, placeName, placeLight } from './places.js';
import { money } from './game.js';
import { audio } from './audio.js';
import { t, num } from './text.js';
import { count } from './count.js';
import { Sharer } from './share.js';
import { DEALS, ROUNDS } from './deals.js';
import { CITY, LANDS, newCity, planted, replant, bank } from './lands.js';

const $ = id => document.getElementById(id);
const again = (el, cls) => { el.className = cls || ''; void el.offsetWidth; el.classList.add('on'); };

// Móvil: el menú es una portada con panel desplegable. Ordenador: panel lateral siempre abierto.
const PHONE = matchMedia('(max-width: 899px), (max-height: 500px)'), MOUSE = matchMedia('(hover: hover) and (pointer: fine)');

// Animaciones de la interfaz: cortas, de una sola vez y apagadas si el sistema pide menos movimiento.
const CALM = matchMedia('(prefers-reduced-motion: reduce)'), SPRING = 'cubic-bezier(.2,1.35,.4,1)', PAPER = ['#ff3b30', '#ffcf1f', '#27cbb8', '#ffffff'];
export const anim = (el, frames, o = 260) => el && !CALM.matches ? el.animate(frames, typeof o === 'number' ? { duration: o, easing: 'ease-out' } : o) : null;
const boing = el => anim(el, [{ transform: 'scale(.9)' }, { transform: 'scale(1.06)', offset: 0.45 }, { transform: 'scale(.98)', offset: 0.72 }, { transform: 'none' }], 300);
export const pop = (el, k = 1.4, turn = 0) => anim(el, [{ transform: 'none' }, { transform: `scale(${k}) rotate(${turn}deg)`, offset: 0.35 }, { transform: `scale(.92) rotate(${-turn / 3}deg)`, offset: 0.7 }, { transform: 'none' }], 420);
export const shake = el => anim(el, [0, -7, 6, -5, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), 280);
const fly = (cls, r, text = '') => { const s = document.createElement('i'); s.className = cls; s.textContent = text; s.style.left = r.left + r.width / 2 + 'px'; s.style.top = r.top + r.height / 2 + 'px'; document.body.append(s); return s; };
export function sparks(el, n = 12, far = 1) {
  if (CALM.matches || !el) return; const r = el.getBoundingClientRect();
  for (let i = 0; i < n; i++) { const s = fly('spark', r), a = (i + Math.random() * 0.7) / n * 6.28, d = (42 + Math.random() * 38) * far, x = Math.cos(a) * d, y = Math.sin(a) * d, t = Math.random() * 500 - 250; s.style.background = PAPER[i % 4]; anim(s, [{ transform: 'none' }, { transform: `translate(${x}px,${y - 16}px) rotate(${t}deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(${x * 1.15}px,${y + 44}px) rotate(${t * 1.7}deg) scale(.3)`, opacity: 0 }], { duration: 560 + Math.random() * 220, easing: 'cubic-bezier(.15,.7,.45,1)' }).onfinish = () => s.remove(); }
}
// Billetes que vuelan de un sitio a otro de la pantalla
export function bills(from, to, n = 8) {
  if (CALM.matches || !from || !to) return; const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), X = b.left + Math.min(60, b.width / 2) - a.left - a.width / 2, Y = b.top + b.height / 2 - a.top - a.height / 2;
  for (let i = 0; i < n; i++) { const s = fly('bill', a), x = Math.random() * 90 - 45, y = -Math.random() * 60, r = Math.random() * 400 - 200; anim(s, [{ transform: 'scale(.3)' }, { transform: `translate(${x}px,${y}px) rotate(${r * 0.4}deg)`, offset: 0.35, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: `translate(${X}px,${Y}px) rotate(${r}deg) scale(.6)` }], { duration: 480 + Math.random() * 240, delay: i * 26, easing: 'cubic-bezier(.1,.7,.4,1)', fill: 'backwards' }).onfinish = () => s.remove(); }
}
function rise(el, text, dy = -34, side = 0) { if (CALM.matches || !el) return; const s = fly('rise', el.getBoundingClientRect(), text); if (side) s.style.left = el.getBoundingClientRect().left + side + 'px'; anim(s, [{ transform: 'translate(-50%,-50%) scale(.5)', opacity: 0 }, { transform: `translate(-50%,calc(-50% + ${dy * 0.5}px)) scale(1.12)`, opacity: 1, offset: 0.25 }, { transform: `translate(-50%,calc(-50% + ${dy * 0.8}px))`, opacity: 1, offset: 0.7 }, { transform: `translate(-50%,calc(-50% + ${dy}px))`, opacity: 0 }], 850).onfinish = () => s.remove(); }

// La frase de la derrota cuenta lo que ha pasado de verdad
const epitaph = r => { const s = r.stats; return s.how === 'piedra' ? t('Por una piedra. Una piedra así de pequeña.') : s.how === 'jefe' ? (r.who?.length > 1 ? t('Entre los dos se han quedado con el solar.') : t('{} se queda con el solar.', t(BOSSES[r.who?.[0] ?? 0]))) : s.max < 3 ? t('No dio tiempo ni a colgar el cartel.') : s.lost > 3 ? t('Se te cayeron {} pisos por el camino.', s.lost) : s.max > 9 ? t('{} pisos llegaste a llevar. Qué lástima.', s.max) : t('La torre, al suelo. Mañana se abre otra vez.'); };

export class UI {
  constructor(save) { this.save = save; this.tab = 'up'; this.open = false; this.last = {}; this.shownCash = 0; this.sharer = new Sharer(); }
  bind(app) {
    this.app = app; const d = this.save.d;
    $('play').onclick = () => { audio.play('tap'); this.wipe(() => app.play(this.save.d.sel)); };
    $('inf').onclick = () => { audio.play('tap'); this.wipe(() => app.inf()); }; $('toInf').onclick = () => { audio.play('tap'); this.skip(); if (this.refight) count('repite'); this.wipe(() => this.refight ? app.fight(this.refight) : app.inf()); };   // tras perder un asalto, este botón lo repite
    $('dCards').onclick = e => { const b = e.target.closest('[data-k]'); if (b) this.signed(b); };
    $('share').onclick = async () => { audio.play('tap'); count('comparte'); const how = await this.sharer.send(); if (how === 'copied') { $('shareT').textContent = t('Enlace copiado'); clearTimeout(this.ctS); this.ctS = setTimeout(() => $('shareT').textContent = this.shareL, 2200); } };
    $('zPrev').onclick = () => this.pickZone(-1); $('zNext').onclick = () => this.pickZone(1);
    const box = $('opts'), flip = k => { this.save.d[k] = !this.save.d[k]; this.sound(); this.save.write(); audio.play('tap'); }; $('swMus').onclick = () => flip('quiet'); $('swSfx').onclick = () => flip('mute');
    $('set').onclick = () => { audio.play('tap'); this.pane(); box.showModal(); }; $('optX').onclick = () => { audio.play('tap'); box.close(); }; box.onclick = e => { if (e.target === box) box.close(); };   // tocar fuera también cierra
    $('tabs').onclick = e => { const k = e.target.closest('button')?.dataset.t; if (k) { this.open = !(PHONE.matches && this.open && k === this.tab); this.tab = k; audio.play('tap'); this.menu(); } };
    $('shut').onclick = () => this.shut(); PHONE.addEventListener('change', () => this.menu());
    $('cards').onclick = e => { const b = e.target.closest('[data-buy]'), a = e.target.closest('.aim'); if (b) this.buy(b.dataset.buy, b.dataset.k, b); if (a) { audio.play('tap'); this.goto(a.dataset.tab, a.dataset.go); } };
    $('eAim').onclick = e => { const a = e.target.closest('.aim'); if (!a) return; const { tab, go: k } = a.dataset; audio.play('tap'); this.skip(); this.wipe(() => { this.tab = tab; app.menu(true); this.goto(tab, k); }); };
    this.transfer();
    document.addEventListener('click', e => { const b = e.target.closest?.('button'); if (b?.isConnected && !b.dataset.buy) boing(b); }); document.addEventListener('touchstart', () => {}, { passive: true });
    $('again').onclick = () => { audio.play('tap'); this.skip(); count('repite'); this.wipe(() => this.wasInf ? app.inf() : this.nextZone === CITY ? app.city(this.nextAt) : app.play(this.nextZone)); }; $('toMenu').onclick = () => { audio.play('tap'); this.skip(); this.wipe(() => { this.tab = 'up'; app.menu(!this.wasInf); }); };
    $('home').onclick = () => { audio.play('tap'); if (this.at === 'city') return app.city(app.here()); this.wipe(() => { app.menu(); }); };   // paseando, vuelve al mapa; desde el mapa, al menú
    $('halt').onclick = () => { audio.play('tap'); app.pause(true); }; $('pause').onclick = e => { const b = e.target.closest('button')?.id; if (b === 'leave') { audio.init(); this.wipe(() => { const at = this.quit(this.game); app.pause(false); if (at) app.city(at); else app.menu(); }); } else if (b || e.target === $('pause')) app.pause(false); };   // tocar fuera también sigue
    this.sound();
  }
  // Pausa. Solo se puede salir con la partida viva: ganando ya has ganado, y paseando por la ciudad hay otro botón
  pause(on, g) { this.game = g; $('pause').hidden = !on; if (!on) return; $('leave').hidden = g.state !== 'play'; $('pTake').textContent = t('Te llevas {}', money(this.take(g))); $('resume').focus({ preventScroll: true }); }
  // Salir a medias paga como caer en ese momento, pero sin contar el dinero con que se empieza: si no, entrar y salir daría dinero gratis
  take(g) { return g.inf ? g.metres * INF.pay : Math.round(Math.max(0, g.value - g.stake) * DEATH_KEEP); }
  quit(g) { const d = this.save.d, v = this.take(g); d.capital += v; d.earned += v; d.runs++; if (g.inf && g.metres > (d.inf || 0)) d.inf = g.metres; this.save.write(); return g.land; }
  sound() { const d = this.save.d; audio.set(!d.mute, !d.quiet); $('swMus').setAttribute('aria-checked', !d.quiet); $('swSfx').setAttribute('aria-checked', !d.mute); }
  // menu · game · end · map: tu ciudad desde arriba · city: paseando por ella
  screen(s) { this.at = s; $('deal').hidden = true; const calm = s === 'city' || s === 'map'; clearTimeout(this.bt); if (s !== 'game' && !calm) for (const i of ['banner', 'shout']) $(i).className = ''; this.unluck(); if (this.luckK) { this.luckK = null; $('luckBar').hidden = true; $('track').hidden = false; } $('vig').style.opacity = 0; this.vig = 0; $('menu').hidden = s !== 'menu'; $('hud').hidden = s !== 'game' && !calm; $('hud').classList.toggle('calm', calm); $('home').hidden = !calm; $('home').firstElementChild.firstElementChild.setAttribute('href', s === 'city' ? '#i-map' : '#i-home'); $('city').hidden = s !== 'map'; $('end').hidden = s !== 'end'; if (s !== 'game') { $('stick').hidden = true; $('hint').hidden = true; } }
  pickZone(k) { const d = this.save.d, z = d.sel + k; if (z < 0 || z > d.zone) return; d.sel = z; this.save.write(); audio.play('tap'); this.menu(); this.app.zone(z); anim($('zName').parentNode, [{ transform: `translateX(${k * 34}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: SPRING }); }

  // Persiana de la tienda: baja, cambia la escena por detrás y vuelve a subir
  wipe(go) {
    if (this.wiping) return; if (CALM.matches) return go(); this.wiping = true; const w = $('wipe'), UP = { transform: 'translateY(-101%)' }, DOWN = { transform: 'none' }; w.hidden = false; w.style.pointerEvents = 'auto';
    w.animate([UP, DOWN], { duration: 210, easing: 'cubic-bezier(.3,0,.5,1)', fill: 'forwards' }).onfinish = () => { try { go(); } finally { w.style.pointerEvents = 'none'; requestAnimationFrame(() => requestAnimationFrame(() => { this.wiping = false; w.animate([DOWN, UP], { duration: 340, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' }).onfinish = () => { if (!this.wiping) w.hidden = true; }; })); } };
  }
  shut() { if (this.open && PHONE.matches) { this.open = false; audio.play('tap'); this.menu(); } }

  /* ---- Llevarse la partida: un código para copiar aquí y pegar en otro móvil ---- */
  // mode: '' los ajustes de siempre · 'in' pegar un código · 'out' copiarlo a mano, si el navegador no deja hacerlo solo
  pane(mode = '', text = '') { const c = $('code'); $('opts').dataset.pane = mode; $('optT').textContent = t(mode === 'in' ? 'Importar' : mode === 'out' ? 'Exportar' : 'Ajustes'); c.value = text; c.readOnly = mode === 'out'; this.got = null; $('restore').disabled = true; $('codeT').className = ''; $('codeT').textContent = mode === 'in' ? t('Pega aquí el código que copiaste en el otro móvil') : mode === 'out' ? t('Copia este código y guárdalo') : ''; if (mode === 'out') c.select(); else if (mode && MOUSE.matches) c.focus(); }   // en el móvil el teclado no salta solo: taparía los botones
  transfer() {
    $('expo').onclick = async () => { audio.play('tap'); const code = this.save.code(), l = $('expo').lastElementChild; try { await navigator.clipboard.writeText(code); } catch { return this.pane('out', code); } l.textContent = t('¡Copiado!'); clearTimeout(this.ctE); this.ctE = setTimeout(() => { l.textContent = t('Exportar progreso'); }, 2200); };
    $('impo').onclick = () => { audio.play('tap'); this.pane('in'); }; $('back').onclick = () => { audio.play('tap'); this.pane(); };
    $('code').oninput = () => { if ($('opts').dataset.pane !== 'in') return; const v = $('code').value.trim(), g = this.got = v ? this.save.read(v) : null, m = $('codeT'); $('restore').disabled = !g; m.className = g ? 'ok' : v ? 'bad' : ''; m.textContent = g ? t('Partida con {} y nivel {}. Sustituye a la que tienes aquí, con {}', money(g.capital), Math.min(g.zone + 1, CITY), money(this.save.d.capital)) : v ? t('Este código no vale: está cortado o no es de Tower Boss') : t('Pega aquí el código que copiaste en el otro móvil'); };
    $('restore').onclick = () => { if (!this.got) return; const g = this.got; this.got = null; $('opts').close(); this.wipe(() => { this.save.restore(g); audio.play('buy', 2); boing($('capital')); sparks($('capital'), 18, 1.4); }); };
  }

  /* ---- Menú y mejoras ---- */
  // Las mejoras salen poco a poco: tres al empezar y el resto al superar niveles. Lo ya comprado se ve siempre
  shown(k) { const d = this.save.d; return (UPGRADES[k].from || 0) <= d.zone || d.lvl[k] > 0; }
  ups() { const d = this.save.d; return Object.keys(UPGRADES).filter(k => this.shown(k) && (d.lvl[k] || 0) < UPGRADES[k].max).map(k => upCost(k, d.lvl[k] || 0)); }
  bizs() { const d = this.save.d; return Object.keys(FLOORS).filter(k => (d.mast[k] || 0) < MASTER.max).map(k => this.has(k) ? masterCost(k, d.mast[k] || 0) : FLOORS[k].unlock); }
  has(k) { return !FLOORS[k].unlock || this.save.d.biz.includes(k); }
  afford(tab) { const d = this.save.d, cost = tab === 'up' ? this.ups() : tab === 'biz' ? this.bizs() : Object.keys(CARRIERS).filter(k => !d.owned.includes(k)).map(k => CARRIERS[k].cost); return cost.some(c => c <= d.capital); }
  // Lo próximo que merece la pena: el negocio o portador que toca, en cuanto queda a tiro; mientras tanto, la mejora básica más barata
  next() {
    const d = this.save.d, by = (a, b) => a.cost - b.cost, lvl = o => d.lvl[o] || 0, big = [...Object.keys(FLOORS).filter(k => !this.has(k)).map(k => ({ tab: 'biz', k, cost: FLOORS[k].unlock, name: FLOORS[k].name })), ...Object.keys(CARRIERS).filter(k => !d.owned.includes(k)).map(k => ({ tab: 'car', k, cost: CARRIERS[k].cost, name: CARRIERS[k].name }))].sort(by)[0];
    const small = ['steel', 'power', 'health', 'income'].filter(k => this.shown(k) && lvl(k) < UPGRADES[k].max).map(k => ({ tab: 'up', k, cost: upCost(k, lvl(k)), name: `${UPGRADES[k].name} ${lvl(k) + 1}` })).sort(by)[0], mast = Object.keys(FLOORS).filter(k => this.has(k) && (d.mast[k] || 0) < MASTER.max).map(k => ({ tab: 'biz', k, cost: masterCost(k, d.mast[k] || 0), name: `${FLOORS[k].name} ${(d.mast[k] || 0) + 1}` })).sort(by)[0];
    return big && (d.capital >= big.cost * 0.35 || !small) ? big : small || mast || null;
  }
  // Tira con ese objetivo y lo que falta. Al tocarla te lleva a él; comprar se compra siempre en su botón
  aimRow() {
    const g = this.next(); if (!g) return ''; const c = this.save.d.capital, ok = c >= g.cost; if (g.tab !== 'up') this.thumbs ||= this.app.thumbs(); const ic = g.tab === 'up' ? `<svg class="ic" aria-hidden="true"><use href="#u-${g.k}"/></svg>` : `<img class="ic" alt="" src="${this.thumbs?.[g.k] || ''}">`;
    return `<button class="aim${ok ? ' ok' : ''}" data-tab="${g.tab}" data-go="${g.k}">${ic}<span><b>${t('Siguiente: {}', g.name)}</b><i><i style="width:${Math.round(Math.min(1, c / g.cost) * 100)}%"></i></i></span><em>${ok ? t('¡Ya te llega!') : t('Te faltan {}', money(g.cost - c))}</em></button>`;
  }
  goto(tab, k) { this.open = true; this.tab = tab; this.menu(); const c = $('cards').querySelector(`[data-card="${k}"]`); if (!c) return; c.scrollIntoView({ block: 'center' }); anim(c, [{ backgroundColor: '#ffcf1f' }, { backgroundColor: 'rgba(255,207,31,0)' }], 1100); pop(c.querySelector('.ic'), 1.35, -10); }
  menu() {
    const d = this.save.d, z = d.sel, open = this.open || !PHONE.matches, seen = !$('menu').hidden, panel = $('menu').querySelector('.panel'), y0 = panel.getBoundingClientRect().top, was = $('menu').classList.contains('open'), fresh = seen && open && (!was || this.shownTab !== this.tab); cancelAnimationFrame(this.rolling); $('menu').classList.toggle('open', open); $('capital').textContent = money(d.capital); $('zName').textContent = z === CITY ? t('Tu ciudad') : placeName(z); $('play').textContent = t(z === CITY ? 'Entrar' : 'Jugar'); $('zBest').textContent = z === CITY ? this.cityLine() : `${t('Nivel {}', z + 1)} · ${d.best[z] ? t('Récord {}', money(d.best[z])) : placeLight(z) || t(news(z))}`; $('infBest').textContent = d.inf ? t('Récord {} m', d.inf) : t('Sin tope de pisos'); $('zPrev').disabled = z === 0; $('zNext').disabled = z >= d.zone;
    for (const b of $('tabs').children) { const on = open && b.dataset.t === this.tab; b.classList.toggle('on', on); b.setAttribute('aria-expanded', on); b.classList.toggle('dot', !on && this.afford(b.dataset.t)); }
    const btn = (type, k, cost, label = '') => `<button class="buy${cost > d.capital ? ' no' : ''}${label === 'Abrir' ? ' new' : ''}" data-buy="${type}" data-k="${k}">${label && `<small>${t(label)}</small>`}${money(cost)}</button>`, tag = s => `<span class="buy eq">${t(s)}</span>`;
    const row = (k, icon, name, lvl, text, action, cls = '') => `<div class="card ${cls}" data-card="${k}">${icon}<div><b>${name}${lvl ? ` <i>${lvl}</i>` : ''}</b><p>${text}</p></div>${action}</div>`; let h = '';
    if (this.tab === 'up') for (const k in UPGRADES) { if (!this.shown(k)) continue; const u = UPGRADES[k], l = d.lvl[k] || 0; h += row(k, `<svg class="ic"><use href="#u-${k}"/></svg>`, u.name, `${l}/${u.max}`, u.desc + (l && u.fmt ? `: <em>${num(u.fmt(l))}</em>` : ''), l >= u.max ? tag('Máximo') : btn('up', k, upCost(k, l))); }
    if (this.tab === 'up' && Object.keys(UPGRADES).some(k => !this.shown(k))) h += `<p class="more"><svg><use href="#i-lock"/></svg>${t('Supera el nivel {} y salen más mejoras', d.zone + 1)}</p>`;
    if (this.tab !== 'up') this.thumbs ||= this.app.thumbs(); if (open && this.tab !== 'car') h = this.aimRow() + h;
    if (this.tab === 'biz') for (const k in FLOORS) { const f = FLOORS[k], l = d.mast[k] || 0, own = this.has(k); h += row(k, `<img class="ic" alt="" src="${this.thumbs?.[k] || ''}">`, f.name, own ? `${l}/${MASTER.max}` : '', own && l ? `${f.desc} <em>${num(`+${Math.round(l * MASTER.per * 100)} %`)}</em>` : f.desc, !own ? btn('biz', k, f.unlock, 'Abrir') : l >= MASTER.max ? tag('Máximo') : btn('mast', k, masterCost(k, l), 'Subir'), own ? '' : 'lock'); }
    if (this.tab === 'car') for (const k in CARRIERS) { const c = CARRIERS[k]; h += row(k, `<img class="ic" alt="" src="${this.thumbs?.[k] || ''}">`, c.name, t('Hasta {} pisos', c.cap), `<em>${c.perk.replace(' %', '\u00a0%')}</em> <span>${c.desc}</span>`, d.carrier === k ? tag('En uso') : d.owned.includes(k) ? `<button class="buy" data-buy="use" data-k="${k}">${t('Usar')}</button>` : btn('car', k, c.cost)); }
    const box = $('cards'); box.className = this.tab; const y = this.shownTab === this.tab ? box.scrollTop : 0; box.innerHTML = h; box.scrollTop = y; this.shownTab = this.tab;
    if (seen && was !== open) { const dy = y0 - panel.getBoundingClientRect().top; if (dy) anim(panel, [{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,1.15,.35,1)' }); }
    if (fresh) { [...box.children].slice(0, 9).forEach((c, i) => anim(c, [{ transform: 'translateY(22px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: 40 + i * 32, easing: SPRING, fill: 'backwards' })); pop($('tabs').querySelector('.on svg'), 1.45, -14); }
  }
  cityLine() { const c = this.save.d.city, m = c.z.reduce((a, z) => a + Math.floor(bank(z)), 0); return m > 99 ? t('{} sin recoger', money(m)) : c.z.length < 2 ? t('Hay sitios en venta') : t('{} de {} zonas', c.z.length, LANDS.length); }
  buy(type, k, btn) {
    const d = this.save.d, cost = { up: () => upCost(k, d.lvl[k] || 0), mast: () => masterCost(k, d.mast[k] || 0), biz: () => FLOORS[k].unlock, car: () => CARRIERS[k].cost, use: () => 0 }[type]();
    if (cost > d.capital) { audio.play('deny'); shake(btn); shake($('capital')); anim($('capital'), [{ color: '#c4160d' }, { color: '#c4160d', offset: 0.6 }, {}], 600); return; } d.capital -= cost; d.spent += cost;
    if (type === 'up') d.lvl[k] = (d.lvl[k] || 0) + 1; if (type === 'mast') d.mast[k] = (d.mast[k] || 0) + 1; if (type === 'biz') d.biz.push(k); if (type === 'car') { d.owned.push(k); d.carrier = k; } if (type === 'use') d.carrier = k;
    if (type === 'use') audio.play('tap'); else audio.play('buy', type === 'biz' || type === 'car' ? 2 : 1); this.save.write(); this.menu(); this.app.refresh(type, k); this.cheer(type, k, cost);
  }
  // Lo comprado salta, suelta papelitos y el capital baja contando
  cheer(type, k, cost) {
    const c = $('cards').querySelector(`[data-card="${k}"]`), ic = c?.querySelector('.ic'), open = type === 'biz' || type === 'car', now = this.save.d.capital; if (!c) return;
    anim(c, [{ backgroundColor: '#ffcf1f' }, { backgroundColor: 'rgba(255,207,31,0)' }], 620); pop(ic, open ? 1.75 : 1.45, open ? 22 : -14); boing(c.querySelector('.buy')); pop(c.querySelector('b i'), 1.7); pop(c.querySelector('em'), 1.25); if (type === 'use') return;
    sparks(ic, open ? 22 : 12, open ? 1.45 : 1); if (open) rise(c, t(type === 'biz' ? '¡Abierto!' : '¡Tuyo!'), -40); else rise(ic, '+1', -44); const cr = document.createRange(); cr.selectNodeContents($('capital')); rise($('capital'), '-' + money(cost), 16, cr.getBoundingClientRect().width + 52); boing($('capital'));
    if (CALM.matches) return; const t0 = performance.now(), roll = now2 => { const q = Math.min(1, Math.max(0, now2 - t0) / 420); $('capital').textContent = money(now + cost * (1 - q) ** 3); if (q < 1) this.rolling = requestAnimationFrame(roll); }; cancelAnimationFrame(this.rolling); roll(t0);
  }

  /* ---- Marcador ---- */
  set(id, v) { if (this.last[id] !== v) { this.last[id] = v; $(id).textContent = v; return true; } }
  width(id, v) { v = Math.round(v * 200) / 2; if (this.last[id] !== v) { this.last[id] = v; $(id).style.width = v + '%'; } }
  hud(g) {
    const live = g.state === 'play'; if (live !== this.live) { this.live = live; $('halt').hidden = !live; }
    const c = Math.floor(g.cash); if (this.set('cash', money(c)) && c > this.shownCash) { const e = $('cash'); e.classList.add('up'); clearTimeout(this.ct); this.ct = setTimeout(() => e.classList.remove('up'), 90); } this.shownCash = c;
    this.set('val', g.inf ? (g.state === 'dead' ? g.metres : g.n * INF.floor) + ' m' : money(g.value)); if (g.inf) { this.width('goalFill', Math.min(1, g.n * INF.floor / g.goal.at)); this.set('goalT', t(g.goal.kind === 'reto' ? 'Reto: {} m' : g.goal.kind === 'best' ? 'Récord: {} m' : 'Siguiente: {} m', g.goal.at)); }
    const hot = g.hot > 0; if (hot !== this.hotOn) { this.hotOn = hot; $('x2').hidden = !hot; if (hot) pop($('x2'), 1.5, -8); } if (hot) this.width('x2Fill', g.hot / DRIFT.last);
    this.pacts(g); if (!!g.raid !== this.raidOn) { this.raidOn = !!g.raid; $('track').classList.toggle('raid', this.raidOn); }
    if (this.set('flo', g.inf ? g.n : `${g.n}/${g.cap}`)) { if (g.n > (this.shownN || 0)) pop($('flo').parentNode, 1.28); this.shownN = g.n; } this.width('hpFill', g.hp / g.maxHp); this.width('trackFill', Math.min(1, g.t / BOSS_AT)); const low = g.hp < g.maxHp * 0.35; if (low !== this.low) { this.low = low; document.querySelector('.hp').classList.toggle('low', low); }
    const vig = Math.max(g.hurtF * 0.8, low && g.state === 'play' ? 0.35 + 0.2 * Math.sin(g.clock * 6) : 0); if (Math.abs(vig - (this.vig || 0)) > 0.02) { this.vig = vig; $('vig').style.opacity = vig.toFixed(2); }
    if (this.hintOn && (g.t > 9 || g.n > 0)) { this.hintOn = false; $('hint').hidden = true; } else if (this.hintOn && hypot(g) > 2 && !this.h2) { this.h2 = true; $('hintT').textContent = t('Golpea y pisa el círculo para construir'); $('hint').classList.add('top'); }
    if (!g.inf) this.luck(g.extra); this.guide(g);
  }
  // En la ciudad solo se ve tu capital, que sube y baja a la vista
  cityHud(g) { const d = this.save.d; const c = d.capital; this.cityC = this.cityC === undefined || Math.abs(c - this.cityC) < 2 ? c : this.cityC + (c - this.cityC) * 0.22; const v = Math.round(this.cityC); if (this.set('cash', money(v)) && v > this.shownCash) { const e = $('cash'); e.classList.add('up'); clearTimeout(this.ct); this.ct = setTimeout(() => e.classList.remove('up'), 90); } this.shownCash = v; }
  // Aviso del latigazo: sale siempre que llevas más de media vuelta seguida (0,6; un cambio de sentido no llega). Hasta que das el primero, además, 14 s al tener dos pisos. El aro se llena con la carga.
  // El del derrape, igual: sale cuando la torre ya lleva un rato torcida (las chispas de los pies), dice cómo seguir y, al lograrlo, qué se gana
  guide(g) {
    const d = this.save.d; if (g.stats.whips && !d.whip) { d.whip = true; this.save.write(); }
    const live = g.state === 'play', can = live && g.n > 1 && !g.k.noWhip, teach = can && !d.whip && !g.boss; if (teach) this.latAt ||= g.t; const ch = can ? g.chargeK || 0 : 0; this.spinOn = ch > (this.spinOn ? 0.12 : 0.6);
    // correr en círculo también tuerce la torre: si se está cargando el latigazo, manda el latigazo. Y si hay un cartel en la franja, el derrape espera
    const free = live && performance.now() - this.bn > 2000;
    const k = can && g.charged ? g.input.k ? 3 : 2 : this.spinOn ? 1 : free && g.hot > DRIFT.last - 2 ? 5 : free && g.n > 2 && !g.sim.whip && (this.latK === 4 ? g.drift > 0.05 || g.clock - this.drAt < 0.9 : g.drift > 0.3 && g.sim.tension > DRIFT.at && Math.abs(g.spin) < 1.2) ? 4 : teach && g.t - this.latAt < 14 ? 1 : 0;
    if (k !== this.latK) { this.latK = k; this.drAt = g.clock; const c = $('lat').classList, go = k > 1 && k !== 4; $('lat').hidden = !k; c.toggle('ya', go); c.toggle('dr', k > 3); if (k) { $('latB').textContent = t(go ? '¡Ahora!' : k > 3 ? 'Derrape' : 'Latigazo'); $('latT').textContent = t(['', 'Corre en círculo sin parar', 'Suelta el dedo', 'Suelta las teclas', 'Aguanta la torre torcida', 'Los billetes valen el doble'][k]); } if (go) pop($('lat').firstElementChild, 1.4); }
    if (k) $('latR').style.strokeDashoffset = 100 - Math.round((k === 5 ? 1 : k === 4 ? g.drift : ch) * 100);
  }
  hint() { this.hintOn = true; this.h2 = false; $('hint').hidden = false; $('hintT').textContent = t(MOUSE.matches ? 'Muévete con las flechas o arrastrando el ratón' : 'Arrastra el dedo para correr'); $('hint').classList.remove('top'); }
  // En el móvil avisos y gritos comparten la franja bajo el marcador: nunca tapan la torre ni se pisan
  banner(a, b, cls = '') { clearTimeout(this.bt); const w = PHONE.matches && cls !== 'win' ? (this.sh || 0) + 1250 - performance.now() : 0; if (w > 0) this.bt = setTimeout(() => this.put(a, b, cls), w); else this.put(a, b, cls); }
  // Aviso corto en esa misma franja. Si está ocupada no insiste: devuelve false y ya saldrá la próxima vez
  tip(a, b) { const t = performance.now(); if (t - this.sh < 1250 || t - this.bn < 1700) return false; this.put(a, b, 'tip'); return true; }
  put(a, b, cls) { this.bn = performance.now(); const e = $('banner'); e.firstElementChild.textContent = a; e.lastElementChild.textContent = b || ''; e.lastElementChild.style.display = b ? '' : 'none'; again(e, cls); }
  hush() { clearTimeout(this.bt); $('banner').className = ''; }
  /* ---- Sorpresas ---- */
  // Ruleta: L son los tres nombres que se ven, de arriba abajo. stop: ya se ha parado en el de en medio
  reel(L, stop) {
    const e = $('luck'), p = e.children[1]; if (!e.classList.contains('gira')) { clearTimeout(this.lt); this.hush(); e.hidden = false; e.className = 'gira'; $('halo').className = 'gira'; } e.classList.toggle('para', !!stop); this.bn = performance.now();
    L.forEach((k, i) => { const b = p.children[i]; b.textContent = t(EVENTS[k].name); b.className = EVENTS[k].luck || ''; anim(b, [{ transform: 'translateY(-40px)' }, { transform: 'none' }], 90); });
  }
  // Ha tocado: el nombre cae en enorme y la pantalla se enciende de su color
  hit(k) { const e = $('luck'), v = EVENTS[k], c = v.luck || ''; clearTimeout(this.lt); this.hush(); this.bn = performance.now(); e.children[1].children[1].textContent = t(v.name); e.children[1].children[1].className = c; e.children[2].textContent = t(v.sub); e.hidden = false; again(e, 'cae ' + c); this.lt = setTimeout(() => { e.hidden = true; }, 2100); }
  unluck() { clearTimeout(this.lt); $('luck').hidden = true; $('luck').className = $('halo').className = ''; }
  // Mientras dura: cerco de color y, en el sitio de la barra del jefe, su nombre y lo que le queda
  luck(x) {
    const k = x.now, v = EVENTS[k]; if (k !== this.luckK) { this.luckK = k; $('luckBar').hidden = !k; $('track').hidden = !!k || !$('bossBar').hidden; if (k) { $('luckBar').className = 'track boss ' + (v.luck || ''); $('luckN').textContent = t(v.name); again($('halo'), v.luck); } else if (!x.spin) $('halo').className = ''; }
    if (k) { this.width('luckFill', Math.max(0, x.left / v.secs)); $('luckBar').classList.toggle('poco', x.left < 3); }
  }
  shout(s, cls) { if (PHONE.matches) $('banner').className = ''; this.sh = performance.now(); const e = $('shout'); e.textContent = s; again(e, cls); }
  /* ---- Contratos entre rondas ---- */
  deals(g, list) {
    this.g = g; this.hush(); $('lat').hidden = true; this.latK = 0; $('shout').className = ''; $('dSub').textContent = t(g.raid.r + 1 < ROUNDS ? 'Dura hasta el final del asalto' : 'Ahora sale el jefe');
    $('dCards').innerHTML = list.map(k => { const d = DEALS[k]; return `<button data-k="${k}"><svg class="ic" aria-hidden="true"><use href="#${d.icon}"/></svg><b>${t(d.name)}</b><span class="good">${t(d.good, money(d.sum?.(g) || 0))}</span><span class="bad">${t(d.bad)}</span></button>`; }).join(''); $('deal').hidden = false; this.dealAt = performance.now();
    [...$('dCards').children].forEach((c, i) => anim(c, [{ transform: 'translateY(70px) rotate(3deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, delay: 60 + i * 80, easing: SPRING, fill: 'backwards' })); audio.play('crown');
  }
  signed(b) {
    if (performance.now() - this.dealAt < 350) return; this.dealAt = Infinity; audio.play('tap'); sparks(b.firstChild, 20, 1.6); for (const c of b.parentNode.children) if (c !== b) anim(c, [{}, { opacity: 0, transform: 'scale(.9)' }], { duration: 200, fill: 'forwards' });   // 350 ms: el dedo que venía corriendo no firma sin querer
    setTimeout(() => { $('deal').hidden = true; this.g.deal(b.dataset.k); this.pacts(this.g); }, CALM.matches ? 0 : 260);
  }
  pacts(g) { const L = g.raid?.deals || [], s = L.join(); if (s === this.pactS) return; this.pactS = s; $('pacts').innerHTML = L.map(k => `<svg role="img" aria-label="${t(DEALS[k].name)}"><use href="#${DEALS[k].icon}"/></svg>`).join(''); }

  boss(on, name) { $('bossBar').hidden = !on; $('track').hidden = on; $('goal').hidden = true; if (on) { $('bossName').textContent = name; this.width('bossFill', 1); } }
  bossHp(v) { this.width('bossFill', Math.max(0, v)); }
  hurt() { /* el destello rojo lo lleva hud() */ }

  goal() { $('track').hidden = true; $('goal').hidden = false; }

  /* ---- Resultado ---- */
  resultsInf({ m, reto, photo }) {
    const d = this.save.d, old = d.inf || 0, rec = m > old, gain = m * INF.pay, won = reto && m > reto; d.capital += gain; d.earned += gain; d.runs++; if (rec) d.inf = m; this.save.write(); this.wasInf = true; count('termina');
    $('end').classList.add('inf'); $('eTitle').textContent = won ? t('¡Reto superado!') : reto && m === reto ? t('¡Empate!') : reto ? t('Te han faltado {} m', reto - m) : rec ? t('¡Nuevo récord!') : old > m ? t('A {} m de tu récord', old - m) : m ? t('Igualas tu récord') : t('Hasta aquí llegó la torre');
    $('eM').textContent = m + ' m'; $('eMsg').textContent = reto ? t('Reto: {} m', reto) : t('Tu récord: {} m', d.inf || 0); $('ePay').textContent = t('+{} de capital', money(gain)); this.shareL = t(won ? 'Devolver el reto' : 'Retar a un amigo'); $('shareT').textContent = this.shareL; $('again').textContent = t('Otra más'); $('toMenu').textContent = t('Menú');
    let pic = null; if (photo) try { pic = this.app.poster(photo, m); } catch (e) { console.warn(e); } const c = $('ePhoto'); c.hidden = !pic; if (pic) c.getContext('2d').drawImage(pic, 0, 0, c.width, c.height); $('share').hidden = !m; if (m) this.sharer.ready(pic, m, won);
    this.screen('end'); this.fin = null; if (rec || won) setTimeout(() => { if (!$('end').hidden) { pop($('eM'), 1.3, -5); sparks($('eM'), 22, 1.7); audio.play('win'); } }, 420);
  }
  results(r) {
    this.wasInf = false; $('end').classList.remove('inf'); $('toMenu').textContent = t('Mejoras'); count('termina');
    const d = this.save.d, gain = Math.round(r.value * r.keep), rec = r.win && !r.land && gain > (d.best[r.zone] || 0), T10 = r.win && r.zone === CITY - 1 && !r.land, name = r.land ? t(LANDS[r.land].th.name) : '';
    d.capital += gain; d.earned += gain; d.runs++; if (rec) d.best[r.zone] = gain; this.refight = r.win ? 0 : r.land; const old = r.land && r.land < d.city.z.length; let better = false; this.nextAt = r.land || undefined;
    // la torre con la que ganas una zona se queda plantada allí; la del nivel 10, en tu plaza de siempre
    if (r.land) { if (r.win) { const c = d.city; if (old) { if (better = replant(c.z[r.land], r.floors, r.value)) c.fresh = { i: r.land }; } else { c.z.push(planted(r.floors, r.value)); c.built = false; c.paid = 0; c.fresh = { i: r.land, first: true }; count('zona' + r.land); } } d.sel = this.nextZone = CITY; }
    else { if (T10 && !d.city) { d.city = newCity(planted(r.floors, r.value)); d.city.fresh = { i: 0, first: true }; } if (r.win && r.zone === d.zone) d.zone++; this.nextZone = r.win ? r.zone + 1 : r.zone; if (r.win) d.sel = Math.min(d.zone, r.zone + 1); } this.save.write();
    $('eTitle').textContent = r.land ? r.win ? old ? t('¡Revancha ganada!') : t('¡{} es tuya!', name) : t('En bancarrota') : r.win ? t('¡Nivel {} superado!', r.zone + 1) : t('En bancarrota'); $('eValT').textContent = t(r.win ? 'Valor de tu torre' : 'Valor al caer'); $('eNext').hidden = !r.win && !r.land;
    $('eNext').textContent = r.land ? old ? better ? t('Esta torre es mejor: se queda en {}', name) : r.win ? t('En {} sigue tu mejor torre', name) : t('{} sigue siendo tuya', name) : r.win ? t('Tu torre se queda allí y te da dinero') : t('Has caído en la ronda {} de {}. El sitio ya está pagado', r.raid.r, ROUNDS) : T10 ? t('Se abre la valla: ahora el mapa es tuyo') : t('Nivel {}: {}', r.zone + 2, `${placeName(r.zone + 1)}. ${placeLight(r.zone + 1) || t(news(r.zone + 1))}`); $('eKeepRow').hidden = r.win; $('eRec').hidden = true; $('again').textContent = t(r.win ? (r.land || T10 ? 'Ver mi ciudad' : 'Siguiente nivel') : r.land ? 'Volver al mapa' : 'Otra más'); $('toInf').textContent = t(this.refight ? 'Otra vez' : 'Torre infinita');
    $('eAim').innerHTML = this.aimRow(); const L = r.raid?.deals || []; $('eDeals').hidden = !L.length; $('eDeals').innerHTML = L.map(k => `<span><svg aria-hidden="true"><use href="#${DEALS[k].icon}"/></svg>${t(DEALS[k].name)}</span>`).join('');
    $('eStats').innerHTML = [['Pisos', r.stats.max], ['Perdidos', r.stats.lost], ['Salvados', r.stats.saved], ['Derribados', r.stats.kills]].map(([a, b]) => `<li><b>${b}</b>${t(a)}</li>`).join('');
    const st = $('eStack'); st.className = r.floors.length > 12 ? 'many' : ''; st.innerHTML = r.floors.length ? '' : `<p>${r.win ? t('Sin torre, pero con lo puesto. También vale.') : epitaph(r)}</p>`; $('eGain').textContent = '+$0'; $('eVal').textContent = '$0'; this.screen('end');
    clearInterval(this.iv); const t0 = performance.now(); let shown = 0; this.fin = () => { clearInterval(this.iv); $('eVal').textContent = money(r.value); $('eGain').textContent = '+' + money(gain); $('eRec').hidden = !rec; this.fin = null; if (!$('end').hidden) { pop($('eGain'), 1.22); if (rec) { pop($('eRec'), 1.35, -6); sparks($('eGain'), 20, 1.7); } } };
    this.iv = setInterval(() => { const T = 1.5, q = Math.min(1, (performance.now() - t0) / 1000 / T), k = 1 - (1 - q) ** 3; while (shown < r.floors.length && shown < q * r.floors.length) { const f = r.floors[shown++], s = document.createElement('span'); s.style.background = f.k === 'gym' ? '#c79300' : FLOORS[f.k].color; s.textContent = money(f.value); st.append(s); audio.play('cash'); } $('eVal').textContent = money(r.value * k); $('eGain').textContent = '+' + money(gain * k); if (q >= 1) this.fin?.(); }, 40);
  }
  skip() { this.fin?.(); clearInterval(this.iv); }
}
const hypot = g => Math.hypot(g.vx, g.vz);
