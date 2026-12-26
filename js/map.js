// El mapa de tu ciudad: la misma ciudad 3D vista desde arriba. Tocas un barrio y la cámara va; desde su tarjeta se paga, se asalta, se pide la revancha y se cobra.
import * as T from '../lib/three.module.min.js';
import { clamp, damp } from './gfx.js';
import { LANDS, bank, cap, collect, upPrice, UP_MAX, unpack } from './lands.js';
import { site } from './streets.js';
import { PLANT } from './town.js';
import { BOSSES } from './places.js';
import { money } from './game.js';
import { pop, shake, sparks, bills } from './ui.js';
import { audio } from './audio.js';
import { t } from './text.js';

const $ = id => document.getElementById(id), hyp = Math.hypot, V = new T.Vector3(), RAY = new T.Raycaster(), ink = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const NEAR = 200;   // metros a los que dos barrios son vecinos
const READY = 0.1;   // parte del montón que tiene que haber para que salga la burbuja: recién cobrado no vuelve a salir al segundo
const MARK = { lock: 'i-lock', sale: 'u-haggle', boss: 'i-skull', mine: 'i-crown' }, STATE = { lock: 'Bloqueado', sale: 'En venta', boss: 'Pagado', mine: 'Conquistado' };

export class CityMap {
  constructor({ game, town, save, cam }) {
    Object.assign(this, { game, town, save, cam }); this.on = false; this.sel = 0; this.x = this.z = 0; this.veil = 0; this.trip = null; this.drag = null; this.near = 0;
    const strip = $('strip'); strip.innerHTML = LANDS.map((l, i) => `<button data-i="${i}" style="--c:${l.chip || l.arco[0]}"><i></i><span>${t(l.th.name)}</span></button>`).join(''); this.chips = [...strip.children]; strip.onclick = e => { const b = e.target.closest('[data-i]'); if (b) this.pick(+b.dataset.i, true); };
    const pins = $('pins'); pins.innerHTML = LANDS.map((l, i) => `<div data-i="${i}" hidden><button class="bag" hidden></button><button class="tag"><i></i>${t(l.th.name)}</button></div>`).join(''); this.pins = [...pins.children].map(e => ({ e, bag: e.firstChild, tag: e.lastChild }));
    pins.onclick = e => { const b = e.target.closest('button'), i = +b?.parentNode.dataset.i; if (b) b.classList.contains('bag') ? this.cash(i, b) : this.pick(i, true); };
    $('siege').onclick = () => this.act(); $('lift').onclick = () => this.lift(); $('all').onclick = () => this.all(); $('walk').onclick = () => { audio.play('tap'); this.app.walk(this.sel); };
    const touch = $('touch'); touch.addEventListener('pointerdown', e => this.grab(e)); touch.addEventListener('pointermove', e => this.pull(e)); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) touch.addEventListener(k, e => this.drop(e));
  }
  get city() { return this.save.d.city; }
  state(i) { const c = this.city; return i < c.z.length ? 'mine' : i > c.z.length ? 'lock' : c.built ? 'boss' : 'sale'; }

  /* ---- Entrar y salir ---- */
  // drop: vienes de ganar ese barrio y tu torre cae ahora: se mira de cerca y, al posarse, se sube al mapa
  open(at, drop) {
    this.on = true; this.trip = null; this.drag = null; this.busy = !!drop; [this.x, this.z] = this.town.at(at); this.near = drop ? 1 : 0; this.veil = drop ? 0 : 1; this.town.high = this.reach(); this.town.rush = 9; this.sel = -1; this.pick(at); this.tick = 0;
    this.game.stroll.done = () => { this.busy = false; const n = this.town.next; if (n >= 0) this.pick(n); else this.draw(); };
  }
  close() { this.on = false; this.trip = this.drag = null; this.town.high = null; this.town.rush = 0; this.town.first = -1; }
  // Metros de ciudad que hay que tener montados a cada lado, al norte y al sur
  reach() { const a = innerWidth / innerHeight; this.free = null; return a < 1 ? { w: 50, n: 165, s: 40 } : { w: Math.min(104, 50 * a), n: 150, s: 40 }; }

  /* ---- Elegir barrio ---- */
  pick(i, tap) {
    if (i === this.sel) { if (tap) audio.play('tap'); return; } if (tap) { if (this.busy) return; audio.play('tap'); }
    const [X, Z] = this.town.at(i), d = hyp(X - this.x, Z - this.z); this.sel = i; if (d > 1) this.trip = { x: this.x, z: this.z, X, Z, t: 0, d, T: d > 230 ? 0.8 : 0.42 + d / 1000 };
    this.town.first = i; this.draw(true); const c = this.chips[i], s = c.parentNode; s.scrollTo({ left: c.offsetLeft - (s.clientWidth - c.offsetWidth) / 2, behavior: tap ? 'smooth' : 'auto' });
  }
  // Tarjeta del barrio elegido
  draw(fresh) {
    const i = this.sel, l = LANDS[i], d = this.save.d, c = this.city, st = this.state(i), z = c.z[i], need = l.price - (c.paid || 0), name = t(l.th.name), go = $('siege'), up = $('lift'); this.chips.forEach((e, k) => { const s = this.state(k); e.className = s + (k === i ? ' on' : ''); e.setAttribute('aria-pressed', k === i); if (e.dataset.s !== s) { e.dataset.s = s; e.firstChild.innerHTML = ink(MARK[s]); this.pins[k].tag.firstChild.innerHTML = ink(MARK[s]); this.pins[k].tag.classList.toggle('lock', s === 'lock'); } });
    $('lName').textContent = name; const b = $('lState'); b.textContent = t(STATE[st]); b.className = st;
    $('lRule').parentNode.hidden = !l.rule; if (l.rule) $('lRule').textContent = t(l.rule); $('lBoss').parentNode.hidden = !l.boss; if (l.boss) $('lBoss').textContent = l.boss.length > 1 ? t('{} y {}', ...l.boss.map(k => t(BOSSES[k]))) : t(BOSSES[l.boss[0]]);
    const own = $('lOwn'); own.parentNode.hidden = !z; if (z) own.textContent = t('{} pisos · {} cada 4 h', unpack(z.t).length, money(cap(z)));
    this.free = null; const ok = st === 'mine' || st === 'boss' || (st === 'sale' && d.capital >= need); go.hidden = st === 'mine' && !i; go.classList.toggle('no', !ok); go.classList.toggle('pay', st === 'sale' && ok); go.textContent = st === 'lock' ? t('Conquista antes {}', t(LANDS[c.z.length].th.name)) : st === 'boss' ? t('Iniciar asalto') : st === 'mine' ? t('Revancha') : ok ? t('Pagar {}', money(need)) : t('Te faltan {}', money(need - d.capital));
    const cost = z ? upPrice(z) - (z.p || 0) : 0; up.hidden = !z || z.up >= UP_MAX; if (z) { up.innerHTML = `${t('+1 piso')} <b>${money(cost)}</b>`; up.classList.toggle('no', d.capital < cost); } this.count();
    if (fresh) { pop($('lState'), 1.18); }
  }
  // Dinero que espera en cada torre
  count() {
    let sum = 0, show = false; const c = this.city; this.pins.forEach((p, i) => { const z = c.z[i], v = z ? Math.floor(bank(z)) : 0, on = v >= 1 && v >= cap(z) * READY; sum += v; if (on) { show = true; const s = '+' + money(v); if (p.s !== s) { p.s = s; p.bag.textContent = s; } p.bag.classList.toggle('full', v >= cap(z)); } p.bag.hidden = !on; this.chips[i].classList.toggle('bank', on); });
    const a = $('all'); a.hidden = !show || this.busy; if (show) { const s = t('Cobrar todo {}', money(sum)); if (a.lastChild.textContent !== s) a.lastChild.textContent = s; }
  }

  /* ---- Pagar, asaltar, subir la torre y cobrar ---- */
  no(el) { audio.play('deny'); shake(el); shake($('cash')); }
  act() {
    const i = this.sel, d = this.save.d, c = this.city, st = this.state(i), go = $('siege'), s = this.game.stroll; if (this.busy) return; if (st === 'lock') return this.no(go);
    if (st === 'mine') { audio.play('boss'); return this.app.fight(i); }
    if (st === 'boss') { this.busy = true; return s.leap(); }
    const need = LANDS[i].price - (c.paid || 0); if (d.capital < need) return this.no(go); d.capital -= need; d.spent += need; s.bought(); sparks(go, 22, 1.6); this.draw(true);
  }
  lift() {
    const i = this.sel, d = this.save.d, z = this.city.z[i], cost = upPrice(z) - (z.p || 0), b = $('lift'); if (this.busy || z.up >= UP_MAX) return; if (d.capital < cost) return this.no(b);
    d.capital -= cost; d.spent += cost; this.game.stroll.raise({ i }); sparks(b, 14); this.draw();
  }
  cash(i, el) { const v = this.take(i); if (!v) return; bills(el, $('cash'), 9); audio.play('buy', 2); this.save.write(); this.draw(); }
  take(i) { const d = this.save.d, v = collect(this.city.z[i]); d.capital += v; d.earned += v; this.town.shown = ''; this.town.pileT = 0; return v; }
  all() { if (this.busy) return; const a = $('all'), from = this.pins.filter(p => !p.bag.hidden && !p.e.hidden).map(p => p.bag); this.city.z.forEach((z, i) => this.take(i)); for (const e of from) bills(e, $('cash'), 7); bills(a, $('cash'), 12); audio.play('buy', 2); this.save.write(); this.draw(); }

  /* ---- Mover el mapa con el dedo: al soltar, se queda en el barrio más cercano ---- */
  grab(e) { if (!this.on || this.busy || this.drag) return; e.preventDefault(); audio.init(); try { $('touch').setPointerCapture(e.pointerId); } catch { /* puntero ya liberado */ } this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, fx: this.x, fz: this.z, log: [[e.timeStamp, e.clientX, e.clientY]] }; }
  pull(e) {
    const o = this.drag; if (e.pointerId !== o?.id) return; const dx = e.clientX - o.x, dy = e.clientY - o.y; o.x = e.clientX; o.y = e.clientY; o.far += hyp(dx, dy); if (o.far < 9) return; this.trip = null; const [m, n] = this.scale;
    this.x = clamp(this.x - dx * m, -100, 84); this.z = clamp(this.z - dy * n, -965, 30); const l = o.log; l.push([e.timeStamp, e.clientX, e.clientY]); while (l.length > 2 && e.timeStamp - l[0][0] > 110) l.shift();
  }
  drop(e) {
    const o = this.drag; if (e.pointerId !== o?.id) return; this.drag = null; if (!this.on) return; if (o.far < 9) { if (e.type === 'pointerup') this.tap(e.clientX, e.clientY); return; }
    const l = o.log, a = l[0], q = l[l.length - 1], ms = q[0] - a[0], k = ms > 4 && e.timeStamp - q[0] < 90 ? 260 / ms : 0, [m, n] = this.scale, X = this.x + (this.x - o.fx) * 0.9 - (q[1] - a[1]) * k * m, Z = this.z + (this.z - o.fz) * 0.9 - (q[2] - a[2]) * k * n, i = site(X, Z).i;   // hacia donde iba el dedo
    if (i !== this.sel) return this.pick(i, true); const [Q, W] = this.town.at(i); this.trip = { x: this.x, z: this.z, X: Q, Z: W, t: 0, T: 0.35 };
  }
  // Tocar fuera de la plaza lleva al barrio vecino que hay hacia ese lado
  tap(px, py) {
    RAY.setFromCamera(V.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, 0), this.cam); const { origin: o, direction: d } = RAY.ray; if (d.y > -0.01) return; const k = -o.y / d.y, at = this.town.at(this.sel), x = o.x + d.x * k - at[0], z = o.z + d.z * k - at[1], r = hyp(x, z); if (r < 32) return;
    let to = -1, best = 0.7; LANDS.forEach((l, i) => { const [X, Z] = this.town.at(i), a = X - at[0], b = Z - at[1], n = hyp(a, b), c = (a * x + b * z) / (n * r); if (i !== this.sel && n < NEAR && c > best) { best = c; to = i; } }); if (to >= 0) this.pick(to, true);
  }

  /* ---- Cada fotograma ---- */
  update(dt) {
    const w = this.town, e = this.trip, g = this.game; if (e) { e.t += dt; const k = Math.min(1, e.t / e.T), q = e.d > 230 ? k < 0.45 ? (k / 0.45) ** 2 * 45 / e.d : 1 - (1 - (k - 0.45) / 0.55) ** 3 * 60 / e.d : k < 0.5 ? 4 * k * k * k : 1 - (2 - 2 * k) ** 3 / 2; this.x = e.x + (e.X - e.x) * q; this.z = e.z + (e.Z - e.z) * q; if (e.d > 230 && k >= 0.45 && !e.over) { e.over = true; w.fillT = 0; w.lack = 99; } if (k >= 1) this.trip = null; }
    if (g.state === 'calm') { g.x = this.x; g.z = this.z; }
    // A un barrio lejano no se cruza toda la ciudad: arranca, se mete en la niebla y sale ya llegando. Recién abierto el mapa, la niebla espera a que lo que se ve esté montado
    const i = this.sel, there = hyp(this.x - w.at(i)[0], this.z - w.at(i)[1]) < 90, bare = !w.zones[i] || w.lack > 12, wait = this.busy ? 0 : (e?.d > 230 && e.t < e.T * 0.45) || (there && bare) ? 1 : 0; this.veil = damp(this.veil, wait, wait ? 13 : 7, dt); w.rush = this.veil > 0.9 ? 34 : e ? 12 : 7;   // con todo tapado da igual ir a menos imágenes por segundo: se aprovecha para montar
    this.near = damp(this.near, this.busy && g.stroll.drop ? 1 : 0, 3.2, dt); if ((this.tick -= dt) <= 0) { this.tick = 0.5; this.count(); }
  }
  // Hueco libre de la pantalla: lo que dejan el marcador, los botones y la tarjeta. Solo se mide cuando cambia algo
  get box() { if (this.free) return this.free; const p = $('city').querySelector('.panel').getBoundingClientRect(), W = innerWidth, H = innerHeight, side = p.height > H * 0.9, l = side && p.left < W / 2; return this.free = { side, panel: p.width, x0: l ? p.right : 0, x1: side && !l ? p.left : W, y0: $('home').getBoundingClientRect().bottom + 6, y1: $('walk').getBoundingClientRect().top - 8, end: side ? H : p.top }; }
  // Las chinchetas van detrás de la cámara, así que se colocan cuando ya se ha movido. Los barrios vecinos que no caben en pantalla se quedan en el borde, hacia donde están
  place(W, H, scale) {
    this.scale = scale; const row = []; const b = this.box, dim = this.veil > 0.45 || this.busy, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; $('pins').style.opacity = dim ? 0 : 1; const at = this.town.at(this.sel); this.pins.forEach((p, i) => {
      const [X, Z] = this.town.at(i), top = this.town.zones[i]?.tw?.userData.top || 0, me = i === this.sel, near = hyp(X - at[0], Z - at[1]) < NEAR, off = dim || !near || (me && p.bag.hidden); if (p.e.hidden !== off) p.e.hidden = off; if (off) return; if (p.tag.hidden !== me) p.tag.hidden = me;
      V.set(X + (me ? PLANT[0] : 0), me ? top + 2 : 3, Z + (me ? PLANT[1] : 0)).project(this.cam); const w = me ? 62 : (p.w ||= p.tag.offsetWidth / 2 + 8), x0 = b.x0 + w, x1 = b.x1 - w, y0 = b.y0 + (p.bag.hidden ? 40 : 90), y1 = b.y1; let x = (V.x + 1) / 2 * W, y = (1 - V.y) / 2 * H;
      if (!me && (V.z > 1 || x < x0 || x > x1 || y < y0 || y > y1)) { const dx = (X - this.x) / scale[0], dy = (Z - this.z) / scale[1], k = Math.min(dx ? (dx > 0 ? x1 - cx : cx - x0) / Math.abs(dx) : 9, dy ? (dy > 0 ? y1 - cy : cy - y0) / Math.abs(dy) : 9, 1); x = cx + dx * k; y = cy + dy * k; } x = clamp(x, x0, Math.max(x0, x1)); y = clamp(y, y0, y1); if (!me) row.push([p, x, y, x0, x1]); else p.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    });
    // Dos vecinos en la misma franja se apartan lo justo para no pisarse
    row.sort((a, c) => a[1] - c[1]); for (let i = 1; i < row.length; i++) for (let j = 0; j < i; j++) { const a = row[j], c = row[i], w = a[0].w + c[0].w - (c[1] - a[1]); if (w > 0 && Math.abs(a[2] - c[2]) < 42) { a[1] = Math.max(a[3], a[1] - w / 2); c[1] = Math.min(c[4], a[1] + a[0].w + c[0].w); } }
    for (const [p, x, y] of row) p.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }
}
