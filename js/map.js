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
const NEAR = 200, FAR = 230, HOP = 62;   // metros a los que dos barrios son vecinos · a partir de los que no se cruza la ciudad, se salta por la niebla · y a los que se sale de ella, ya llegando
const READY = 0.1;   // parte del montón que tiene que haber para que salga la burbuja: recién cobrado no vuelve a salir al segundo
const MARK = { lock: 'i-lock', sale: 'u-haggle', boss: 'i-skull', mine: 'i-crown' }, STATE = { lock: 'Bloqueado', sale: 'En venta', boss: 'Pagado', mine: 'Conquistado' };

export class CityMap {
  constructor({ game, town, save, cam }) {
    Object.assign(this, { game, town, save, cam }); this.on = false; this.sel = 0; this.x = this.z = this.vx = this.vz = 0; this.veil = 0; this.trip = null; this.drag = null; this.near = 0; this.scale = [0.2, 0.25]; this.low = 1e9;
    const strip = $('strip'); strip.innerHTML = LANDS.map((l, i) => `<button data-i="${i}" style="--c:${l.chip || l.arco[0]}"><i></i><span>${t(l.th.name)}</span></button>`).join(''); this.chips = [...strip.children]; strip.onclick = e => { const b = e.target.closest('[data-i]'); if (b) this.pick(+b.dataset.i, true); };
    const pins = $('pins'); pins.innerHTML = LANDS.map((l, i) => `<div data-i="${i}" class="off"><button class="tag"><i></i>${t(l.th.name)}</button><button class="bag" hidden></button></div>`).join(''); this.pins = [...pins.children].map(e => ({ e, tag: e.firstChild, bag: e.lastChild, cash: false, on: false, bw: 62, dx: 0, dy: 0, up: 0 }));
    pins.onclick = e => { const b = e.target.closest('button'), i = +b?.parentNode.dataset.i; if (b) b.classList.contains('bag') ? this.cash(i, b) : this.pick(i, true); };
    $('siege').onclick = () => this.act(); $('lift').onclick = () => this.lift(); $('all').onclick = () => this.all(); $('walk').onclick = () => { if (this.moving) return; audio.play('tap'); this.app.walk(this.sel); };
    const touch = $('touch'); touch.addEventListener('pointerdown', e => this.grab(e)); touch.addEventListener('pointermove', e => this.pull(e)); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) touch.addEventListener(k, e => this.drop(e));
  }
  get city() { return this.save.d.city; }
  state(i) { const c = this.city; return i < c.z.length ? 'mine' : i > c.z.length ? 'lock' : c.built ? 'boss' : 'sale'; }

  /* ---- Entrar y salir ---- */
  // drop: vienes de ganar ese barrio y tu torre cae ahora: se mira de cerca y, al posarse, se sube al mapa · from: dónde estaba la cámara, si ya andabas por la ciudad
  open(at, drop, from) {
    this.on = true; this.trip = this.drag = null; this.busy = !!drop; [this.x, this.z] = from || this.town.at(at); this.vx = this.vz = 0; this.near = drop ? 1 : 0; this.veil = drop || from ? 0 : 1; this.town.high = this.reach(); this.town.rush = 9; this.sel = -1; for (const p of this.pins) { p.on = false; p.fade = 0; p.e.className = 'off'; } this.pick(at); this.tick = 0; this.app.quality();
    this.game.stroll.done = () => { this.busy = false; const n = this.town.next; if (n >= 0) this.pick(n); else this.draw(); };
  }
  close() { if (!this.on) return; this.on = this.busy = false; this.trip = this.drag = null; this.town.high = null; this.town.rush = 0; this.town.first = -1; this.town.moving = false; this.app.quality(); }
  // Metros de ciudad que hay que tener montados a cada lado, al norte y al sur
  reach() { const a = innerWidth / innerHeight; this.free = null; return a < 1 ? { w: 50, n: 165, s: 40 } : { w: Math.min(104, 50 * a), n: 150, s: 40 }; }

  /* ---- Elegir barrio ---- */
  pick(i, tap) {
    if (i === this.sel) { if (tap) audio.play('tap'); return; } if (tap) { if (this.busy) return; audio.play('tap'); }
    this.sel = i; this.go(...this.town.at(i)); this.town.first = i; this.draw(true); const c = this.chips[i], s = c.parentNode; s.scrollTo({ left: c.offsetLeft - (s.clientWidth - c.offsetWidth) / 2, behavior: tap ? 'smooth' : 'auto' });
  }
  // La cámara sale desde donde está y con la velocidad que lleva, y llega parada y justo en su sitio: cambiar de idea a medio camino solo tuerce el viaje, no empieza otro encima
  go(X, Z, T) {
    const x = this.x, z = this.z, dx = X - x, dz = Z - z, d = hyp(dx, dz), v = hyp(this.vx, this.vz); if (d < 0.05 && v < 1) { this.x = X; this.z = Z; this.vx = this.vz = 0; this.trip = null; return; }
    if (d > FAR) { this.trip = { far: true, X, Z, t: 0, T: 0.34, ux: dx / d, uz: dz / d }; return; } T ||= 0.42 + d / 1000; const k = v ? Math.min(T, Math.max(3 * d, 24) / v) : 0; this.trip = { x, z, X, Z, t: 0, T, mx: this.vx * k, mz: this.vz * k };
  }
  // Mientras la cámara viaja se puede elegir otro barrio, pero no pagar, asaltar ni cobrar: la tarjeta acaba de cambiar bajo el dedo
  get moving() { const e = this.trip; return this.busy || !!e && (e.far || e.T - e.t > 0.1); }
  // Tarjeta del barrio elegido
  draw(fresh) {
    const i = this.sel, l = LANDS[i], d = this.save.d, c = this.city, st = this.state(i), z = c.z[i], need = l.price - (c.paid || 0), name = t(l.th.name), go = $('siege'), up = $('lift'); this.chips.forEach((e, k) => { const s = this.state(k); e.className = s + (k === i ? ' on' : ''); e.setAttribute('aria-pressed', k === i); if (e.dataset.s !== s) { e.dataset.s = s; e.firstChild.innerHTML = ink(MARK[s]); this.pins[k].tag.firstChild.innerHTML = ink(MARK[s]); this.pins[k].tag.classList.toggle('lock', s === 'lock'); } });
    $('lName').textContent = name; const b = $('lState'); b.textContent = t(STATE[st]); b.className = st;
    $('lRule').parentNode.hidden = !l.rule; if (l.rule) $('lRule').textContent = t(l.rule); $('lBoss').parentNode.hidden = !l.boss; if (l.boss) $('lBoss').textContent = t('{} y {}', t(BOSSES[l.boss[0]]), t(l.pet));
    const own = $('lOwn'); own.parentNode.hidden = !z; if (z) own.textContent = t('{} pisos · {} cada 4 h', unpack(z.t).length, money(cap(z)));
    this.free = null; const ok = st === 'mine' || st === 'boss' || (st === 'sale' && d.capital >= need); go.hidden = st === 'mine' && !i; go.classList.toggle('no', !ok); go.classList.toggle('pay', st === 'sale' && ok); go.textContent = st === 'lock' ? t('Conquista antes {}', t(LANDS[c.z.length].th.name)) : st === 'boss' ? t('Iniciar asalto') : st === 'mine' ? t('Revancha') : ok ? t('Pagar {}', money(need)) : t('Te faltan {}', money(need - d.capital));
    const cost = z ? upPrice(z) - (z.p || 0) : 0; up.hidden = !z || z.up >= UP_MAX; if (z) { up.innerHTML = `${t('+1 piso')} <b>${money(cost)}</b>`; up.classList.toggle('no', d.capital < cost); } this.count();
    if (fresh) { pop($('lState'), 1.18); }
  }
  // Dinero que espera en cada torre
  count() {
    let sum = 0, show = false; const c = this.city; this.pins.forEach((p, i) => { const z = c.z[i], v = z ? Math.floor(bank(z)) : 0, on = v >= 1 && v >= cap(z) * (p.cash ? READY / 2 : READY); sum += v; if (on) { show = true; const s = '+' + money(v); if (p.s !== s) { p.s = s; p.bag.textContent = s; p.fit = 0; } p.bag.classList.toggle('full', v >= cap(z)); } p.cash = on; if (!on) p.bag.hidden = true; this.chips[i].classList.toggle('bank', on); });
    const a = $('all'); a.hidden = !show || this.busy; if (show) { const s = t('Cobrar todo {}', money(sum)); if (a.lastChild.textContent !== s) a.lastChild.textContent = s; }
  }

  /* ---- Pagar, asaltar, subir la torre y cobrar ---- */
  no(el) { audio.play('deny'); shake(el); shake($('cash')); }
  act() {
    const i = this.sel, d = this.save.d, c = this.city, st = this.state(i), go = $('siege'), s = this.game.stroll; if (this.moving) return; if (st === 'lock') return this.no(go);
    if (st === 'mine') { audio.play('boss'); return this.app.fight(i); }
    if (st === 'boss') { this.busy = true; return s.leap(); }
    const need = LANDS[i].price - (c.paid || 0); if (d.capital < need) return this.no(go); d.capital -= need; d.spent += need; s.bought(); sparks(go, 22, 1.6); this.draw(true);
  }
  lift() {
    const i = this.sel, d = this.save.d, z = this.city.z[i], cost = upPrice(z) - (z.p || 0), b = $('lift'); if (this.moving || !z || z.up >= UP_MAX) return; if (d.capital < cost) return this.no(b);
    d.capital -= cost; d.spent += cost; this.game.stroll.raise({ i }); sparks(b, 14); this.draw();
  }
  cash(i, el) { if (this.moving) return; const v = this.take(i); if (!v) return; bills(el, $('cash'), 9); audio.play('buy', 2); this.save.write(); this.draw(); }
  take(i) { const d = this.save.d, v = collect(this.city.z[i]); d.capital += v; d.earned += v; this.town.shown = ''; this.town.pileT = 0; return v; }
  all() { if (this.moving) return; const a = $('all'), from = this.pins.filter(p => !p.bag.hidden && p.on).map(p => p.bag); this.city.z.forEach((z, i) => this.take(i)); for (const e of from) bills(e, $('cash'), 7); bills(a, $('cash'), 12); audio.play('buy', 2); this.save.write(); this.draw(); }

  /* ---- Mover el mapa con el dedo: al soltar, se queda en el barrio más cercano ---- */
  grab(e) { if (!this.on || this.busy || this.drag) return; e.preventDefault(); audio.init(); try { $('touch').setPointerCapture(e.pointerId); } catch { /* puntero ya liberado */ } this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, fx: this.x, fz: this.z, log: [[e.timeStamp, e.clientX, e.clientY]] }; }
  pull(e) {
    const o = this.drag; if (e.pointerId !== o?.id) return; const dx = e.clientX - o.x, dy = e.clientY - o.y; o.x = e.clientX; o.y = e.clientY; o.far += hyp(dx, dy); if (o.far < 9) return; this.trip = null; this.vx = this.vz = 0; const [m, n] = this.scale;
    this.x = clamp(this.x - dx * m, -100, 84); this.z = clamp(this.z - dy * n, -965, 30); const l = o.log; l.push([e.timeStamp, e.clientX, e.clientY]); while (l.length > 2 && e.timeStamp - l[0][0] > 110) l.shift();
  }
  drop(e) {
    const o = this.drag; if (e.pointerId !== o?.id) return; this.drag = null; if (!this.on) return; if (o.far < 9) { if (e.type === 'pointerup') this.tap(e.clientX, e.clientY); return; }
    const l = o.log, a = l[0], q = l[l.length - 1], ms = q[0] - a[0], k = ms > 4 && e.timeStamp - q[0] < 90 ? 1000 / ms : 0, [m, n] = this.scale; this.vx = -(q[1] - a[1]) * k * m; this.vz = -(q[2] - a[2]) * k * n;   // hacia donde iba el dedo, y con su impulso
    const i = site(this.x + (this.x - o.fx) * 0.9 + this.vx * 0.26, this.z + (this.z - o.fz) * 0.9 + this.vz * 0.26).i; if (i !== this.sel) return this.pick(i, true); this.go(...this.town.at(i), 0.38);
  }
  // Tocar fuera de la plaza lleva al barrio vecino que hay hacia ese lado
  tap(px, py) {
    if (this.moving) return; RAY.setFromCamera(V.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, 0), this.cam); const { origin: o, direction: d } = RAY.ray; if (d.y > -0.01) return; const k = -o.y / d.y, at = this.town.at(this.sel), x = o.x + d.x * k - at[0], z = o.z + d.z * k - at[1], r = hyp(x, z); if (r < 32) return;
    let to = -1, best = 0.7; LANDS.forEach((l, i) => { const [X, Z] = this.town.at(i), a = X - at[0], b = Z - at[1], n = hyp(a, b), c = (a * x + b * z) / (n * r); if (i !== this.sel && n < NEAR && c > best) { best = c; to = i; } }); if (to >= 0) this.pick(to, true);
  }

  /* ---- Cada fotograma ---- */
  update(dt) {
    const w = this.town, e = this.trip, g = this.game, x = this.x, z = this.z;
    if (e?.far) { // A un barrio lejano no se cruza toda la ciudad: arranca, se mete en la niebla y sale ya llegando
      e.t += dt; const k = 1 - Math.exp(-9 * dt); this.vx += (e.ux * 190 - this.vx) * k; this.vz += (e.uz * 190 - this.vz) * k; this.x += this.vx * dt; this.z += this.vz * dt;
      if (this.veil > 0.93 || e.t >= e.T) { this.x = e.X - e.ux * HOP; this.z = e.Z - e.uz * HOP; this.veil = 1; this.vx = e.ux * HOP * 6; this.vz = e.uz * HOP * 6; w.fillT = 0; w.lack = 99; this.go(e.X, e.Z, 0.5); }
    } else if (e) {
      e.t += dt; const k = Math.min(1, e.t / e.T), q = k * k * (3 - 2 * k), m = k * (1 - k) * (1 - k); this.x = e.x + (e.X - e.x) * q + e.mx * m; this.z = e.z + (e.Z - e.z) * q + e.mz * m; if (dt) { this.vx = (this.x - x) / dt; this.vz = (this.z - z) / dt; } if (k >= 1) { this.x = e.X; this.z = e.Z; this.vx = this.vz = 0; this.trip = null; }
    }
    if (g.state === 'calm') { g.x = this.x; g.z = this.z; } w.moving = !!this.trip;
    // Si lo que se va a ver no está montado, la niebla espera; con todo tapado se monta más deprisa
    const [X, Z] = w.at(this.sel), there = hyp(this.x - X, this.z - Z) < 90, bare = !w.zones[this.sel] || w.lack > 8, wait = this.busy ? 0 : this.trip?.far || (there && bare) ? 1 : 0; this.veil = damp(this.veil, wait, wait ? 15 : 8, dt); if (!wait && this.veil < 0.003) this.veil = 0; w.rush = this.veil > 0.9 ? 24 : this.trip ? 5 : 6;
    const to = this.busy && g.stroll.drop ? 1 : 0; this.near = damp(this.near, to, 3.2, dt); if (Math.abs(this.near - to) < 0.004) this.near = to; if ((this.tick -= dt) <= 0) { this.tick = 0.5; this.count(); }
  }
  // Hueco libre de la pantalla: lo que dejan el marcador, los botones y la tarjeta. Solo se mide cuando cambia algo
  get box() { if (this.free) return this.free; const p = $('city').querySelector('.panel').getBoundingClientRect(), W = innerWidth, H = innerHeight, side = p.height > H * 0.9, l = side && p.left < W / 2, css = getComputedStyle(document.documentElement), safe = k => parseFloat(css.getPropertyValue(k)) || 0; return this.free = { side, panel: p.width, x0: l ? p.right : safe('--sl'), x1: side && !l ? p.left : W - safe('--sr'), y0: $('home').getBoundingClientRect().bottom + 6, y1: $('walk').getBoundingClientRect().top - 8, end: side ? H : p.top }; }
  // tight: en pantallas bajas no caben cuatro burbujas; la de cada vecino se queda en un punto verde sobre su nombre, como en la lista de abajo
  // low: hasta dónde llegan por abajo. Si la tarjeta encoge, se deslizan hasta su nuevo borde en vez de dar un salto
  // Las chinchetas van detrás de la cámara, así que se colocan cuando ya se ha movido. Cada una cuelga siempre del mismo punto de su barrio: lo alto de la torre plantada o, si no hay, el centro. Las de los vecinos que no caben se paran en el borde, en la línea que va hacia ellos
  place(W, H, scale, dt) {
    this.scale = scale; const row = [], b = this.box, off = this.busy || !!this.trip?.far, low = this.low = this.low < b.y1 ? damp(this.low, b.y1, 10, dt) : b.y1, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + low) / 2, at = this.town.at(this.sel), z = this.city.z, tight = b.y1 - b.y0 < 275; this.pins.forEach((p, i) => {
      const [X, Z] = this.town.at(i), me = i === this.sel, bag = p.cash && (me || !tight), on = !off && p.lost !== b && hyp(X - at[0], Z - at[1]) < NEAR && (!me || bag), was = p.on || p.fade > 0; if (p.on !== on) { p.on = on; if (on && !was) p.seq = this.seq = (this.seq || 0) + 1; p.e.className = on ? '' : 'off'; p.fade = on ? 0 : 0.16; } if (!on && (p.fade -= dt) <= 0) return; if (on && p.tag.hidden !== me) p.tag.hidden = me; if (p.bag.hidden === bag) { p.bag.hidden = !bag; p.fit = 0; } p.tag.classList.toggle('bank', p.cash && !bag);   // la que se va se despide en su sitio
      if (bag && !p.fit) { p.bw = p.bag.offsetWidth / 2 + 6; p.fit = 1; } if (!p.tag.hidden) p.tw ||= p.tag.offsetWidth / 2 + 8; const w = Math.max(p.tag.hidden ? 0 : p.tw || 0, bag ? p.bw : 0), up = (p.tag.hidden ? 0 : 40) + (bag ? 50 : 0); p.up = was ? damp(p.up, up, 14, dt) : up;
      const own = z[i], x0 = b.x0 + w, x1 = Math.max(x0, b.x1 - w), y0 = b.y0 + p.up, y1 = low; V.set(X + (own ? PLANT[0] : 0), own ? this.town.top(i) + 2 : 3, Z + (own ? PLANT[1] : 0)).applyMatrix4(this.cam.matrixWorldInverse); const back = V.z > -1; V.applyMatrix4(this.cam.projectionMatrix); let x = (V.x + 1) / 2 * W, y = (1 - V.y) / 2 * H; if (back) { x = cx + (X - this.x) / scale[0]; y = cy + (Z - this.z) / scale[1]; }
      const dx = x - cx, dy = y - cy, k = Math.min(1, dx ? (dx > 0 ? x1 - cx : cx - x0) / Math.abs(dx) : 1, dy ? (dy > 0 ? y1 - cy : cy - y0) / Math.abs(dy) : 1); row.push({ p, me, w, up, x0, x1, y0, y1, x: clamp(cx + dx * k, x0, x1), y: clamp(cy + dy * k, y0, y1), was });
    });
    // Ninguna pisa a otra: primero se coloca la del barrio elegido y las demás, por orden de llegada, van al hueco libre más cercano a su sitio (y, a igualdad, al que ya ocupaban)
    const set = [], hit = (o, x, y) => set.some(a => Math.abs(x - a.X) < a.w + o.w - 1 && y - o.up < a.Y + 2 && a.Y - a.up < y + 2);
    for (const o of row.sort((a, c) => c.me - a.me || a.p.seq - c.p.seq)) {
      const { p, x, y, w, up, x0, x1, y0, y1, was } = o; let X = x, Y = y, best = 1e9;
      if (!p.on) { X += p.dx; Y += p.dy; } else if (hit(o, x, y)) for (const u of [x, ...set.flatMap(a => [a.X - a.w - w, a.X + a.w + w])]) for (const v of [y, ...set.flatMap(a => [a.Y - a.up - 3, a.Y + up + 3])]) { const q = hyp(u - x, v - y) + 0.4 * hyp(u - x - p.dx, v - y - p.dy); if (q < best && u >= x0 && u <= x1 && v >= y0 && v <= y1 && !hit(o, u, v)) { best = q; X = u; Y = v; } }
      if (best === 1e9 && p.on && hit(o, X, Y) && !this.trip) p.lost = b;   // no cabe ni apretando: se esconde hasta que cambie algo; ese barrio sigue en la lista de abajo
      o.X = X; o.Y = Y; if (p.on) set.push(o); if (was) { const a = (X - x - p.dx) * (1 - Math.exp(-12 * dt)), c = (Y - y - p.dy) * (1 - Math.exp(-12 * dt)), k = Math.min(1, 480 * dt / (hyp(a, c) || 1)); p.dx += a * k; p.dy += c * k; } else { p.dx = X - x; p.dy = Y - y; }
      const s = `translate(${clamp(x + p.dx, x0, x1).toFixed(1)}px,${clamp(y + p.dy, y0, y1).toFixed(1)}px)`; if (p.at !== s) p.e.style.transform = p.at = s;
    }
  }
}
