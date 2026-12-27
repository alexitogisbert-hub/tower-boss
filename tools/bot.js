// Jugador automático para equilibrar. Se inyecta en la página: __bot(game, habilidad) fija game.input.
window.__bot = (g, skill = 0.7) => {
  const st = { x: 0, z: 0, m: 0, tx: 0, tz: 0, t: 0 }; const h = Math.hypot;
  return dt => {
    st.t -= dt; const me = [g.x, g.z]; let goal = null, urgent = false;
    const loose = g.loose.filter(f => f.fly === undefined && f.down); const near = (a, f = q => [q.x, q.z]) => a.length ? a.reduce((p, q) => h(...sub(f(p), me)) < h(...sub(f(q), me)) ? p : q) : null;
    if (loose.length && Math.random() < 2) { const f = near(loose); goal = [f.x, f.z]; urgent = true; }
    else if (g.extra?.van && !g.extra.van.dead && h(g.extra.van.x - g.x, g.extra.van.z - g.z) < 16) { const v = g.extra.van, d = h(v.ex - v.x, v.ez - v.z) || 1; goal = [v.x + (v.ex - v.x) / d * 1.4 - (v.ez - v.z) / d * 2.1, v.z + (v.ez - v.z) / d * 1.4 + (v.ex - v.x) / d * 2.1]; } else { const ok = g.pads.filter(p => p.ok); const p = near(ok), th = near(g.enemies.filter(e => !e.dead && e.loot)); if (th && h(th.x - g.x, th.z - g.z) < 7) goal = [th.x, th.z]; else if (p) goal = [p.x, p.z]; else { const c = near(g.picks.filter(q => !q.fly)); const e = near(g.enemies.filter(e => !e.dead && !e.c.big && !e.st)); const dc = c ? h(c.x - g.x, c.z - g.z) : 99, de = e ? h(e.x - g.x, e.z - g.z) : 99; if (c && dc < 9) goal = [c.x, c.z]; else if (e) goal = [e.x, e.z]; } }
    // terremoto: el que está atento se para
    if (g.extra?.now === 'quake') { st.q ??= Math.random() < skill; if (st.q) goal = null; } else st.q = null;
    let vx = 0, vz = 0; if (goal) { const d = h(goal[0] - g.x, goal[1] - g.z) || 1; vx = (goal[0] - g.x) / d; vz = (goal[1] - g.z) / d; }
    // esquivar piedras, matones y jefe según habilidad
    const avoid = (x, z, r, k) => { const dx = g.x - x, dz = g.z - z, d = h(dx, dz); if (d < r) { const f = (r - d) / r * k * skill; const s = Math.sign(dx * vz - dz * vx) || 1; vx += dx / d * f * .6 + dz / d * f * s * -.9; vz += dz / d * f * .6 - dx / d * f * s * -.9; } };
    for (const r of g.world.rocks) avoid(r.x, r.z, 2.4, 2.2); for (const s of g.world.solids) avoid(s.x, s.z, s.r + 1.6, 2);
    for (const e of g.enemies) if (!e.dead && e.c.big && !e.c.van) avoid(e.x, e.z, e.boss ? 6 : 4.5, e.st ? 3.2 : 1.2);
    for (const e of g.enemies) if (!e.dead && e.c.bomb && e.st) avoid(e.x, e.z, 4, 4); for (const s of g.hazards.safes) if (!s.hit) avoid(s.x, s.z, 3.4, 4); for (const s of g.wild?.hits || []) avoid(s.x, s.z, s.r + 1.3, 4); for (const e of g.enemies) if (e.k === 'topo' && e.st === 1) avoid(e.x, e.z, 3.2, 4); if (g.wild?.beam.visible) avoid(g.wild.beam.position.x, g.wild.beam.position.z, 4, 5);
    const n = h(vx, vz) || 1; vx /= n; vz /= n; const m = goal ? 1 : 0;
    // mano humana: el pulgar no salta, gira con suavidad proporcional a la habilidad y a la altura
    const calm = 1 / (0.045 + skill * 0.012 * g.n * (urgent ? 0.6 : 1)); const k = 1 - Math.exp(-calm * dt); st.x += (vx * m - st.x) * k; st.z += (vz * m - st.z) * k; const M = h(st.x, st.z);
    g.input = { x: M ? st.x / M : 0, z: M ? st.z / M : 0, m: Math.min(1, M) };
    // latigazo (opcional): con gente alrededor o el jefe a tiro, gira en redondo hasta cargar y suelta
    if (!g.botWhip) return; const near2 = g.enemies.reduce((a, e) => a + (!e.dead && !e.hid && h(e.x - g.x, e.z - g.z) < 3.2 + g.n * 0.5 ? e.boss ? 4 : 1 : 0), 0); st.w = (st.w || 0) - dt; if (st.off > 0) { st.off -= dt; g.input = { x: 0, z: 0, m: 0 }; return; }
    if (!st.go && st.w <= 0 && g.n >= 3 && g.whipCd <= 0 && near2 >= 4 && !loose.length && !g.k.noWhip) { st.go = 2.2; st.a = Math.atan2(g.vz, g.vx); }
    if (st.go) { st.go = Math.max(0, st.go - dt); st.a += dt * (4.4 + skill); g.input = { x: Math.cos(st.a), z: Math.sin(st.a), m: 1 }; if (g.charged) { st.go = 0; st.off = 0.3; st.w = 3.5; } else if (!st.go) st.w = 3; }
  };
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
};
// Simula una partida entera sin pintar y devuelve el resumen
window.__run = (zone, skill, lvl = {}, opt = {}) => {
  const { save } = __dev, keep = JSON.stringify(save.d); save.d.lvl = lvl; save.d.mast = opt.mast || {}; save.d.carrier = opt.car || 'bici'; save.d.biz = opt.biz || []; const r = __play(zone, skill, opt); save.d = JSON.parse(keep); return r;
};
window.__play = (zone, skill, opt = {}) => {
  const { game: g, ui } = __dev; __dev.pause(true); g.botWhip = !!opt.whip; let res = null; const ur = ui.results, ud = ui.deals; ui.results = r => res = r; ui.deals = () => {};
  const lg = []; let f2 = 0; if (opt.land) { const c = __dev.save.d.city = { z: [], paid: 0, built: true }; for (let i = 0; i < opt.land; i++) c.z.push({ t: 'cafe1', v: 9000, up: 0, p: 0, b: 0, at: Date.now() }); __dev.save.d.zone = 10; if (window.__land !== opt.land) { window.__land = opt.land; __dev.app.zone(0); } __dev.app.fight(); } else g.start(zone); const bot = __bot(g, skill); let t = 0, next = 30, tb = 0; while (!res && t < 420) { if (g.raid?.open) { if (opt.deal && g.raid.r === 1) g.raid.open = [opt.deal]; g.deal(g.raid.open[0]); } bot(1 / 60);   // entre rondas firma el primero que salga, o de primeras el que se pida
    g.update(1 / 60); t += 1 / 60; if (!f2 && g.n >= 2) { f2 = 1; lg.push('2 pisos a ' + g.t.toFixed(0) + 's'); } if (!tb && g.bosses.length) tb = g.t; if (g.t > next && g.state === 'play') { lg.push(`${next}s n${g.n} $${Math.round(g.value)} hp${Math.round(g.hp)}`); next += 30; } }
  ui.results = ur; ui.deals = ud; return { deals: g.raid?.deals, round: g.raid?.r, win: !!res?.win, val: Math.round(res?.value ?? g.value), t: Math.round(g.t), boss: tb ? Math.round(g.t - tb) : 0, max: g.stats.max, lost: g.stats.lost, falls: g.stats.falls, saved: g.stats.saved, kills: g.stats.kills, how: g.stats.how, whips: g.stats.whips, lg: lg.join(' | ') };
};
// Compra lo más barato, como un jugador normal, hasta gastar ese dinero. Devuelve el perfil con el que llegaría
window.__shop = budget => {
  const { cfg } = __dev, d = { lvl: {}, mast: {}, biz: [], carrier: 'bici', owned: ['bici'] }; for (let left = budget; ;) { const o = []; for (const u in cfg.UPGRADES) if ((d.lvl[u] || 0) < cfg.UPGRADES[u].max) o.push([cfg.upCost(u, d.lvl[u] || 0), () => d.lvl[u] = (d.lvl[u] || 0) + 1]); for (const f in cfg.FLOORS) { const F = cfg.FLOORS[f], own = !F.unlock || d.biz.includes(f), l = d.mast[f] || 0; if (!own) o.push([F.unlock * 0.6, () => d.biz.push(f), F.unlock]); else if (l < 10) o.push([cfg.masterCost(f, l) * 1.3, () => d.mast[f] = l + 1, cfg.masterCost(f, l)]); } for (const c in cfg.CARRIERS) if (!d.owned.includes(c)) o.push([cfg.CARRIERS[c].cost * 0.6, () => { d.owned.push(c); d.carrier = c; }, cfg.CARRIERS[c].cost]); o.sort((a, b) => a[0] - b[0]); if (!o.length) break; const [w, f, c = w] = o[0]; if (c > left) break; left -= c; f(); } return d;
};
// Carrera completa: juega, cobra, gasta en lo más barato que pueda y sigue. Mide el ritmo de progreso real.
window.__career = (skill, n) => {
  const { save, cfg } = __dev, d = save.d; Object.assign(d, { capital: 0, earned: 0, spent: 0, lvl: {}, mast: {}, biz: [], carrier: 'bici', owned: ['bici'], zone: 0 }); const out = []; let lose = 0;
  for (let i = 0; i < n; i++) {
    const z = Math.max(0, d.zone - (lose >= 3 ? 1 : 0)), r = __play(z, skill), gain = Math.round(r.val * (r.win ? 1 : cfg.DEATH_KEEP)); d.capital += gain; d.earned += gain; if (r.win) { if (z === d.zone) d.zone++; lose = 0; } else lose++;
    for (let k = 0; k < 60; k++) { const o = []; for (const u in cfg.UPGRADES) if ((d.lvl[u] || 0) < cfg.UPGRADES[u].max) o.push([cfg.upCost(u, d.lvl[u] || 0), () => d.lvl[u] = (d.lvl[u] || 0) + 1]); for (const f in cfg.FLOORS) { const F = cfg.FLOORS[f], own = !F.unlock || d.biz.includes(f); if (!own) o.push([F.unlock * 0.6, () => d.biz.push(f), F.unlock]); else if ((d.mast[f] || 0) < 10) o.push([cfg.masterCost(f, d.mast[f] || 0) * 1.3, () => d.mast[f] = (d.mast[f] || 0) + 1, cfg.masterCost(f, d.mast[f] || 0)]); } for (const c in cfg.CARRIERS) if (!d.owned.includes(c)) o.push([cfg.CARRIERS[c].cost * 0.6, () => { d.owned.push(c); d.carrier = c; }, cfg.CARRIERS[c].cost]); o.sort((a, b) => a[0] - b[0]); if (!o.length) break; const [w, f, c = w] = o[0]; if (c > d.capital) break; d.capital -= c; d.spent += c; f(); }
    out.push(`${i + 1}: N${z + 1} ${r.win ? 'GANA' : 'cae ' + r.t + 's'} $${r.val} jefe ${r.boss}s pisos ${r.max}/${cfg.CARRIERS[d.carrier].cap} caen ${r.falls} pierde ${r.lost} · mejoras ${Object.values(d.lvl).reduce((a, b) => a + b, 0)} negocios ${d.biz.length} maestría ${Object.values(d.mast).reduce((a, b) => a + b, 0)}`);
  } return out;
};
