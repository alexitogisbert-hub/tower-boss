// Paseo por tu ciudad: sin enemigos ni reloj. Se cobra al pasar, se compra pisando y se pelea entrando en el círculo rojo.
import * as T from '../lib/three.module.min.js';
import { canvasTex, clamp, rnd, pick } from './gfx.js';
import { LANDS, bank, cap, collect, upPrice, UP_MAX, unpack, pack } from './lands.js';
import { PLANT, PILE, RISE } from './town.js';
import { mood } from './streets.js';
import { FLOORS, BOSS } from './config.js';
import { BOSSES } from './places.js';
import { audio } from './audio.js';
import { t as tr } from './text.js';

const hyp = Math.hypot, COL = ['#ff3b30', '#ffd21f', '#27e0d0', '#ff5ad0', '#ffffff'], FONT = 'px Bungee, "Arial Black", Impact, sans-serif', PAY = 1.3;   // segundos que se tarda en soltar el dinero
const buzz = p => { try { navigator.vibrate?.(p); } catch { /* no disponible */ } };

export class Stroll {
  constructor(game, money) { this.g = game; this.money = money; this.pads = []; this.t = 0; }
  get d() { return this.g.save.d; }
  get town() { return this.g.world; }

  // at: zona donde apareces · drop: vienes de ganarla y tu torre cae ahora del cielo
  enter(at, drop) {
    this.clear(); this.at = at; this.t = 0; this.peek = null; this.acts = []; const w = this.town; this.drop = drop;
    if (drop && w.pop) { const [X, Z] = w.at(at); w.pop.done = () => this.landed(at); this.look(X + PLANT[0] + 3.2, Z + PLANT[1] + 5, 3.6, w.zones[at].tw.userData.top); this.peek.k = 1; } else { this.drop = false; this.pads3(); }
    this.near = at; if (!this.drop && w.next >= 0) this.acts.push([0.5, () => this.ahead(1.1)]);
  }
  clear() { this.off = false; this.bosses = []; for (const p of this.pads) this.remove(p); this.pads = []; this.peek = null; this.acts = []; }
  look(x, z, t, h = 0) { this.peek = { x, z, t, h, k: 0 }; }   // la cámara va a verlo y vuelve. h: altura que tiene que caber
  // Enseña por dónde se sale hacia el sitio en venta, sin irse hasta allí
  ahead(t) { const g = this.g, w = this.town, [a, b] = w.toward(g.x, g.z, w.lot.x, w.lot.z), d = hyp(a - g.x, b - g.z) || 1, k = Math.min(30, d + 8) / d; this.look(g.x + (a - g.x) * k, g.z + (b - g.z) * k, t); }
  after(s, go) { this.acts.push([this.t + s, go]); }

  /* ---- Lo que pasa ---- */
  landed(i) { // la torre ganada se queda plantada
    const g = this.g, w = this.town, [X, Z] = w.at(i), x = X + PLANT[0], z = Z + PLANT[1], top = w.zones[i].tw.userData.top; g.shake = 0.9; audio.play('land'); audio.play('crash'); audio.play('crown'); buzz([40, 40, 120]);
    g.fx.boom(x, 0.3, z, 5, '#ffd21f'); g.fx.ring(x, z, 9, '#ffffff', 0.6); g.fx.smoke(x, 0.4, z, 14, '#ffffff', 7, 1.2); for (let k = 0; k < 4; k++) this.after(0.25 + k * 0.3, () => { g.fx.firework(x + rnd(-4, 4), top + rnd(0, 4), z + rnd(-1, 2), pick(COL)); audio.play('firework'); });
    if (!w.locked) { g.ui.banner(tr('Torre nueva'), tr('Mejor que la que había'), 'level'); this.drop = false; return this.pads3(); }
    g.ui.banner(tr('Tu torre se queda aquí'), tr('Y te da dinero aunque no juegues'), 'level'); this.pads3();
    if (w.next < 0) return this.after(2.2, () => { this.drop = false; if (w.front < 0) g.ui.banner(tr('La ciudad es tuya'), tr('Entera. De punta a punta'), 'level'); });
    const [a, b] = w.gate(w.lot.j, w.lot.i); this.after(2.1, () => this.look(a, b - 9, 2.4)); this.after(2.8, () => { w.unlock(); g.shake = 0.6; audio.play('crash'); g.fx.burst(a, 0.8, b, 34, ['#ff7a2f', '#ffffff', '#ffd21f', '#9a5a2c'], 9, 0.4); g.fx.smoke(a, 0.4, b, 12, '#ffffff', 5, 1); this.drop = false; g.ui.banner(tr('Se abre la valla'), tr('Sal a la calle: hay sitios en venta'), 'level'); });
  }
  bought() { // pagado: la puerta salta por los aires y el jefe cae en la plaza
    const g = this.g, w = this.town, i = w.next, { x, z, dx, dz } = w.lot, Z = w.build(), X = x + dx * 3.6, Y = z + dz * 3.6; g.save.d.city.paid = 0; g.save.write(); g.shake = 1; audio.play('buy', 2); audio.play('boom'); audio.play('crash'); audio.play('win'); buzz([60, 40, 60, 40, 160]); this.clear();
    g.fx.burst(X, 1.6, Y, 44, ['#b5763f', '#ff3b30', '#ffd21f', '#ffffff'], 12, 0.45); for (let k = -2; k < 3; k++) g.fx.smoke(X - dz * k * 2.6, 0.5, Y + dx * k * 2.6, 5, '#fff1d8', 5, 1.2); g.fx.ring(X, Y, 12, '#ffd21f', 0.8); this.near = i;
    this.after(0.5, () => this.look(Z.X, Z.Z + 3, 2.1)); g.ui.banner(tr(LANDS[i].th.name), tr('Ya casi es tuya: queda el jefe'), 'level'); this.after(1.1, () => { this.pads3(); g.shake = 0.7; audio.play('boss'); });
  }
  raise(p) { // un piso más en una torre plantada
    const g = this.g, w = this.town, z = this.d.city.z[p.i], F = unpack(z.t), own = Object.keys(FLOORS).filter(k => !FLOORS[k].unlock || this.d.biz.includes(k)), keep = bank(z); F.push([pick(own), 3]); z.t = pack(F.map(([k, lvl]) => ({ k, lvl }))); z.b = keep; z.at = Date.now(); z.up++; z.p = 0; g.save.write();
    const tw = w.tower(p.i), [X, Z] = w.at(p.i), x = X + PLANT[0], y = Z + PLANT[1]; w.squash = { b: tw.userData.body, t: 0 }; audio.play('land'); audio.play('buy', 2); buzz(40); g.shake = 0.3; g.fx.sparks(x, tw.userData.top, y, 26, '#ffe27a', 9, 0.2); g.fx.smoke(x, tw.userData.top - 0.6, y, 6, '#ffffff', 4, 0.7); g.fx.num.add(tr('+1 PISO'), x, tw.userData.top + 1.2, y, { c: '#7dff8a', s: 1.1, life: 1.4 }); g.fx.num.add('+25 %', X + PILE[0], 2.6, Z + PILE[1], { c: '#ffd21f', s: 0.9, life: 1.4 });
  }

  /* ---- Círculos ---- */
  pads3() {
    for (const p of this.pads) this.remove(p); this.pads = []; const w = this.town, c = this.d.city;
    if (w.lot && !this.d.city.built) this.pad('lot', w.lot.x, w.lot.z, '#ffd21f', 2.6, { cost: LANDS[w.lot.i].price });
    if (w.front >= 0) { const [X, Z] = w.at(w.front); this.pad('boss', X, Z, '#ff3b30', 4.4, {}); this.guard(X, Z); }
    c.z.forEach((z, i) => { const [X, Z] = w.at(i); if (i) this.pad('again', X, Z, '#ff3b30', 1.7, { i }); if (z.up < UP_MAX) this.pad('up', X + RISE[0], Z + RISE[1], '#4dff7a', 1.45, { i }); this.pad('pile', X + PILE[0], Z + PILE[1], '#38c96b', 0, { i }); });
  }
  // El jefe espera en el centro de su zona. Al acercarte pega un salto y empieza la batalla; vuelve a caer al final
  guard(X, Z) {
    const g = this.g, L = LANDS[this.town.front].boss; g.enemies = g.enemies.filter(e => !e.idle); this.bosses = L.map((id, i) => { const c = BOSS[id], e = { idle: true, k: 'boss' + id, c: { ...c, big: true }, x: X + (L.length > 1 ? (i ? 1.9 : -1.9) : 0), z: Z, y: this.t > 1 ? 24 : 0, vy: 0, r: c.r, s: c.scale, hit: 0, st: 0, tt: 0, slow: 0, stun: 0, fl: 0, ph: i * 2, a: 0, off: 0, pop: 1, sp: 0, amp: 0.35 }; g.enemies.push(e); return e; });
  }
  watch(dt) {
    const g = this.g; for (const e of this.bosses) { if (this.off) { e.vy += 60 * dt; e.y += e.vy * dt; e.a += dt * 9; continue; } if (e.y > 0) { e.vy -= 60 * dt; e.y += e.vy * dt; if (e.y <= 0) { e.y = 0; g.shake = 0.8; g.fx.boom(e.x, 0.2, e.z, 4, '#ffffff'); audio.play('land'); audio.play('crash'); buzz(60); } continue; } const d = hyp(e.x - g.x, e.z - g.z), t = d < 26 ? Math.atan2(g.x - e.x, g.z - e.z) : 0; e.a += Math.atan2(Math.sin(t - e.a), Math.cos(t - e.a)) * Math.min(1, dt * 5); e.ph += dt * (d < 14 ? 11 : 4); e.amp = d < 14 ? 1 : 0.35; }
  }
  leap() { const g = this.g, b = this.bosses; this.off = true; this.save(); g.shake = 0.9; audio.play('boss'); audio.play('boom'); buzz([60, 40, 90]); for (const e of b) { e.vy = 14; g.fx.boom(e.x, 0.2, e.z, 4, '#ffffff'); g.fx.ring(e.x, e.z, 8, '#ff5a48', 0.6); } this.after(0.6, () => g.onFight?.()); }
  pad(k, x, z, col, r, o) {
    const g = new T.Group(), p = { k, x, z, col, r, g, t: 0, hold: 0, txt: '', ...o }; g.position.set(x, 0, z);
    if (r) { p.ring = this.g.makeRing(); p.ring.scale.setScalar(r); p.ring.position.y = 0.08; const u = p.ring.material.uniforms; u.c.value.set(col); u.w.value = 0.14; g.add(p.ring);
      p.beam = new T.Mesh(new T.CylinderGeometry(r * 0.94, r * 0.94, 4, 28, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(col) }, a: { value: 0.5 } }, vertexShader: 'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float a;varying float h;void main(){float q=1.-h;gl_FragColor=vec4(c*q*q*a,1.);}' })); p.beam.position.y = 2; g.add(p.beam); }
    p.tex = canvasTex(400, 170, () => {}); p.spr = new T.Sprite(new T.SpriteMaterial({ map: p.tex, depthTest: false, transparent: true })); p.spr.renderOrder = 20; g.add(p.spr); this.g.scene.add(g); this.pads.push(p); return p;
  }
  remove(p) { this.g.scene.remove(p.g); p.tex.dispose(); p.spr.material.dispose(); for (const m of [p.ring, p.beam]) if (m) { m.geometry.dispose(); m.material.dispose(); } }
  tag(p, a, b, col) {
    const s = a + '|' + b + col; if (p.txt === s) return; p.txt = s; const { x, c } = p.tex.userData; x.clearRect(0, 0, c.width, c.height); x.textAlign = 'center'; x.lineJoin = 'round';
    const put = (t, y, size, f, lw) => { x.font = size + FONT; const w = x.measureText(t).width; if (w > 372) x.font = size * 372 / w + FONT; x.strokeStyle = '#2a1a1f'; x.lineWidth = lw; x.strokeText(t, 200, y); x.fillStyle = f; x.fillText(t, 200, y); }; if (a) put(a, 48, 38, '#ffffff', 11); put(b, a ? 130 : 105, 70, col, 16); p.tex.needsUpdate = true;
  }
  // Suelta el dinero poco a poco mientras pisas. Si te vas a medias, lo pagado se queda pagado
  pay(p, need, dt, box, key) {
    const d = this.d, v = Math.min(need, Math.ceil(p.cost * dt / PAY)); box[key] += v; d.capital -= v; d.spent += v; this.dirty = true; this.bit = (this.bit || 0) + dt; this.coin = (this.coin || 0) - dt; if (this.coin <= 0) { this.coin = 0.07; audio.play('cash'); }
    while (this.bit > 0.025) { this.bit -= 0.025; const g = this.g, T2 = 0.45, dx = p.x + rnd(-0.6, 0.6) - g.x, dz = p.z + rnd(-0.6, 0.6) - g.z; g.fx.bits.add({ x: g.x, y: 1.5, z: g.z, vx: dx / T2, vz: dz / T2, vy: 4, g: 22, c: pick(['#38c96b', '#7dff8a', '#ffd21f']), s: 0.26, flat: 1.7, life: T2 + 0.1 }); }
    return need - v <= 0;
  }
  // Al entrar en los dominios de un sitio sale su nombre, una vez por visita
  greet() { const g = this.g, w = this.town, o = mood(g.x, g.z); if (o.i && o.t < 0.1) { this.near = -1; return; } if (o.i === this.near || (!o.i && o.r > 40)) return; const old = this.near; this.near = o.i; if (o.i || old > 0) g.ui.banner(tr(LANDS[o.i].th.name), o.i === w.next ? tr('Se vende') : '', 'level'); }
  save() { if (this.dirty) { this.dirty = false; this.g.save.write(); } }

  update(dt) {
    this.t += dt; const g = this.g, d = this.d, c = d.city, M = this.money; for (const a of this.acts.filter(a => a[0] <= this.t)) { this.acts.splice(this.acts.indexOf(a), 1); a[1](); }
    const e = this.peek; if (e) { e.t -= dt; if (g.input.m > 0.3 && !this.drop && e.t < 0.9) e.t = Math.min(e.t, 0); e.k = clamp(e.k + dt * (e.t > 0 ? 2.2 : -2.6), 0, 1); if (e.t <= 0 && e.k <= 0) this.peek = null; }
    if ((this.wr = (this.wr || 0) + dt) > 1) { this.wr = 0; this.save(); if (!this.drop && !this.off) this.greet(); } let near = null; const L = g.labelK || 1; this.watch(dt);
    for (const p of this.pads) {
      p.t += dt; const l = hyp(p.x - g.x, p.z - g.z), show = l < 46, pop = Math.min(1, p.t * 3.2), on = p.r && l < p.r; p.g.visible = show; if (!show) continue; p.g.scale.setScalar(pop < 1 ? pop * (2 - pop) * 1.08 : 1); const u = p.ring?.material.uniforms;
      if (p.k === 'pile') { const z = c.z[p.i], v = Math.floor(bank(z)), full = v >= cap(z); this.tag(p, full ? tr('LLENO') : '', M(v), full ? '#ffd21f' : '#7dff8a'); p.spr.visible = v >= 1; p.spr.scale.set(2.9 * L, 1.23 * L, 1); p.spr.position.y = 1.5 + 2.2 * v / Math.max(1, cap(z)) + 0.5 * L; if (l < 2.3 && v >= 1 && g.state === 'calm') this.cash(p, z); continue; }
      p.spr.scale.set(3.9 * L, 1.66 * L, 1); p.spr.position.y = 2.2 + 0.8 * L + Math.sin(g.clock * 4 + p.x) * 0.06;
      if (p.k === 'boss') { this.tag(p, this.bosses.map(e => tr(BOSSES[+e.k.slice(4)])).join(' + ').toUpperCase(), tr('¡A POR ÉL!'), '#ff6a5e'); p.spr.position.y = 5.2 + 0.8 * L; p.spr.visible = !this.off; u.k.value = 1; u.f.value = 0.45 + 0.3 * Math.sin(g.clock * 7); p.beam.material.uniforms.a.value = 0.55; if (on && !this.off && g.state === 'calm' && this.bosses.every(e => !e.y)) this.leap(); continue; }
      if (p.k === 'again') { this.tag(p, tr('Revancha').toUpperCase(), tr(BOSSES[LANDS[p.i].boss[0]]), '#ffffff'); p.hold = clamp(p.hold + (on && !this.drop ? dt / 0.9 : -dt * 3), 0, 1); u.k.value = Math.max(0.001, p.hold); u.f.value = 0.18 + p.hold * 0.6; p.beam.material.uniforms.a.value = 0.2 + p.hold * 0.6; if (p.hold >= 1 && g.state === 'calm') { this.save(); audio.play('boss'); g.onFight?.(p.i); return; } continue; }
      const lot = p.k === 'lot', z = lot ? c : c.z[p.i], key = lot ? 'paid' : 'p', cost = p.cost = lot ? p.cost : upPrice(z), need = cost - (z[key] || 0), ok = d.capital >= need;
      if (lot) p.spr.position.y = 1.1; this.tag(p, lot ? '' : tr('SUBIR TORRE'), p.msgT > 0 ? tr('FALTAN {}', M(need - d.capital)) : M(need), ok ? '#7dff8a' : p.msgT > 0 ? '#ffffff' : '#ffd21f'); p.msgT = (p.msgT || 0) - dt; u.k.value = ok ? 1 : clamp(d.capital / need, 0.001, 1); u.f.value = ok ? 0.5 + 0.3 * Math.sin(g.clock * 7) : 0.12; p.beam.material.uniforms.a.value = ok ? 0.8 : 0.25;
      if (on && g.state === 'calm' && !this.drop) { p.hold += dt; if (p.hold < 0.22) continue; if (ok) { u.k.value = 1 - need / cost; if (this.pay(p, need, dt, z, key)) { p.hold = -0.7; if (lot) return this.bought(); this.raise(p); near = p; } } else if (!p.arm) { p.arm = true; p.msgT = 1.6; audio.play('deny'); } } else { p.hold = Math.min(0, p.hold + dt); if (l > p.r + 0.8) { p.arm = false; p.hold = 0; } }
    }
    if (near && c.z[near.i].up >= UP_MAX) { this.remove(near); this.pads.splice(this.pads.indexOf(near), 1); }
  }
  cash(p, z) { // el montón vuela hacia ti
    const g = this.g, v = collect(z), n = Math.min(26, 5 + Math.round(v / Math.max(1, cap(z)) * 22)); this.d.capital += v; this.d.earned += v; g.save.write(); this.town.shown = ''; this.town.pileT = 0; for (let i = 0; i < n; i++) g.picks.push({ kind: 'bill', v: 0, x: p.x + rnd(-0.7, 0.7), y: 0.4 + i * 0.05, z: p.z + rnd(-0.5, 0.5), vx: rnd(-3, 3), vz: rnd(-3, 3), vy: rnd(5, 9), t: 0.15 - i * 0.012, ry: rnd(6), fly: 0 });
    g.fx.num.add('+' + this.money(v), p.x, 2.4, p.z, { c: '#7dff8a', s: 1.25, life: 1.5, up: 1.6 }); g.fx.ring(p.x, p.z, 3.4, '#7dff8a', 0.45); audio.play('buy', 2); buzz(25);
  }
  // Adónde señala la flecha, siempre por las calles: el jefe, lo que ya puedes pagar o los billetes que esperan
  goal() {
    const g = this.g, d = this.d, w = this.town, far = p => hyp(p.x - g.x, p.z - g.z), best = L => L.reduce((a, b) => !a || far(b) < far(a) ? b : a, null), to = (p, c) => [...w.toward(g.x, g.z, p.x, p.z), c]; if (this.drop) return null; const boss = this.pads.find(p => p.k === 'boss'); if (boss) return to(boss, '#ff5a48');
    const pile = best(this.pads.filter(p => p.k === 'pile' && bank(d.city.z[p.i]) > cap(d.city.z[p.i]) * 0.2)); if (pile && far(pile) < 26) return to(pile, '#7dff8a'); const lot = this.pads.find(p => p.k === 'lot'); if (lot && d.capital >= lot.cost - d.city.paid) return to(lot, '#ffd21f');
    const p = pile || lot; return p ? to(p, p === pile ? '#7dff8a' : '#ffd21f') : null;
  }
}
