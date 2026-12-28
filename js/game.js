// Lógica de la partida. No sabe nada del DOM: avisa a la interfaz con this.ui.*
import * as T from '../lib/three.module.min.js';
import { LAST, PLAYER, DRIFT, EVENTS, TOUGH, BOSS_AT, WAVE_LEN, ROUND_LEN, DEATH_KEEP, LOOSE_TIME, MAX_LVL, priceMul, LVL_INC, LVL_DMG, FLOORS, shortName, GYM_SPEED, BANK_MULT, CASINO_CRIT, BASE_CRIT, UPGRADES, MASTER, CARRIERS, WHIP, ENEMIES, BOSS, MIX, ELITE_AT, TWIN_AT, news, zoneScale, INF, infPrice } from './config.js';
import { TowerSim, drive, PHYS, FLOOR_H as H } from './tower.js';
import { instanced, mesh, setGeo, canvasTex, rnd, pick, clamp, lerp, damp, angDamp } from './gfx.js';
import { floorGeo, roofGeo, ENEMY_GEO, ITEM_GEO, CARRIER } from './models.js';
import { FAUNA } from './fauna.js';
import { Wild, ACT, MOVES, FORMS, plain } from './wild.js';
import { R } from './world.js';
import { BOSSES, SAYS } from './places.js';
import { Hazards } from './hazards.js';
import { Surprise } from './events.js';
import { Ties, tie, duo, pair } from './combos.js';
import { Party } from './party.js';
import { Stroll } from './stroll.js';
import { LANDS } from './lands.js';
import { PLAIN, ROUNDS, HEAL, twist, offer, sign } from './deals.js';
import { audio } from './audio.js';
import { EN, t as tr } from './text.js';

const PI = Math.PI, UP = new T.Vector3(0, 1, 0), O = new T.Object3D(), D = new T.Vector3(), Q = new T.Quaternion(), Q2 = new T.Quaternion();
const hyp = Math.hypot, A = {};   // A: lo que decide cada bicho en un fotograma (wild.js)
export const money = v => { v = Math.round(v); if (EN) return v < 1e5 ? '$' + v.toLocaleString('en-US') : v < 999500 ? '$' + Math.round(v / 1000) + 'K' : '$' + (v / 1e6).toFixed(2) + 'M'; return v < 10000 ? '$' + v : v < 1e5 ? '$' + String(v).replace(/(\d{3})$/, '.$1') : v < 999500 ? '$' + Math.round(v / 1000) + ' mil' : '$' + (v / 1e6).toFixed(2).replace('.', ',') + ' M'; };
export const buzz = p => { try { navigator.vibrate?.(p); } catch { /* no disponible */ } };

// Silueta del jugador: solo se dibuja donde algo lo tapa, para no perderlo de vista por los callejones de la ciudad
const ghost = (color, side = T.FrontSide) => new T.MeshBasicMaterial({ color, side, depthFunc: T.GreaterDepth, depthWrite: false, fog: false }), GHOST = [ghost('#ffffff'), ghost('#2a1a1f', T.BackSide)];   // relleno y contorno

export class Game {
  constructor({ scene, fx, world, ui, save }) {
    Object.assign(this, { scene, fx, world, ui, save });
    this.input = { x: 0, z: 0, m: 0 };
    this.pool = {}; for (const k in ENEMY_GEO) { this.pool[k] = instanced(ENEMY_GEO[k](), k.startsWith('boss') || k === 'van' ? 2 : 70); scene.add(this.pool[k]); }   // los bichos de la ciudad, no: se construyen en breed() al llegar a su barrio
    this.items = {}; for (const k in ITEM_GEO) { this.items[k] = instanced(ITEM_GEO[k](), k === 'bill' || k === 'box' ? 170 : 40, k !== 'bill' && k !== 'laser'); scene.add(this.items[k]); }
    // sombras redondas para móviles modestos (sin mapa de sombras)
    const bg = new T.CircleGeometry(1, 16); bg.rotateX(-PI / 2);
    this.blobs = new T.InstancedMesh(bg, new T.MeshBasicMaterial({ color: '#1a0f2a', transparent: true, opacity: 0.28, depthWrite: false }), 100); this.blobs.frustumCulled = false; this.blobs.visible = false; scene.add(this.blobs);
    this.player = new T.Group(); scene.add(this.player);
    this.aura = this.makeRing(); scene.add(this.aura);
    this.arrow = new T.Mesh(new T.ShapeGeometry(new T.Shape([[0, .9], [.55, 0], [.18, .14], [.18, -.5], [-.18, -.5], [-.18, .14], [-.55, 0]].map(p => new T.Vector2(...p)))).rotateX(PI / 2), new T.MeshBasicMaterial({ color: '#ffd21f', side: T.DoubleSide, transparent: true, depthTest: false })); this.arrow.renderOrder = 6; scene.add(this.arrow);
    this.timers = []; for (let i = 0; i < 14; i++) { const r = this.makeRing(); r.visible = false; scene.add(r); this.timers.push(r); }
    this.pads = []; this.floors3 = new T.Group(); scene.add(this.floors3);
    this.sim = new TowerSim(); this.hazards = new Hazards(this); this.extra = new Surprise(this); this.wild = new Wild(this); this.ties = new Ties(scene, fx); this.party = new Party(this); this.stroll = new Stroll(this, money); this.mark = this.makeMark(); this.reset(0);
  }
  breed(k) { const m = this.pool[k] = instanced(FAUNA[k](), k.startsWith('boss') || k === 'aleta' ? 2 : 40); this.scene.add(m); return m; }
  makeRing() {
    const g = new T.PlaneGeometry(2, 2); g.rotateX(-PI / 2);
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 }, c: { value: new T.Color('#fff') }, a: { value: 0.8 }, w: { value: 0.1 }, t: { value: 0 }, f: { value: 0 } },
      vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float k,a,w,t,f;uniform vec3 c;varying vec2 v;void main(){float r=length(v);if(r>1.)discard;float an=fract(atan(v.x,v.y)/6.28318+.5);float edge=smoothstep(1.,.97,r)*smoothstep(1.-w-.03,1.-w,r);float on=step(an,k);float al=edge*mix(.22,1.,on);al=max(al,f*(1.-r*.5)*.55);gl_FragColor=vec4(c,al*a);\n#include <colorspace_fragment>\n}` }));
    m.renderOrder = 4; return m;
  }

  /* ---------- Ciclo de partida ---------- */
  reset(zone, x = 0, z = 3) {
    this.stroll?.clear(); this.player.visible = true;
    this.zone = zone; this.zs = zoneScale(this.land ? zone : Math.min(zone, LAST)); if (zone > 0 || this.land) this.zs.hp *= TOUGH; this.state = 'idle';
    this.clearTower(); for (const p of this.pads) this.removePad(p); this.pads = [];
    this.x = x; this.z = z; this.vx = this.vz = 0; this.face = this.tw = this.twist = 0; this.applyUpgrades(); this.hp = this.maxHp; this.t = 0; this.clock = 0; this.wave = -1;
    this.cash = 0; this.stun = 0; this.inv = 0; this.lastHurt = -9; this.enemies = []; this.picks = []; this.shots = []; this.loose = []; this.incoming = []; this.drones = []; this.dogs = []; this.lasers = []; this.laserK = 0;
    this.bosses = []; this.spawnT = 0.6; this.padT = 0; this.ts = 1; this.slowT = 0; this.stop = 0; this.shake = 0; this.zoom = 0; this.spin = 0; this.spinT = 0; this.whipCd = this.heldT = this.tipT = 0; this.lastA = 0; this.gain = 0; this.gainT = 0;
    this.tripAt = -99; this.stats = { kills: 0, lost: 0, max: 0, whips: 0, saved: 0, falls: 0, drifts: 0 }; this.endT = 0; this.sent = false; this.fx.clear(); this.hazards.reset(); this.party.reset(); this.extra.reset(); this.wild.reset(); this.drift = this.hot = this.driftCd = this.lean = this.vet = 0; this.told = new Set();
    this.sim.whip = null; this.sim.grace = 0; this.wait = false; this.photo = null; this.fallen = 0; this.lvlT = 0; this.goals = []; this.setGoal(); if (this.inf) this.zs.dmg = INF.dmg;
    this.setCarrier(this.inf ? 'bici' : this.save.d.carrier); this.raid = this.land ? { r: 1, deals: [], rest: 0, open: null } : null;   // asalto: ronda, contratos firmados, respiro entre rondas y cartas en la mesa
  }
  // Mejoras permanentes del jugador, leídas una vez por partida
  applyUpgrades() {
    const d = this.inf ? { lvl: {}, mast: {} } : this.save.d, up = k => (d.lvl[k] || 0) * UPGRADES[k].per; this.sim.steel = this.inf ? INF.steel : up('steel'); this.sim.taper = this.inf ? INF.taper : PHYS.taper; this.magnet = 2.7 + up('magnet'); this.maxHp = PLAYER.hp + up('health');
    const P = this.perk = this.inf ? {} : CARRIERS[this.save.d.carrier]; this.sim.guard = P.guard || 1; this.sim.firm = P.firm || 1; this.shoes = null; this.k = { ...PLAIN, firm: this.sim.firm, power: 1 + up('power'), income: 1 + up('income'), price: 1 - up('haggle'), speed: (1 + up('speed')) * (P.speed || 1), whip: 1 + up('whip'), seed: up('seed'), loose: this.inf ? INF.loose : LOOSE_TIME + up('rescue') };
    this.mast = {}; for (const k in FLOORS) this.mast[k] = 1 + (d.mast[k] || 0) * MASTER.per;
  }
  get boss() { return this.bosses.find(b => !b.dead) || null; }
  setCarrier(k) {
    if (this.ck !== k) { this.player.clear(); this.car = CARRIER[k](); this.player.add(this.car.root); this.ck = k; const L = []; this.car.root.traverse(m => { if (m.isMesh) L.push(m); }); for (const m of L) { m.renderOrder = 2; const line = m.parent.userData.line === m, s = new T.Mesh(m.geometry, GHOST[+line]); s.renderOrder = line ? 0.5 : 1; if (line) s.scale.setScalar(1.06); m.add(s); } } this.cap = this.inf ? Infinity : CARRIERS[k].cap; }
  clearTower() { if (this.sim) { this.sim.f.length = 0; this.sim.tension = 0; } this.floors3.clear(); }
  // Nivel de peligro: el del nivel, o el que marca el reloj en la Torre infinita
  get heat() { return this.inf ? Math.min(INF.max, Math.floor(this.t / INF.heat)) : this.land ? this.zone : Math.min(this.zone, 8); }
  get metres() { return this.stats.max * INF.floor; }
  // land: zona de tu ciudad que se pelea (0 en los niveles)
  start(zone, inf = null, land = 0) { this.inf = inf; this.land = land; if (land) zone = LANDS[land].hard; this.reset(zone); this.state = 'play'; if (land) { const L = LANDS[land]; twist(this, L.mod); for (const k of [L.wild[0][0], 'boss' + L.boss[0]]) for (const m of [k, FORMS[k]]) if (m && !this.pool[m]) this.breed(m); } this.addPad('cafe', false, 3.4, -2.2); this.addPad('cafe', false, -3.6, -4.5);
    // Dinero justo para el primer café y enemigos cerca: el bucle se entiende en los primeros segundos.
    this.cash = inf ? INF.cash : this.price('cafe') + this.k.seed; for (let i = 0; i < 5; i++) { const a = -PI / 2 + (i - 2) * 0.5; this.spawn('rival', this.x + Math.cos(a) * 12, this.z + Math.sin(a) * 12); } this.stake = this.cash; if (inf) this.startInf(); else if (land) this.ui.banner(tr(LANDS[land].th.name), tr(LANDS[land].news), 'level'); else this.ui.banner(tr('Nivel {}', zone + 1), tr(zone ? news(zone) : 'Pega a los de verde y pisa los círculos'), 'level'); }
  // Tu ciudad en calma: sin torre a cuestas, que se ha quedado plantada. home: [x, z] donde apareces · map: vista desde el mapa, sin nadie que ande
  walk(home, at, drop, map) { this.inf = null; this.land = 0; this.reset(0, ...home); this.state = 'calm'; this.face = 0; this.player.visible = !map; this.stroll.enter(at, drop, map); }
  // Torre de escaparate para el menú
  showcase(list, home = []) { this.inf = null; this.land = 0; this.reset(this.zone, ...home); for (const [k, l] of list) this.pushFloor(this.makeFloor(k, l, 0)); }

  get n() { return this.sim.f.length; }
  get load() { return this.n + this.incoming.length + this.loose.length; }   // los caídos también ocupan sitio: se pueden rescatar
  get value() { let v = this.cash; for (const f of this.sim.f) v += f.value; for (const f of this.incoming) v += f.value; return v; }
  price(k, up, full) { const g = (this.inf ? infPrice : priceMul)(this.n + this.incoming.length) * this.zs.price * this.k.price * (full ? 1 : this.extra.off); const p = FLOORS[k].base * g * (up ? 0.85 : 1); return p < 100 ? Math.round(p) : Math.round(p / 5) * 5; }

  /* ---------- Torre ---------- */
  makeFloor(k, lvl, value) { const m = mesh(floorGeo(k, lvl)), rf = this.roof(m, k); rf.visible = false; this.floors3.add(m); return { rf, rk: 0, k, lvl, value, m, cd: rnd(0.4, 1.4), inc: rnd(), sq: 0, sqD: 0 }; }
  pushFloor(f) { f.low = f.tie = null; f.gift = 0; this.sim.push(f, this.x, this.z, this.vx, this.vz); if (this.n > this.stats.max) { this.stats.max = this.n; if (this.inf) this.climb(); } this.sim.f.forEach((o, i) => { o.sq = 0.26; o.sqD = (this.n - 1 - i) * 0.022; }); }
  tip() { const l = this.sim.f.findLast(f => f.tx !== undefined); return l ? [l.tx, l.ty, l.tz] : [this.x, this.car.top, this.z]; }
  // Dos negocios que se entienden, uno encima del otro. La primera vez de cada partida se explica en una frase; después basta con el nombre
  joined(f, low, c) {
    const x = low.tx ?? this.x, y = low.ty ?? this.car.top, z = low.tz ?? this.z; f.m.material.userData.u.uFlash.value = low.m.material.userData.u.uFlash.value = 0.8; this.fx.sparks(x, y, z, 16, c.color, 7, 0.17); this.fx.num.add(tr(c.name), x, y + 0.6, z, { c: c.color, s: 0.8, life: 1.3, up: 0.7 }); audio.play('combo'); buzz(15);
    if (!this.told.has(c.k) && this.ui.tip(tr(c.name), tr(c.desc))) this.told.add(c.k);
  }
  // Con qué haría combo un piso nuevo: con el que ahora está arriba, o con el que viene de camino
  match(k) { const l = this.incoming[this.incoming.length - 1] || this.sim.f[this.n - 1]; return l ? pair(l.k, k) : undefined; }
  dropFloor(k, lvl, value) { const f = this.makeFloor(k, lvl, value); f.h = 13 + this.incoming.length * 3; f.v = 6; f.m.visible = true; this.incoming.push(f); }
  roof(m, k) { const r = mesh(roofGeo(k), true, m.material); r.position.y = 0.95; m.add(r); return r; }
  // El icono de la azotea solo lo lleva el piso de arriba: se encoge si le va a caer otro encima (o la corona)
  roofs(dt) {
    const s = this.sim.f, top = s[s.length - 1], inc = this.incoming, busy = inc.some(f => f.h < 4) || (this.state === 'won' && this.party.crown.visible);
    const set = (f, on) => { f.rk = clamp(f.rk + (on ? dt * 4.5 : -dt * 9), 0, 1); f.rf.visible = f.rk > 0; const q = f.rk - 1; f.rf.scale.setScalar(Math.max(0.01, on ? 1 + 2.7 * q * q * q + 1.7 * q * q : f.rk)); };
    for (const f of s) set(f, f === top && !busy); for (const f of this.loose) set(f, false); inc.forEach((f, i) => set(f, i === inc.length - 1));
  }
  poseTower(dt) {
    this.roofs(dt);
    this.car.tray.rotation.y = PI / 4 + (this.tw || 0) - this.player.rotation.y;
    let px = this.x, py = this.car.top + this.bob, pz = this.z; const s = this.sim.f, yaw = PI / 4 + (this.tw || 0);
    let turn = yaw; for (const f of s) {
      const dx = f.x - (f === s[0] ? this.x : this._lx), dz = f.z - (f === s[0] ? this.z : this._lz), d = Math.min(hyp(dx, dz), H * 0.86), h = Math.sqrt(H * H - d * d);
      this._lx = f.x; this._lz = f.z;
      D.set(dx, h, dz).normalize(); Q.setFromUnitVectors(UP, D); Q2.setFromAxisAngle(UP, turn -= this.twist); f.m.quaternion.copy(Q).multiply(Q2); f.m.position.set(px, py, pz);
      if (f.sqD > 0) f.sqD -= dt; else if (f.sq > 0) f.sq = Math.max(0, f.sq - dt); const q = f.sqD > 0 ? 0 : Math.sin(f.sq / 0.26 * PI) * 0.2; f.m.scale.set(1 + q * 0.6, 1 - q, 1 + q * 0.6);
      const u = f.m.material.userData.u; u.uFlash.value = Math.max(0, u.uFlash.value - dt * 5); const w = this.sim.calm ? 0 : clamp((f.t - 0.6) / 0.4, 0, 1), sh = Math.min(1, Math.max(this.hot, this.extra.star ? this.extra.left : 0)), gold = sh > 0 && w < 0.25, off = this.extra.strike && w < 0.25; u.uTint.value.set(off ? '#5d6270' : gold ? '#ffc21a' : '#ff2a1a'); u.uTintK.value = off ? 0.72 : gold ? sh * (0.5 + 0.2 * Math.sin(this.clock * 9 - f.ty)) : w * (0.6 + 0.4 * Math.sin(this.clock * 26));
      px += dx; py += h; pz += dz; f.tx = px; f.ty = py; f.tz = pz; f.cy = py - h / 2;
    }
  }
  collapse(i) {
    // Efecto en cadena: el piso que cae arrastra a los de debajo que ya estaban al límite.
    while (i > 0 && this.sim.f[i - 1].t > (this.inf ? INF.chain : 0.7)) i--;
    const total = this.n; if (this.inf && this.state === 'play' && total >= INF.from && (total - i) / total >= INF.half) return this.topple('torre');
    const cut = this.sim.cut(i), n = cut.length; if (!n) return;
    cut.forEach((f, j) => {
      f.x = f.m.position.x; f.y = f.m.position.y; f.z = f.m.position.z; const a = rnd(PI * 2);
      f.vx = clamp(f.vx, -9, 9) * 0.75 + Math.cos(a) * 1.6; f.vz = clamp(f.vz, -9, 9) * 0.75 + Math.sin(a) * 1.6; f.vy = rnd(1.5, 3.5) + j * 0.25;
      f.ax = new T.Vector3(f.vz, rnd(-2, 2), -f.vx).multiplyScalar(0.5); f.left = this.k.loose; f.age = 0; f.hpL = 1.1; f.down = false; f.bn = 0; f.done = false; f.fly = undefined; f.m.scale.set(1, 1, 1); f.m.material.userData.u.uTintK.value = 0; this.loose.push(f);
    });
    this.sim.grace = 0.12; this.drift = 0; this.stats.falls += n; audio.play('fall'); buzz([30, 30, 60]); this.shake = Math.max(this.shake, 0.3 + n * 0.05);
    if (this.state === 'dead') return;
    if (n >= 3 || (total >= 4 && n / total >= 0.4)) { this.slow(0.28, 1.15); this.zoom = 1; this.ui.shout(tr('¡SE DERRUMBA!'), 'bad'); } else { this.slow(0.5, 0.3); this.fx.num.add(n > 1 ? tr('¡{} PISOS!', n) : tr('¡UN PISO!'), this.x, this.car.top + 1.5, this.z, { c: '#ff5a48', s: 1, life: 1.1 }); }
  }

  /* ---------- Torre infinita ---------- */
  makeMark() { // aro y cartel a la altura que hay que superar
    const g = new T.Group(), ring = this.makeRing(); ring.material.uniforms.w.value = 0.13; ring.material.uniforms.a.value = 0.95; ring.scale.setScalar(2.7); const tex = canvasTex(320, 110, () => {}), s = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.renderOrder = 21; s.scale.set(4.6, 1.58, 1); s.position.set(3.4, 0, 0); g.add(ring, s); g.visible = false; g.userData = { ring, tex, s }; this.scene.add(g); return g;
  }
  startInf() {
    const { reto = 0, best = 0 } = this.inf; this.goals = [[best, 'best'], [reto, 'reto']].filter(o => o[0] > 0).sort((a, b) => a[0] - b[0]); this.setGoal();
    this.ui.banner(reto ? tr('Supera {} m', reto) : tr('Torre infinita'), tr('Si se te cae media torre, se acaba'), 'level');
  }
  // La próxima altura: tu récord, el reto de un amigo o, sin nada de eso, la siguiente marca redonda
  setGoal() {
    if (!this.inf) { this.goal = null; if (this.mark) this.mark.visible = false; return; }
    const m = this.metres; while (this.goals.length && m > this.goals[0][0]) this.goals.shift(); const [at, kind] = this.goals[0] || [(Math.floor(m / INF.step) + 1) * INF.step, 'step']; this.goal = { at, kind };
    const { tex, ring } = this.mark.userData, { x, c } = tex.userData, col = kind === 'reto' ? '#ff5ad0' : kind === 'best' ? '#ffd21f' : '#ffffff', tag = kind === 'reto' ? tr('RETO') : kind === 'best' ? tr('RÉCORD') : ''; x.clearRect(0, 0, c.width, c.height); x.lineJoin = 'round'; x.textAlign = 'left'; ring.material.uniforms.c.value.set(col);
    const txt = (s, y, size, f) => { x.font = `${size}px Bungee, "Arial Black", Impact, sans-serif`; x.strokeStyle = '#2a1a1f'; x.lineWidth = size * 0.24; x.strokeText(s, 12, y); x.fillStyle = f; x.fillText(s, 12, y); }; if (tag) txt(tag, 32, 27, '#ffffff'); txt(at + ' M', tag ? 92 : 78, 62, col); tex.needsUpdate = true;
  }
  climb() { // un piso más alto que nunca en esta partida
    const m = this.metres, g = this.goal, over = g && (g.kind === 'step' ? m >= g.at : m > g.at); if (!over) return;
    const t = this.tip(); this.ui.shout(g.kind === 'reto' ? tr('¡RETO SUPERADO!') : g.kind === 'best' ? tr('¡NUEVO RÉCORD!') : tr('¡{} METROS!', g.at), 'good'); audio.play(g.kind === 'step' ? 'wave2' : 'win'); buzz([30, 30, 60]);
    this.fx.sparks(t[0], t[1], t[2], g.kind === 'step' ? 14 : 30, '#ffe27a', 11, 0.2); this.fx.ring(this.x, this.z, 8, '#ffd21f', 0.6); this.setGoal();
  }
  // La dificultad sube con el reloj y cada peligro nuevo se anuncia
  warm() { const h = this.heat; if (h === this.lvlT) return; this.lvlT = h; const s = zoneScale(h); this.zs = { hp: s.hp, cash: 1 + 0.1 * h, dmg: INF.dmg * (1 + 0.04 * h), kick: s.kick, price: 1 }; if (h < TWIN_AT) { this.ui.banner(tr(news(h)), ''); audio.play('wave2'); } }
  poseInf(dt) {
    const s = this.sim.f, k = this.mark, y = this.car.top + this.goal.at / INF.floor * H, near = this.state === 'play' && y - this.car.top - this.n * H < 7 * H; k.visible = near;
    if (near) { k.position.set(this.x, y, this.z); k.userData.ring.scale.setScalar(2.7 + Math.sin(this.clock * 4) * 0.12); const q = (this.labelK || 1); k.userData.s.scale.set(4.6 * q, 1.58 * q, 1); k.userData.s.position.x = 2.2 + 2.1 * q; }
    // Foto para compartir: el momento más torcido con la torre en su punto más alto
    if (this.state !== 'play' || !this.n || this.n < this.stats.max) return; const p = this.photo, lean = Math.min(1, this.sim.tension); if (p && p.n === this.n && lean < p.lean + 0.04) return;
    this.photo = { n: this.n, lean, x: this.x, z: this.z, face: this.player.rotation.y, tray: this.car.tray.rotation.y, f: s.map(f => ({ k: f.k, lvl: f.lvl, p: f.m.position.clone(), q: f.m.quaternion.clone() })) };
  }
  // Fin de la Torre infinita: cae entera, hacia donde ya se inclinaba
  topple(how) {
    const s = this.sim, l = s.f[s.f.length - 1]; let dx = l ? l.x - this.x : 0, dz = l ? l.z - this.z : 0, d = hyp(dx, dz); if (d < 0.3) { dx = this.vx; dz = this.vz; d = hyp(dx, dz); } if (d < 0.3) { const a = rnd(PI * 2); dx = Math.cos(a); dz = Math.sin(a); d = 1; } dx /= d; dz /= d;
    this.stats.how = how; this.final = { win: false, value: this.value }; this.state = 'dead'; this.endT = 0; this.hp = Math.max(0, this.hp); s.whip = null; const cut = s.cut(0), n = this.fallen = cut.length; this.stats.falls += n;
    cut.forEach((f, j) => { const p = f.m.position, v = Math.min(11, 0.6 + j * 0.5); f.x = p.x; f.y = p.y; f.z = p.z; f.vx = dx * v + rnd(-0.8, 0.8); f.vz = dz * v + rnd(-0.8, 0.8); f.vy = rnd(0.5, 2.5) + j * 0.06; f.ax = new T.Vector3(f.vz, rnd(-1.5, 1.5), -f.vx).multiplyScalar(0.32); f.left = 9; f.age = 0; f.hpL = 1e9; f.down = false; f.bn = 0; f.done = false; f.fly = undefined; f.m.scale.set(1, 1, 1); f.m.material.userData.u.uTintK.value = 0; this.loose.push(f); });
    for (const f of this.incoming) this.floors3.remove(f.m); this.incoming = []; this.slow(0.3, 1.1); this.shake = 0.7; this.zoom = 0.4; buzz([60, 40, 60, 40, 200]); audio.play('fall'); audio.play('lose'); audio.music(3); this.ui.hush(); this.ui.shout(tr('¡{} METROS!', this.metres), 'end'); this.fx.smoke(this.x, 1, this.z, 12, '#ffffff', 5, 1);
  }
  slow(k, t) { this.ts = Math.min(this.ts, k); this.slowT = Math.max(this.slowT, t); }

  /* ---------- Plataformas ---------- */
  padLabel(p) {
    const price = p.msg || (p.cost ? money(p.cost) : tr('GRATIS')), ok = this.cash >= p.cost;
    if (!p.tex) { p.tex = canvasTex(320, 150, () => {}); p.spr = new T.Sprite(new T.SpriteMaterial({ map: p.tex, depthTest: false, transparent: true })); p.spr.renderOrder = 20; p.spr.scale.set(3.3, 1.55, 1); p.g.add(p.spr); }
    const { x, c } = p.tex.userData; x.clearRect(0, 0, c.width, c.height); x.textAlign = 'center'; x.lineJoin = 'round';
    const txt = (s, y, size, col, lw) => { x.font = `${size}px Bungee, "Arial Black", Impact, sans-serif`; const w = x.measureText(s).width; if (w > 296) x.font = `${size * 296 / w}px Bungee, "Arial Black", Impact, sans-serif`; x.strokeStyle = '#2a1a1f'; x.lineWidth = lw; x.strokeText(s, 160, y); x.fillStyle = col; x.fillText(s, 160, y); };
    const co = p.duo = p.up ? undefined : this.match(p.k), nm = shortName(p.k).toUpperCase(); txt(p.up ? tr('SUBE {}', nm) : co ? tr('COMBO {}', nm) : nm, 44, 34, co ? co.color : '#ffffff', 10); txt(price, 118, 66, ok ? '#7dff8a' : p.msg ? '#ffffff' : '#ffd21f', 15);
    p.tex.needsUpdate = true; p.ok = ok; p.shown = p.cost;
  }
  addPad(k, up, x, z) {
    const g = new T.Group(), col = up ? '#4dff7a' : FLOORS[k].color, ring = this.makeRing(); ring.scale.setScalar(1.55); ring.position.y = 0.06; ring.material.uniforms.c.value.set(col); ring.material.uniforms.w.value = 0.16; g.add(ring);
    const beam = new T.Mesh(new T.CylinderGeometry(1.45, 1.45, 3.4, 28, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(col) }, a: { value: 0.4 } }, vertexShader: 'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float a;varying float h;void main(){float q=1.-h;gl_FragColor=vec4(c*q*q*a,1.);}' })); beam.position.y = 1.7; g.add(beam);
    const lvl = up ? Math.min(MAX_LVL, up.lvl + 1) : 1, m = mesh(floorGeo(k, lvl)); this.roof(m, k); m.scale.setScalar(0.72); m.position.y = 0.55; g.add(m);
    g.position.set(x, 0, z); this.scene.add(g); const p = { k, up: !!up, g, ring, beam, m, x, z, t: 0, cost: this.price(k, !!up), arm: false }; this.padLabel(p); this.pads.push(p); return p;
  }
  removePad(p) { this.scene.remove(p.g); p.tex?.dispose(); p.spr?.material.dispose(); p.ring.geometry.dispose(); p.ring.material.dispose(); p.beam.geometry.dispose(); p.beam.material.dispose(); p.m.material.dispose(); }
  spot(min, max) { for (let i = 0; i < 60; i++) { const a = rnd(PI * 2), d = rnd(min, max) * (1 - i / 200), x = this.x + Math.cos(a) * d, z = this.z + Math.sin(a) * d; if (hyp(x, z) < R - 3.5 && this.world.clear(x, z, 2.2) && this.pads.every(p => hyp(p.x - x, p.z - z) > 6)) return [x, z]; } return null; }
  newPad() {
    const nB = this.pads.filter(p => !p.up).length, nU = this.pads.filter(p => p.up).length, room = this.load < this.cap;
    const ups = this.sim.f.filter(f => f.lvl < MAX_LVL && !this.pads.some(p => p.up && p.k === f.k)), s = this.spot(7, 14); if (!s) return;
    if (!this.inf && ups.length && (nU < (room ? 1 : 3)) && (nB >= 1 || !room)) { const f = pick(ups); this.addPad(f.k, f, ...s); return; }
    if (!room || nB >= (this.inf ? 4 : 3)) return;
    const have = k => this.sim.f.filter(f => f.k === k).length;
    let tot = 0; const opt = Object.keys(FLOORS).filter(k => this.inf || !FLOORS[k].unlock || this.save.d.biz.includes(k)).map(k => { let w = FLOORS[k].w; if (this.pads.some(p => p.k === k && !p.up)) w *= 0.12; if (!have(k) && this.n >= 2) w *= 1.8; if (k === 'bank' && this.n < 3) w = 0; if (k === 'cafe' && this.n < 2) w *= 3; if (this.match(k)) w *= 1.6; tot += w; return [k, w]; });
    let r = rnd(tot); for (const [k, w] of opt) if ((r -= w) <= 0) { this.addPad(k, false, ...s); return; }
  }
  updatePads(dt) {
    if (this.state === 'play') { this.padT -= dt; if (this.pads.length < 4 && this.padT <= 0) { this.newPad(); this.padT = this.extra.off < 1 ? 0.3 : 1.6; } }
    for (const p of this.pads) {
      p.t += dt; const d = hyp(p.x - this.x, p.z - this.z), u = p.ring.material.uniforms, pop = Math.min(1, p.t * 3.2), sc = pop < 1 ? pop * (2 - pop) * 1.08 : 1; p.g.scale.setScalar(sc);
      if (p.msg && (p.msgT -= dt) <= 0) { p.msg = null; this.padLabel(p); }
      p.cost = this.price(p.k, p.up); const ok = this.cash >= p.cost; if (ok !== p.ok || p.cost !== p.shown || (!p.up && this.match(p.k) !== p.duo)) this.padLabel(p);
      u.k.value = p.cost ? clamp(this.cash / p.cost, 0, 1) : 1; u.f.value = ok ? 0.55 + 0.35 * Math.sin(this.clock * 7) : 0.12; p.beam.material.uniforms.a.value = ok ? 0.75 : 0.22; p.m.rotation.y += dt * (ok ? 2.4 : 0.8); p.m.position.y = 0.55 + Math.sin(this.clock * 3 + p.x) * 0.1; { const q = this.labelK || 1; p.spr.scale.set(3.3 * q, 1.55 * q, 1); p.spr.position.y = 2.3 + 0.75 * q + (ok ? Math.sin(this.clock * 7) * 0.08 : 0); }
      if (d < 1.65 && this.state === 'play') {
        if (ok) this.buy(p); else if (!p.arm) { p.arm = true; audio.play('deny'); p.msg = tr('FALTAN {}', money(Math.ceil(p.cost - this.cash))); p.msgT = 1.3; this.padLabel(p); }
      } else if (d > 2.4) p.arm = false;
      if (p.t > 26 && d > 9 && !ok) p.dead = true;
      if (p.up && !this.sim.f.some(f => f.k === p.k && f.lvl < MAX_LVL)) p.dead = true;
      if (!p.up && this.load >= this.cap) p.dead = true;
      if (this.state !== 'play') p.dead = true;
    }
    this.pads = this.pads.filter(p => { if (p.dead) this.removePad(p); return !p.dead; });
  }
  buy(p) {
    const v = p.cost || this.price(p.k, p.up, true); this.cash -= p.cost; p.dead = true; this.fx.ring(p.x, p.z, 3.4, p.up ? '#4dff7a' : FLOORS[p.k].color, 0.5); this.fx.sparks(p.x, 0.4, p.z, 14, '#fff3a6', 7); buzz(18);
    if (p.up) { const f = this.sim.f.filter(f => f.k === p.k && f.lvl < MAX_LVL).sort((a, b) => b.lvl - a.lvl)[0]; if (!f) return; this.lift(f, v); audio.play('buy', 2); const t = this.tip(); this.fx.num.add(tr('{} NIVEL {}', shortName(f.k), f.lvl), t[0], t[1] + 0.9, t[2], { c: '#7dff8a', s: 0.85, life: 1.3, up: 0.6 }); }
    else { this.dropFloor(p.k, 1, v); audio.play('buy'); }
    this.padT = Math.min(this.padT, 0.9);
  }
  lift(f, v) { f.lvl++; f.value += v; setGeo(f.m, floorGeo(f.k, f.lvl)); f.m.material.userData.u.uFlash.value = 1; f.sq = 0.26; }

  /* ---------- Enemigos ---------- */
  spawn(k, x, z) {
    if (x === undefined) { for (let i = 0; i < 12; i++) { const a = rnd(PI * 2); x = Math.cos(a) * (R + 2.2); z = Math.sin(a) * (R + 2.2); if (hyp(x - this.x, z - this.z) > 10) break; } }
    const c = ENEMIES[k], w = 0.85 + Math.max(0, this.wave) * 0.11, e = { k, c, x, z, y: 0, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, hp: c.hp * this.zs.hp * w, r: c.r, s: c.scale * rnd(0.94, 1.06), hit: 0, atk: rnd(0.5, 1.5), st: 0, tt: 0, slow: 0, stun: 0, fl: 0, ph: rnd(6), a: 0, spd: c.spd * rnd(0.88, 1.12), off: rnd(-1, 1), pop: 0 }; e.spd *= this.k.foe;
    if (this.heat >= ELITE_AT && !c.big && !c.thief && Math.random() < 0.08) { e.gold = true; e.hp *= 3; e.s *= 1.25; }
    this.enemies.push(e); return e;
  }
  spawnBoss() {
    const z = this.zone, L = LANDS[this.land || 0], ids = this.land ? L.boss : z >= TWIN_AT ? [z % 3, (z + 1) % 3] : [z % 3], twin = ids.length > 1, lap = Math.floor(z / 3), a0 = Math.atan2(-this.z, -this.x);
    ids.forEach((id, i) => {
      const c = BOSS[id], hp = c.hp * this.zs.hp / zoneScale(Math.min(id, 3)).hp * (twin ? 0.42 : 1) * this.k.boss, a = a0 + (twin ? (i ? 0.45 : -0.45) : 0);
      const b = { k: 'boss' + id, c: { ...c, big: true, dmg: c.dmg * (twin ? 0.75 : 1), moves: lap && id < 3 ? [...c.moves, 'rain'] : c.moves }, boss: true, x: Math.cos(a) * 15, z: Math.sin(a) * 15, y: 16 + i * 7, vy: 0, vx: 0, vz: 0, kx: 0, kz: 0, hp, max: hp, r: c.r, s: c.scale, hit: 0, atk: 2.2 + i * 1.1, st: 0, tt: 0, slow: 0, stun: 0, fl: 0, ph: 0, a: PI, spd: c.spd * this.k.foe, off: 0, pop: 1, mv: i, land: false, slack: twin ? 0.65 : 1 };   // slack: cuando son dos, cada uno ataca más despacio
      this.bosses.push(b); this.enemies.push(b);
    });
    const name = tr(twin ? '¡Jefes a pares!' : BOSSES[ids[0]]); this.ui.banner(name, twin ? tr('{} y {}', ...ids.map(i => tr(BOSSES[i]))) : tr(SAYS[ids[0]]), 'boss'); this.ui.boss(true, name.replace(/[¡!]/g, '')); audio.play('boss'); audio.music(2); buzz([60, 40, 60]);
  }
  damage(e, dmg, o = {}) {
    if (e.dead || e.hid || (e.boss && !e.land) || (e.on && !o.whip)) return;
    let crit = false; if (o.sure || (o.crit && Math.random() < this.crit)) { dmg *= 2.2; crit = true; }
    e.hp -= dmg; if (!e.c.big) e.fl = 1; else if (!(e.flT > this.clock)) { e.fl = 0.75; e.flT = this.clock + 0.3; } const big = e.c.big, kr = e.boss ? 0.06 : big ? 0.3 : 1; if (o.k) { e.kx += o.dx * o.k * kr; e.kz += o.dz * o.k * kr; }
    if (o.slow) e.slow = Math.max(e.slow, o.slow); if (o.stun) e.stun = Math.max(e.stun, o.stun * (e.boss ? 0.15 : 1));
    if (crit) { this.fx.num.add(tr('¡{}!', Math.round(dmg)), e.x, 1.8 * e.s, e.z, { c: '#ff5ad0', s: o.whip && big ? 1.5 : 0.95, life: o.whip ? 1 : 0.7 }); } else if (big && o.whip) this.fx.num.add(Math.round(dmg), e.x, 1.9 * e.s, e.z, { c: '#ffd21f', s: 1.3, life: 1 }); else if (big && dmg > 8) this.fx.num.add(Math.round(dmg), e.x + rnd(-0.6, 0.6), 1.9 * e.s, e.z, { c: '#ffffff', s: 0.5, life: 0.5, pop: 0.4 });
    if (e.hp <= 0) this.kill(e, o);
  }
  kill(e, o) {
    e.dead = true; plain(e); this.stats.kills++; const n = hyp(o.dx || 0, o.dz || 0) || 1, k = Math.max(7, o.k || 7); e.vx = (o.dx || rnd(-1, 1)) / n * k * rnd(0.8, 1.2); e.vz = (o.dz || rnd(-1, 1)) / n * k * rnd(0.8, 1.2); e.vy = rnd(7, 11); e.sp = rnd(8, 16) * pick([-1, 1]); e.tt = 0;
    if (e.mk) e.mk.t = e.mk.life; audio.play('kill'); this.fx.sparks(e.x, 1, e.z, e.gold ? 14 : 5, '#fff3a6', 7); let val = e.c.cash * (e.boss ? 1 + 0.4 * this.zone : this.zs.cash) * (1 + Math.max(0, this.wave) * 0.06) * this.k.cash;
    if (e.boss) return this.bossDown(e, val); if (this.extra.dark) val *= 2;
    if (e.run) return e.prize && this.drop(e.x, e.z, 'bill', 2, e.prize);
    if (e.prize) { this.drop(e.x, e.z, 'box', 4, e.prize * 0.4); this.drop(e.x, e.z, 'bill', 16, e.prize * 0.6); this.fx.boom(e.x, 0.6, e.z, 3.6, '#ffd21f'); this.shake = Math.max(this.shake, 0.45); this.stop = 0.07; audio.play('boom'); audio.play('buy', 2); buzz([40, 30, 80]); return this.ui.shout(tr('¡BOTÍN!'), 'good'); }
    if (e.gold) val *= 4; if (e.loot) { val += e.loot * 1.25; this.fx.num.add(tr('¡RECUPERADO!'), e.x, 2, e.z, { c: '#7dff8a', s: 0.75 }); }
    if (e.c.big) { this.drop(e.x, e.z, 'box', 2, val * 0.7); this.drop(e.x, e.z, 'bill', 5, val * 0.3); this.shake = Math.max(this.shake, 0.25); this.fx.boom(e.x, 0.3, e.z, 2, '#ffffff'); this.stop = 0.05; }
    else if (e.gold || e.loot) this.drop(e.x, e.z, 'bill', 6, val); else if (Math.random() < 0.14) this.drop(e.x, e.z, 'box', 1, val * 2.2); else this.drop(e.x, e.z, 'bill', val > 9 ? 2 : 1, val);
  }
  drop(x, z, kind, n, val) { for (let i = 0; i < n; i++) { if (this.picks.length > 160) { this.cash += val / n; continue; } const a = rnd(PI * 2), v = rnd(1.5, 4.2); this.picks.push({ kind, v: val / n, x, y: 0.8, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(5, 8), t: 0, ry: rnd(6), fly: 0 }); } }
  bossDown(e, val) {
    this.drop(e.x, e.z, 'bill', 22, val * 0.6); this.drop(e.x, e.z, 'box', 6, val * 0.4); buzz([80, 50, 120]);
    if (!this.boss) return this.party.start(e);
    this.slow(0.3, 0.7); this.shake = 0.6; e.vy = 12; this.fx.boom(e.x, 1, e.z, 4, '#ffd21f'); audio.play('boom'); this.ui.shout(tr('¡UNO MENOS!'), 'good');
  }
  blast(x, z, foe) { // explosión de una bomba con patas: también se lleva por delante a los suyos
    this.fx.boom(x, 0.4, z, 3, '#ff7a1a'); this.fx.sparks(x, 0.6, z, 14, '#ffd21f', 9, 0.18); audio.play('boom'); this.shake = Math.max(this.shake, 0.25); this.aoe(x, z, 2.9, 55 * this.zs.hp, { k: 11 });
    const dx = this.x - x, dz = this.z - z; if (foe && hyp(dx, dz) < 3.1) this.hurt(foe.dmg, dx, dz, foe.kick, 0.4, true);
  }
  hurt(dmg, dx, dz, kick, at, big) {
    if (this.state !== 'play' || (this.inv > 0 && !big) || this.extra.star) return; const d = hyp(dx, dz) || 1; this.hp -= dmg * this.zs.dmg; this.inv = 0.4; this.lastHurt = this.clock; this.hurtF = 1; this.sim.kick(dx / d, dz / d, kick * this.zs.kick, at); audio.play('hurt'); this.fx.burst(this.x, 1.4, this.z, big ? 10 : 4, ['#ff3b30', '#ffffff'], 5, 0.16); this.shake = Math.max(this.shake, big ? 0.5 : 0.16); buzz(big ? 70 : 25); this.ui.hurt(big);
    if (big) { const q = Math.min(1, this.sim.guard); this.vx += dx / d * 9 * q; this.vz += dz / d * 9 * q; this.stun = 0.22 * q; if (q < 1 && this.n > 1) { this.fx.num.add(tr('¡NI SE MUEVE!'), this.x, this.car.top + 0.4, this.z, { c: '#ffffff', s: 0.85, life: 0.9 }); this.fx.ring(this.x, this.z, 2.6, '#ffffff', 0.35); } this.stop = 0.06; if (this.k.slip && this.n > 1 && this.hp > 0) this.collapse(this.n - 1); }
    if (this.hp <= 0) this.die();
  }
  die() { if (this.inf) return this.topple('vida'); this.hp = 0; this.final = { win: false, value: this.value }; this.stats.how = this.t - this.tripAt < 3 ? 'piedra' : this.boss ? 'jefe' : ''; this.state = 'dead'; this.endT = 0; this.slow(0.25, 1.9); this.zoom = 1; this.sim.whip = null; if (this.n) this.collapse(0); for (const f of this.incoming) { this.floors3.remove(f.m); } this.incoming = []; this.ui.boss(false); this.ui.shout(tr('¡EN BANCARROTA!'), 'bad'); audio.play('lose'); audio.music(3); this.fx.smoke(this.x, 1, this.z, 12, '#ffffff', 5, 1); }

  updateEnemies(dt) {
    const L = this.enemies, px = this.x, pz = this.z;
    for (const e of L) {
      e.fl = Math.max(0, e.fl - dt * 7); e.hit -= dt; e.pop = Math.min(1, e.pop + dt * 4);
      if (e.dead) { e.tt += dt; e.vy -= 26 * dt; e.x += e.vx * dt; e.z += e.vz * dt; e.y += e.vy * dt; if (e.y < -0.2 && e.tt > 0.2) { e.gone = true; if (e.c.bomb && this.state === 'play') this.blast(e.x, e.z); this.fx.smoke(e.x, 0.3, e.z, e.boss ? 14 : 3, '#ffffff', e.boss ? 6 : 2.4, e.boss ? 1.6 : 0.6); audio.play('thud', 0.7); if (e.boss) this.shake = 0.7; } continue; }
      if (e.boss) { this.updateBoss(e, dt); continue; }
      if (e.on) { this.ride(e, dt); continue; }
      e.slow -= dt; e.stun -= dt; const kd = Math.exp(-6 * dt); e.x += e.kx * dt; e.z += e.kz * dt; e.kx *= kd; e.kz *= kd;
      if (e.stun > 0 || this.state === 'dead' || this.state === 'won') { e.amp = 0; e.y = Math.max(0, e.y - 6 * dt); this.bound(e); continue; }
      // objetivo: el jugador, o un piso caído que tenga más cerca
      let tx = px, tz = pz, tl = null; const dp = hyp(px - e.x, pz - e.z); if (this.loose.length && !e.c.ranged && !e.c.bomb && !e.c.thief) { let bd = 9; for (const f of this.loose) if (f.down) { const d = hyp(f.x - e.x, f.z - e.z); if (d < bd && d < dp + 2) { bd = d; tl = f; } } if (tl) { tx = tl.x; tz = tl.z; } }
      let dx = tx - e.x, dz = tz - e.z; const d = hyp(dx, dz) || 1; dx /= d; dz /= d; const sp = e.spd * (e.slow > 0 ? 0.45 : 1); let mx = dx, mz = dz, mv = 1;
      e.atk -= dt; const c = e.c, act = !e.run && ACT[e.k]; A.look = c.ranged;
      if (act) { A.dx = dx; A.dz = dz; A.d = d; A.dp = dp; A.mx = mx; A.mz = mz; A.mv = mv; if (act(this, e, dt, A)) continue; mx = A.mx; mz = A.mz; mv = A.mv; }
      else if (e.run) { // la manada: todo recto hasta salir por el otro lado
        const ex = e.ex - e.x, ez = e.ez - e.z, l = hyp(ex, ez) || 1; mx = ex / l; mz = ez / l; e.tt += dt; if (Math.random() < dt * 4) this.fx.smoke(e.x, 0.2, e.z, 1, '#ffffff', 1, 0.45); if (e.tt > 1.5 && hyp(e.x, e.z) > R + 1.4) { e.dead = e.gone = true; continue; }
      } else if (c.van) { // cruza la plaza sin pararse y se lleva por delante a quien pille
        const ex = e.ex - e.x, ez = e.ez - e.z, l = hyp(ex, ez) || 1; mx = ex / l; mz = ez / l; e.tt += dt; if (Math.random() < dt * 9) this.fx.smoke(e.x - mx, 0.25, e.z - mz, 1, '#ffffff', 1, 0.6); if (e.tt > 1.5 && hyp(e.x, e.z) > R + 1.4) { e.dead = e.gone = true; this.fx.smoke(e.x, 0.8, e.z, 8, '#ffffff', 3, 0.9); this.fx.num.add(tr('¡SE ESCAPA!'), e.x, 2.4, e.z, { c: '#ff5a48', s: 0.8, life: 1.3 }); continue; }
        if (dp < e.r + 0.8 && this.state === 'play' && !(this.clock < e.hit2)) { e.hit2 = this.clock + 1.2; this.hurt(c.dmg, px - e.x, pz - e.z, c.kick, 0.4, true); }
      } else if (c.ranged) {
        if (d < 5.5) { mx = -dx; mz = -dz; mv = 0.8; } else if (d < 9) { mx = -dz * Math.sign(e.off); mz = dx * Math.sign(e.off); mv = 0.45; }
        if (e.atk < 0 && d < 11) { e.atk = rnd(2.4, 3.4); e.st = 0.35; } if (e.st > 0) { mv = 0; e.st -= dt; if (e.st <= 0) this.ticket(e.x, 1.2, e.z, Math.atan2(px + this.vx * 0.35 - e.x, pz + this.vz * 0.35 - e.z), c); }
      } else if (c.big) {
        if (e.st === 0 && !tl && d < 8 && e.atk < 0) { e.st = 1; e.tt = 0.75; e.a = Math.atan2(dx, dz); e.cx = dx; e.cz = dz; this.fx.lane(e.x, e.z, e.a, 8.5, 2.1, 0.75); audio.play('charge'); }
        if (e.st === 1) { mv = 0; e.tt -= dt; e.fl = Math.max(e.fl, 0.35 + 0.35 * Math.sin(this.clock * 40)); if (e.tt <= 0) { e.st = 2; e.tt = 0.72; } }
        else if (e.st === 2) { mv = 0; e.tt -= dt; e.x += e.cx * 12 * dt; e.z += e.cz * 12 * dt; if (Math.random() < dt * 30) this.fx.smoke(e.x, 0.2, e.z, 1, '#ffffff', 1, 0.6); if (e.tt <= 0) { e.st = 0; e.atk = rnd(2.2, 3.4); e.stun = 0.5; } }
      } else if (c.bomb) { // se acerca, enciende la mecha y estalla
        if (e.st === 0 && dp < 2.7) { e.st = 1; e.tt = 0.95; e.mk = this.fx.mark(e.x, e.z, 3, 0.95); audio.play('fuse'); }
        if (e.st === 1) { mv = 0; e.tt -= dt; e.fl = Math.max(e.fl, 0.4 + 0.4 * Math.sin(this.clock * 46)); if (e.tt <= 0) { e.dead = e.gone = true; this.blast(e.x, e.z, c); continue; } }
      } else if (c.thief) { // roba al tocarte y huye hacia el borde
        if (e.st === 0 && dp < e.r + 0.9) { e.st = 1; e.loot = Math.min(this.cash, Math.max(6, this.cash * 0.18)); this.cash -= e.loot; audio.play('deny'); buzz(30); this.fx.num.add(tr('ROBADO -{}', '$' + Math.round(e.loot)), this.x, 2.8, this.z, { c: '#ff5a48', s: 0.8, life: 1.2 }); }
        if (e.st === 1) { const er = hyp(e.x, e.z) || 1; mx = e.x / er - dx * 0.8; mz = e.z / er - dz * 0.8; const l = hyp(mx, mz) || 1; mx /= l; mz /= l; mv = 1.02; e.tt -= dt; if (e.tt <= 0) { e.tt = 0.45; this.fx.num.add('$', e.x, 2.1, e.z, { c: '#7dff8a', s: 0.8, life: 0.5 }); } if (er > R + 1.2) { e.dead = e.gone = true; this.fx.smoke(e.x, 0.6, e.z, 6); this.fx.num.add(tr('¡SE ESCAPA!'), e.x, 2, e.z, { c: '#ff5a48', s: 0.7 }); continue; } }
      } else if (c.climb && dp < 1.6 && this.state === 'play' && this.n > 1 && this.enemies.filter(o => o.on).length < 4) { this.mount(e, rnd(4.5, 6), rnd(0.35, 1)); continue; }
      else if (c.hop) { e.tt -= dt; if (e.y <= 0 && e.tt <= 0) { e.vy = 7.5; e.tt = 0.95; } mv = e.y > 0 || e.vy > 0 ? 1.35 : 0; e.vy -= 20 * dt; e.y = Math.max(0, e.y + e.vy * dt); if (e.y <= 0 && e.vy < -4) { e.vy = 0; this.fx.ring(e.x, e.z, 1.2, '#ffffff', 0.25); } }
      else { mx += -dz * e.off * 0.35; mz += dx * e.off * 0.35; }
      if (e.run || (mv && !(tl && d < 0.9) && !(d < 0.75 && !e.loot))) { e.x += mx * sp * mv * dt; e.z += mz * sp * mv * dt; }
      e.amp = mv ? 0.75 : 0.1; e.ph += sp * mv * dt * 3.6; if (e.st !== 2 && e.st !== 1 || !c.big || c.van) e.a = angDamp(e.a, Math.atan2(A.look ? dx : mx, A.look ? dz : mz), 10, dt);
      // contacto con el jugador
      if (dp < e.r + 0.75 && this.state === 'play' && !c.bomb && !c.thief && !c.van && c.kick && !e.hid) { const charge = c.big && e.st === 2; if (charge || e.hit2 === undefined || this.clock > e.hit2) { e.hit2 = this.clock + (e.run ? 9 : 1); if (charge) { e.st = 0; e.atk = 3; e.stun = 0.7; } this.hurt(charge ? c.dmg : c.dmg * (c.big ? 0.6 : 1), px - e.x, pz - e.z, charge ? c.kick : c.kick * (c.big ? 0.5 : 1), charge ? 0.45 : rnd(0.5, 0.9), charge); } }
      this.bound(e);
    }
    // separación entre enemigos
    for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.dead || a.on || a.hid) continue; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (b.dead || b.on || b.hid) continue; const dx = b.x - a.x, m = a.r + b.r; if (dx > m || dx < -m) continue; const dz = b.z - a.z; if (dz > m || dz < -m) continue; const q = dx * dx + dz * dz; if (q < m * m && q > 1e-6) { const d = Math.sqrt(q), o = (m - d) / d * 0.5, wa = a.c.big ? 0.15 : b.c.big ? 1.85 : 1; a.x -= dx * o * wa; a.z -= dz * o * wa; b.x += dx * o * (2 - wa); b.z += dz * o * (2 - wa); } } }
    // aura de golpeo y embestida
    if (this.state === 'play') {
      const v = hyp(this.vx, this.vz), ram = v > this.maxV * 0.62;
      for (const e of L) { if (e.dead || e.on || e.hid || e.hit > 0) continue; const dx = e.x - px, dz = e.z - pz, d = hyp(dx, dz); if (d > PLAYER.aura + e.r * 0.6) continue; e.hit = PLAYER.hitEvery; const f = ram && dx * this.vx + dz * this.vz > 0; this.damage(e, this.extra.star ? e.c.big ? PLAYER.auraDmg * this.k.power * 12 : 1e9 : PLAYER.auraDmg * this.k.power * (f ? PLAYER.ramMul : 1), { dx: dx / d + (f ? this.vx / v : 0), dz: dz / d + (f ? this.vz / v : 0), k: this.extra.star ? 19 : f ? 11 : 6.5, crit: !this.extra.star }); this.fx.sparks(e.x - dx / d * 0.4, 1, e.z - dz / d * 0.4, 3, '#ffffff', 6); audio.play('hit', rnd(0.85, 1.2)); this.swipe = 1; }
    }
    this.enemies = L.filter(e => !e.gone);
  }
  /* Monos y gorila: se suben a la torre y la zarandean. Fuera de ella solo los echa un giro o un latigazo */
  mount(e, secs, up) { if (e.boss) this.spin = 0; e.on = true; e.lv = 0; e.up = up; e.tt = secs; e.w = Math.atan2(e.z - this.z, e.x - this.x); e.atk = e.boss ? 0.7 : 0.9; e.st = 0; audio.play('charge'); if (!e.boss && this.clock > (this.tipT || 0)) { this.tipT = this.clock + 2.2; const t = this.tip(); this.fx.num.add(tr('¡GIRA!'), t[0], t[1] + 1, t[2], { c: '#ffd21f', s: 1.25, life: 1.3 }); } }
  ride(e, dt) {
    const f = this.sim.f, n = f.length; if (!n || this.state !== 'play') { e.on = false; e.stun = 1.2; e.vy = 0; return; }
    e.lv = Math.min((n - 1) * e.up, e.lv + dt * 7); const o = f[Math.min(n - 1, Math.round(e.lv))], r = e.boss ? 1.75 : 1.02; e.w += dt * (e.boss ? 1.3 : 0.8); e.x = o.tx + Math.cos(e.w) * r; e.z = o.tz + Math.sin(e.w) * r; e.y = Math.max(0, o.ty - (e.boss ? 1.9 : 1.1)); e.a = Math.atan2(o.tx - e.x, o.tz - e.z); e.ph += dt * 17; e.amp = 1.1; e.stun = Math.min(e.stun, 0);
    e.atk -= dt; if (e.atk <= 0) { e.atk = e.boss ? 0.62 : 0.85; const s = Math.sin(this.clock * 3 + e.off * 9) > 0 ? 1 : -1; this.sim.kick(-Math.sin(e.w) * s, Math.cos(e.w) * s, (e.boss ? 6.5 : e.c.kick) * this.zs.kick, n > 1 ? clamp(e.lv / (n - 1), 0.3, 1) : 1); audio.play('creak', 0.8); if (e.boss) { this.shake = Math.max(this.shake, 0.25); this.fx.smoke(e.x, e.y + 1, e.z, 2, '#ffffff', 2, 0.6); } }
    if (Math.abs(this.spin) > (e.boss ? 4.4 : 2.5) || this.sim.whip) return this.fling(e); e.tt -= dt; if (e.tt > 0) return; e.on = false;
    if (e.boss) { e.atk = 2; e.vy = 0; if (n > 2) this.collapse(n - 2); this.shake = 0.7; audio.play('crash'); } else e.stun = 1.6;
  }
  fling(e) { // sale despedido hacia fuera
    e.on = false; const c = Math.cos(e.w), s = Math.sin(e.w); this.fx.sparks(e.x, e.y + 0.6, e.z, 12, '#ffd21f', 9, 0.18); audio.play('whip');
    if (!e.boss) { this.fx.num.add(tr('¡FUERA!'), e.x, e.y + 1.4, e.z, { c: '#7dff8a', s: 0.85, life: 0.9 }); e.hp = 0; return this.kill(e, { dx: c, dz: s, k: 14 }); }
    e.x = this.x + c * 5.5; e.z = this.z + s * 5.5; this.bound(e); e.st = 0; e.atk = 1.6; e.vy = 0; e.stun = 2.8; this.shake = 0.6; this.slow(0.4, 0.35); buzz([30, 30, 90]); this.ui.shout(tr('¡FUERA!'), 'good'); this.damage(e, e.max * 0.05, { dx: c, dz: s, k: 9, whip: true });
  }
  bound(e) { const d = hyp(e.x, e.z), m = R + 2.5; if (d > m) { e.x *= m / d; e.z *= m / d; } this.world.collide(e, e.r); }
  ticket(x, y, z, a, c, sp = 8.5) { this.shots.push({ kind: 'ticket', foe: c, x, y, z, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, t: 0, a }); audio.play('shot'); }

  sight(dx, dz, d, rage) { A.dx = dx; A.dz = dz; A.d = d; A.rage = rage; return A; }
  updateBoss(e, dt) {
    const c = e.c, dx = this.x - e.x, dz = this.z - e.z, d = hyp(dx, dz) || 1, rage = e.hp < e.max * 0.4 || this.t > BOSS_AT + 75, sp = rage ? 1.35 : 1;
    e.slow -= dt; e.stun -= dt; e.ph += dt * 9 * sp; e.x += e.kx * dt; e.z += e.kz * dt; e.kx *= Math.exp(-6 * dt); e.kz *= Math.exp(-6 * dt);
    if (!e.land) { if (!e.wn) { e.wn = 1; this.fx.mark(e.x, e.z, 4, 1.0); } e.vy -= 34 * dt; e.y += e.vy * dt; if (e.y <= 0) { e.y = 0; e.land = true; this.shake = 0.9; this.fx.boom(e.x, 0.2, e.z, 4, '#ffffff'); audio.play('crash'); if (d < 4) this.hurt(10, dx, dz, 8, 0.6, true); } return; }
    if (e.on) { this.ride(e, dt); return; } if (e.y > 0 && e.st !== 1) { e.vy -= 30 * dt; e.y = Math.max(0, e.y + e.vy * dt); if (!e.y) { this.shake = Math.max(this.shake, 0.4); this.fx.boom(e.x, 0.2, e.z, 3, '#ffffff'); audio.play('thud'); } }
    if (this.state !== 'play' || e.stun > 0) { e.amp = 0; return; }
    if (e.st === 0) { // acercarse
      if (d > e.r + 0.6) { const v = e.spd * sp * (e.slow > 0 ? 0.75 : 1); e.x += dx / d * v * dt; e.z += dz / d * v * dt; } e.amp = 0.7; e.a = angDamp(e.a, Math.atan2(dx, dz), 7, dt); e.atk -= dt * sp * e.slack;
      if (e.atk <= 0) { let m = c.moves[e.mv++ % c.moves.length]; if (m === 'hang' && this.n < 3) m = 'slam'; const M = MOVES[m], o = this.sight(dx, dz, d, rage); e.m = m; e.st = 1; e.tt = M ? M.wind : m === 'charge' ? 0.85 : m === 'slam' ? 0.95 : m === 'hang' ? 0.8 : 0.6; if (m === 'hang') { e.sx = e.x; e.sz = e.z; e.T = e.tt; this.ui.shout(tr('¡GIRA Y TÍRALO!'), 'bad'); } if (M?.say) this.ui.shout(tr(M.say), 'bad'); M?.start?.(this, e, o); if (m === 'rain') for (let i = 0; i < (rage ? 6 : 4); i++) this.hazards.dropSafe(this.x + this.vx * 0.5 + (i ? rnd(-6, 6) : 0), this.z + this.vz * 0.5 + (i ? rnd(-6, 6) : 0)); if (m === 'charge') { e.cx = dx / d; e.cz = dz / d; e.a = Math.atan2(dx, dz); this.fx.lane(e.x, e.z, e.a, 13, 3.6, e.tt); } if (m === 'slam') { e.sx = e.x; e.sz = e.z; const l = Math.min(d, 9); e.ex = e.x + dx / d * l; e.ez = e.z + dz / d * l; e.T = e.tt; this.fx.mark(e.ex, e.ez, 4.4, e.tt); } audio.play('charge'); }
    } else if (e.st === 1) { e.tt -= dt; e.amp = 0.15; e.fl = Math.max(e.fl, 0.3 + 0.3 * Math.sin(this.clock * 40));
      if (e.m === 'slam') { const q = 1 - Math.max(0, e.tt) / e.T; e.x = lerp(e.sx, e.ex, q); e.z = lerp(e.sz, e.ez, q); e.y = Math.sin(q * PI) * 6; }
      if (e.m === 'hang') { const q = 1 - Math.max(0, e.tt) / e.T; e.x = lerp(e.sx, this.x + (e.sx - this.x) * 0.1, q); e.z = lerp(e.sz, this.z + (e.sz - this.z) * 0.1, q); e.y = q * Math.max(0, this.n * 0.95 - 1) + Math.sin(q * PI) * 3.5; e.a = Math.atan2(dx, dz); }   // salta a la torre
      if (e.tt <= 0) { if (e.m === 'charge') { e.st = 2; e.tt = 0.85; }
        else { if (e.m === 'slam') { e.y = 0; this.shake = 0.7; this.fx.boom(e.x, 0.2, e.z, 4.4, '#ffb01f'); audio.play('crash'); const q = hyp(this.x - e.x, this.z - e.z); if (q < 4.6) this.hurt(c.dmg, this.x - e.x, this.z - e.z, c.kick, 0.4, true); }
          if (e.m === 'fan') { const a = Math.atan2(dx, dz), n = rage ? 7 : 5; for (let i = 0; i < n; i++) this.ticket(e.x, 1.6, e.z, a + (i - (n - 1) / 2) * 0.27, { dmg: 7, kick: 6 }, 8.5); }
          if (e.m === 'hang') { if (this.n > 1) { this.mount(e, rage ? 2.9 : 3.5, 1); e.lv = this.n - 1; return; } e.y = 0; }
          if (e.m === 'pets') this.wild.pets(e, rage); const M = MOVES[e.m]; M?.go?.(this, e, this.sight(dx, dz, d, rage)); if (M?.run) { e.st = 3; return; }
          if (e.m === 'call') for (let i = 0; i < (rage ? 6 : 4); i++) { const a = i / 5 * PI * 2; const s = this.spawn(this.zone > 2 && i % 3 === 0 ? 'bomb' : e.k === 'boss2' ? 'case' : 'gang', e.x + Math.cos(a) * 2.5, e.z + Math.sin(a) * 2.5); this.fx.smoke(s.x, 0.5, s.z, 3); }
          e.st = 0; e.atk = rnd(1.6, 2.4); } }
    } else if (e.st === 3) { if (MOVES[e.m].run(this, e, dt, this.sight(dx, dz, d, rage))) { e.st = 0; e.atk = rnd(1.8, 2.6); e.stun = 0.5; } }   // lo que hace cada jefe a su manera
    else { e.tt -= dt; e.x += e.cx * 15 * dt; e.z += e.cz * 15 * dt; e.amp = 1; e.ph += dt * 10; if (Math.random() < dt * 40) this.fx.smoke(e.x, 0.3, e.z, 1, '#ffffff', 2, 1); if (d < e.r + 0.9) { this.hurt(c.dmg, e.cx, e.cz, c.kick, 0.35, true); e.tt = 0; } if (e.tt <= 0) { e.st = 0; e.atk = rnd(1.8, 2.6); e.stun = 0.6; } }
    if (e.st === 0 && d < e.r + 0.8 && this.clock > (e.hit2 || 0)) { e.hit2 = this.clock + 1.1; this.hurt(c.dmg * 0.5, dx, dz, c.kick * 0.5, 0.6); }
    this.bound(e); let hp = 0, mx = 0; for (const b of this.bosses) { hp += Math.max(0, b.hp); mx += b.max; } this.ui.bossHp(hp / mx);
  }

  /* ---------- Armas de los pisos ---------- */
  near(x, z, r, skip) { let b = null, bd = r; for (const e of this.enemies) if (!e.dead && !e.on && !e.hid && !(e.boss && !e.land) && !skip?.has(e)) { const d = hyp(e.x - x, e.z - z) - (e.boss ? e.r : 0); if (d < bd) { bd = d; b = e; } } return b; }
  aoe(x, z, r, dmg, o = {}) { for (const e of this.enemies) { if (e.dead) continue; const dx = e.x - x, dz = e.z - z, d = hyp(dx, dz); if (d < r + e.r) this.damage(e, dmg, { dx: dx / (d || 1), dz: dz / (d || 1), k: 7, crit: true, ...o }); } }
  updateFloors(dt) {
    const f = this.sim.f; tie(f, (o, low, c) => this.joined(o, low, c)); let gym = 0, cas = 0, bankAbove = 0; for (const o of f) { if (o.k === 'gym') gym += GYM_SPEED * (0.6 + 0.4 * o.lvl); if (o.k === 'casino') cas += CASINO_CRIT * (0.6 + 0.4 * o.lvl); } this.crit = Math.min(0.75, BASE_CRIT + cas);
    const rate = (1 + gym) * this.k.rate, live = this.state === 'play' && !this.extra.strike;
    for (let i = f.length - 1; i >= 0; i--) {
      const o = f[i], c = FLOORS[o.k]; o.mult = 1 + bankAbove; if (o.k === 'bank') bankAbove += BANK_MULT * (0.6 + 0.4 * o.lvl);
      if (!live) continue;
      o.inc += dt; const T1 = f.length > 8 ? 2 : 1; if (o.inc >= T1) { o.inc -= T1; const v = T1 * c.inc * LVL_INC[o.lvl] * o.mult * this.mast[o.k] * this.k.income * this.zs.cash * (duo(o, 'magnate') ? 1.5 : 1); this.cash += v; this.fx.num.add('+$' + Math.round(v), o.tx + 1.25, o.cy, o.tz + 0.4, { s: o.mult > 1.2 ? 0.66 : 0.56, life: 0.75, up: 0.9, pop: 0.6, c: o.mult > 1.2 ? '#fff06a' : '#ffd21f' }); }
      const d = LVL_DMG[o.lvl] * this.mast[o.k]; o.cd -= dt * (o.k === 'gym' ? this.k.rate : rate) * (duo(o, 'express') ? 1.4 : 1); if (o.cd > 0) continue; const from = [o.tx, o.cy, o.tz];
      switch (o.k) {
        case 'cafe': { const e = this.near(this.x, this.z, 7.5); if (e) { this.shoot('coffee', from, e, 0.32, { h: 0.6, r: 1.0, dmg: 5 * d, slow: 1.6, k: 1.5 }); o.cd = 0.34; } else o.cd = 0.15; break; }
        case 'gym': { const e = this.near(this.x, this.z, 7); if (e) { const z = duo(o, 'gains') && this.near(this.x, this.z, 9, new Set([e])); this.shoot('bell', from, e, 0.5, { h: 3.5, r: 1.8, dmg: 26 * d, k: 6 }); if (z) this.shoot('bell', from, z, 0.62, { h: 4.3, r: 1.8, dmg: 26 * d, k: 6 }); o.cd = 1.7; } else o.cd = 0.2; break; }
        case 'bank': { const e = this.near(this.x, this.z, 11); if (e) { this.shoot('ingot', from, e, 0.45, { h: 2, r: 2.1, dmg: 21 * d, k: 9, sure: duo(o, 'house') }); o.cd = 1.9; } else o.cd = 0.2; break; }
        case 'casino': { const r = duo(o, 'night') ? 7.6 : 5.6; if (this.near(this.x, this.z, r)) { this.fx.ring(this.x, this.z, r + 0.4, '#ff5ad0', 0.5); this.fx.ring(this.x, this.z, r - 1.2, '#27f0e2', 0.6); this.aoe(this.x, this.z, r, 8 * d, { stun: 1.0 + 0.2 * o.lvl, k: 2 }); audio.play('wave'); o.cd = 2.7; } else o.cd = 0.2; break; }
        case 'tesla': { const seen = new Set(); let p = from, x = this.x, z = this.z, r = 9.5, n = 0; while (n < 4 + o.lvl) { const e = this.near(x, z, r, seen); if (!e) break; seen.add(e); const q = [e.x, 1.1 * e.s * 0.8, e.z]; this.fx.bolt(p, q); p = q; x = e.x; z = e.z; r = 5; const hot = duo(o, 'shock') && (e.slow > 0 || e.stun > 0); if (hot) this.fx.sparks(e.x, 1.1, e.z, 6, '#bff6ff', 8, 0.16); this.damage(e, 17 * d * (hot ? 2 : 1), { dx: 0, dz: 0, k: 0.1, stun: 0.2, crit: true }); n++; } if (n) { audio.play('zap'); o.cd = 1.35; } else o.cd = 0.2; break; }
        case 'heli': { const dr = this.drones.filter(q => q.o === o), e = dr.length ? this.near(this.x, this.z, 9.5) : null; if (e) { const q = pick(dr); this.fx.bolt([q.x, q.y, q.z], [e.x, 1, e.z]); this.fx.sparks(e.x, 1, e.z, 2, '#ffb01f'); this.damage(e, 9 * d, { dx: e.x - q.x, dz: e.z - q.z, k: 0.4, crit: true }); audio.play('shot'); o.cd = 0.42; } else o.cd = 0.2; break; }
        case 'rocket': { const e = this.near(this.x, this.z, 13); if (e) { const s = new Set(); for (let j = 0, m = 1 + o.lvl + (duo(o, 'strike') ? 2 : 0); j < m; j++) { const t = this.near(this.x, this.z, 14, s) || e; s.add(t); this.shoot('rocket', from, t, 0.7 + j * 0.12, { h: 4 + j, r: 2.6, dmg: 32 * d, k: 11 }); } o.cd = 2.5; } else o.cd = 0.2; break; }
        case 'pizza': { const e = this.near(this.x, this.z, 9); if (e) { this.shots.push({ kind: 'pizza', y0: o.cy, x: this.x, y: o.cy, z: this.z, a: Math.atan2(e.x - this.x, e.z - this.z), t: 0, dur: 1.15, r: 1.0, dmg: 17 * d, hit: new Set() }); audio.play('shot'); o.cd = 1.6; } else o.cd = 0.2; break; }
        case 'ice': { const e = this.near(this.x, this.z, 9.5); if (e) { this.shoot('scoop', from, e, 0.5, { h: 3, r: 2.1, dmg: 12 * d, stun: 1.3 + 0.25 * o.lvl, slow: 3.5, k: 0.5 }); o.cd = 2.4; } else o.cd = 0.2; break; }
        case 'clinic': { const h = Math.min(this.maxHp - this.hp, (4 + 3 * o.lvl) * this.mast.clinic); if (h > 0.5) { this.hp += h; this.fx.ring(this.x, this.z, 2.6, '#6dffb0', 0.5); this.fx.num.add('+' + Math.round(h), this.x + rnd(-0.4, 0.4), 2.6, this.z + 0.6, { c: '#6dffb0', s: 0.8, life: 0.9 }); audio.play('heal'); o.cd = 3.2; } else o.cd = 0.4; break; }
        case 'hotel': { const s = new Set(); let e; for (let j = 0; j < 3 && (e = this.near(this.x, this.z, 10, s) || (j ? pick([...s]) : null)); j++) { s.add(e); this.shoot('bag', from, e, 0.5 + j * 0.13, { h: 3 + j * 0.6, r: 1.5, dmg: 16 * d, k: 7 }); } o.cd = s.size ? 2.2 : 0.2; break; }
        case 'disco': case 'pet': o.cd = 1; break;   // láseres y perros se mueven aparte
      }
    }
    // drones: dos por helipuerto (uno más por nivel)
    let want = 0; for (const o of f) if (o.k === 'heli') { const n = 1 + o.lvl; for (let j = 0; j < n; j++) { let q = this.drones.find(q => q.o === o && q.j === j); if (!q) this.drones.push(q = { o, j, x: o.tx, y: o.ty, z: o.tz }); q.keep = true; const a = this.clock * 1.6 + want * 2.4, r = 2.9 + (want % 2) * 0.8; q.x = damp(q.x, this.x + Math.cos(a) * r, 6, dt); q.z = damp(q.z, this.z + Math.sin(a) * r, 6, dt); q.y = damp(q.y, 2.6 + Math.sin(a * 2) * 0.3, 5, dt); want++; } } this.drones = this.drones.filter(q => { const k = q.keep; q.keep = false; return k; });
    this.updateLasers(dt, live, rate); this.updateDogs(dt, live, rate);
  }
  updateLasers(dt, live, rate) { // uno más por nivel de cada discoteca, repartidos en círculo
    const L = this.lasers; L.length = 0; for (const o of this.sim.f) if (o.k === 'disco') for (let j = 0; j <= o.lvl; j++) L.push({ d: LVL_DMG[o.lvl] ** 0.5 * this.mast.disco, k: duo(o, 'night') ? 1.35 : 1 });
    this.laserK = damp(this.laserK, live && L.length && this.near(this.x, this.z, 8.5) ? 1 : 0, 7, dt); if (this.laserK < 0.05) return;
    L.forEach((l, i) => { l.a = this.clock * 1.8 + i / L.length * PI * 2; const len = l.len = 7 * this.laserK * l.k, sx = Math.sin(l.a), cz = Math.cos(l.a);
      if (live) for (const e of this.enemies) { if (e.dead || e.on || e.lz > this.clock || (e.boss && !e.land)) continue; const dx = e.x - this.x, dz = e.z - this.z, al = dx * sx + dz * cz; if (al < 0 || al > len + e.r || Math.abs(dx * cz - dz * sx) > 0.3 + e.r) continue; e.lz = this.clock + 0.3 / rate; this.damage(e, 11 * l.d, { dx: sx, dz: cz, k: 2.5, crit: true }); this.fx.sparks(e.x, 1, e.z, 2, '#ff5ad0', 5); audio.play('laser'); } });
  }
  updateDogs(dt, live, rate) { // dos por tienda, uno más por nivel: persiguen, muerden y vuelven
    let n = 0; const busy = new Set(); for (const o of this.sim.f) if (o.k === 'pet') for (let j = 0; j <= o.lvl; j++) {
      let q = this.dogs.find(q => q.o === o && q.j === j); if (!q) this.dogs.push(q = { o, j, x: this.x, z: this.z, a: 0, cd: 0, ph: rnd(6) }); q.keep = true; q.cd -= dt;
      const e = live ? this.near(this.x, this.z, 9, busy) || this.near(this.x, this.z, 9) : null; if (e) busy.add(e); const h = n++ * 2.4 + this.clock * 0.5, tx = e ? e.x : this.x + Math.cos(h) * 2.3, tz = e ? e.z : this.z + Math.sin(h) * 2.3, dx = tx - q.x, dz = tz - q.z, l = hyp(dx, dz) || 1, reach = e ? e.r + 0.5 : 0.2, v = Math.min(12, l * 7);
      if (l > 26) { q.x = this.x; q.z = this.z; } else if (l > reach) { q.x += dx / l * v * dt; q.z += dz / l * v * dt; q.ph += dt * v * 2.2; q.a = angDamp(q.a, Math.atan2(dx, dz), 14, dt); } else if (e && q.cd <= 0) { q.cd = 0.55 / rate; q.jump = 1; if (duo(o, 'vet') && this.hp < this.maxHp) { this.hp = Math.min(this.maxHp, this.hp + 0.4); if ((this.vet += 0.4) >= 3) { this.vet = 0; this.fx.num.add('+3', this.x, 2.6, this.z + 0.6, { c: '#6dffb0', s: 0.65, life: 0.8 }); } } this.damage(e, 8 * LVL_DMG[o.lvl] * this.mast.pet, { dx, dz, k: 3 / l, crit: true }); this.fx.sparks(e.x, 0.8, e.z, 3, '#ffffff', 5); audio.play('bite'); } q.jump = Math.max(0, (q.jump || 0) - dt * 5);
    } this.dogs = this.dogs.filter(q => { const k = q.keep; q.keep = false; return k; });
  }
  shoot(kind, from, e, dur, o) { this.shots.push({ kind, e, x0: from[0], y0: from[1], z0: from[2], x: from[0], y: from[1], z: from[2], tx: e.x, tz: e.z, t: 0, dur: dur + from[1] * 0.012, ...o }); if (kind === 'ingot' || kind === 'rocket') audio.play('shot'); }
  updateShots(dt) {
    for (const s of this.shots) {
      s.t += dt;
      if (s.foe) { s.x += s.vx * dt; s.z += s.vz * dt; if (s.t > 2.6 || hyp(s.x, s.z) > R + 3) s.dead = true; else if (hyp(s.x - this.x, s.z - this.z) < 0.85) { s.dead = true; if (this.state === 'play' && this.inv <= 0) { const fine = Math.min(this.cash, Math.ceil(this.cash * 0.04)); this.cash -= fine; if (fine > 0) this.fx.num.add(tr('MULTA -{}', '$' + fine), this.x, 2.6, this.z, { c: '#ff5a48', s: 0.75, life: 1.1 }); } this.hurt(s.foe.dmg, s.vx, s.vz, s.foe.kick, rnd(0.5, 0.85)); } continue; }
      if (s.kind === 'pizza') { // va, atraviesa y vuelve a la torre
        const q = Math.min(1, s.t / s.dur), o = Math.sin(q * PI) * 8.5, w = Math.sin(q * PI * 2) * 1.5, sx = Math.sin(s.a), cz = Math.cos(s.a); s.x = this.x + sx * o + cz * w; s.z = this.z + cz * o - sx * w; s.y = lerp(1.1, s.y0, Math.max(0, 1 - q * 5, q * 5 - 4)); if (q > 0.5 && !s.back) { s.back = true; s.hit.clear(); }
        for (const e of this.enemies) { if (e.dead || s.hit.has(e)) continue; const dx = e.x - s.x, dz = e.z - s.z; if (hyp(dx, dz) < s.r + e.r) { s.hit.add(e); this.damage(e, s.dmg, { dx: sx, dz: cz, k: 6, crit: true }); audio.play('hit', 1.3); } } if (q >= 1) s.dead = true; continue;
      }
      const q = Math.min(1, s.t / s.dur); if (!s.e.dead) { s.tx = s.e.x; s.tz = s.e.z; } const ox = s.x, oy = s.y, oz = s.z; s.x = lerp(s.x0, s.tx, q); s.z = lerp(s.z0, s.tz, q); s.y = lerp(s.y0, 0.4, q) + Math.sin(q * PI) * s.h; s.dx = s.x - ox; s.dy = s.y - oy; s.dz = s.z - oz;
      if (s.kind === 'coffee') { s.dr = (s.dr || 0) + dt; if (s.dr > 0.022) { s.dr = 0; this.fx.bits.add({ x: s.x, y: s.y, z: s.z, vx: rnd(-.4, .4), vy: 0, vz: rnd(-.4, .4), c: pick(['#8a4a22', '#b9743a', '#e9c79a']), s: 0.19, life: 0.17, g: 3 }); } }
      else if (s.kind === 'rocket') this.fx.puffs.add({ x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, c: '#ffffff', s: 0.34, g: -1, life: 0.35, grow: 1 });
      if (q >= 1) { s.dead = true;
        if (s.kind === 'coffee') { this.aoe(s.x, s.z, s.r, s.dmg, s); if (Math.random() < 0.5) this.fx.smoke(s.x, 0.3, s.z, 1, '#e9d2bd', 1, 0.5); }
        else if (s.kind === 'bell') { this.aoe(s.x, s.z, s.r, s.dmg, s); this.fx.ring(s.x, s.z, 2.1, '#ffd400', 0.3); this.fx.smoke(s.x, 0.1, s.z, 4, '#fff1d0', 3.5, 0.5); audio.play('thud'); this.shake = Math.max(this.shake, 0.07); }
        else if (s.kind === 'scoop') { this.aoe(s.x, s.z, s.r, s.dmg, s); this.fx.ring(s.x, s.z, 2.6, '#bff6ff', 0.45); this.fx.burst(s.x, 0.5, s.z, 9, ['#ffffff', '#bff6ff', '#ff8fc0'], 5, 0.2); audio.play('freeze'); }
        else if (s.kind === 'bag') { this.aoe(s.x, s.z, s.r, s.dmg, s); this.fx.ring(s.x, s.z, 1.7, '#ffffff', 0.25); this.fx.burst(s.x, 0.4, s.z, 5, ['#c4572e', '#ffffff', '#3f6fd8'], 4, 0.17); audio.play('thud'); }
        else { this.aoe(s.x, s.z, s.r, s.dmg, s); this.fx.boom(s.x, 0.3, s.z, s.r, s.kind === 'ingot' ? '#ffd21f' : '#ff6a2a'); audio.play('boom'); this.shake = Math.max(this.shake, 0.09); } }
    }
    this.shots = this.shots.filter(s => !s.dead);
  }

  /* ---------- Pisos caídos y dinero ---------- */
  updateLoose(dt) {
    let ti = 0;
    for (const f of this.loose) {
      f.age += dt; const p = f.m.position;
      if (f.fly !== undefined) { f.fly += dt * 3.6; const t = this.tip(), q = Math.min(1, f.fly); p.set(lerp(f.x, t[0], q), lerp(f.y, t[1], q) + Math.sin(q * PI) * 2.2, lerp(f.z, t[2], q)); f.m.scale.setScalar(1); if (q >= 1) { f.done = true; f.m.material.userData.u.uFlash.value = 1; this.pushFloor(f); audio.play('land'); } continue; }
      f.vy = f.gift && !f.down ? -5 : f.vy - 24 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; const w = f.ax.length(); if (w > 0.01) { Q.setFromAxisAngle(D.copy(f.ax).divideScalar(w), w * dt); f.m.quaternion.premultiply(Q); }
      const floor = 0.42; if (f.y < 0) { f.y = 0; if (!f.down) { f.down = true; } if (f.vy < -2) { audio.play('thud'); this.fx.smoke(f.x, 0.1, f.z, 3, '#ffffff', 2.5, 0.5); f.vy *= -0.48; f.vx *= 0.7; f.vz *= 0.7; f.ax.multiplyScalar(0.5); f.bn++; } else { f.vy = 0; f.vx *= Math.exp(-6 * dt); f.vz *= Math.exp(-6 * dt); f.ax.multiplyScalar(Math.exp(-10 * dt)); } }
      if (f.bn > 1) { D.set(0, 1, 0).applyQuaternion(f.m.quaternion); Q.setFromUnitVectors(D, UP).multiply(f.m.quaternion); f.m.quaternion.slerp(Q, 1 - Math.exp(-7 * dt)); }
      const r = hyp(f.x, f.z); if (r > R - 0.6) { f.x *= (R - 0.6) / r; f.z *= (R - 0.6) / r; f.vx *= -0.5; f.vz *= -0.5; } this.world.collide(f, 0.7);
      for (const g of this.loose) if (g !== f && g.fly === undefined) { const dx = f.x - g.x, dz = f.z - g.z, d = hyp(dx, dz); if (d < 1.5 && d > 1e-3 && Math.abs(f.y - g.y) < 0.9) { f.x += dx / d * (1.5 - d) * 0.3; f.z += dz / d * (1.5 - d) * 0.3; } }
      // el origen del modelo es su base: se dibuja girando alrededor de su centro
      D.set(0, -0.475, 0).applyQuaternion(f.m.quaternion); p.set(f.x + D.x, f.y + 0.475 + D.y + Math.abs(D.x + D.z) * 0.25, f.z + D.z);
      if (!f.down) continue; f.left -= dt; const u = f.m.material.userData.u; u.uFlash.value = f.left < 2 && Math.sin(this.clock * (f.left < 1 ? 34 : 20)) > 0 ? 0.55 : 0;
      for (const e of this.enemies) if (!e.dead && !e.hid && e.y < 1 && hyp(e.x - f.x, e.z - f.z) < e.r + 0.95) { f.hpL -= dt * (e.c.big ? 3 : 0.55); u.uFlash.value = Math.max(u.uFlash.value, 0.4); }
      const tm = this.timers[ti++]; if (tm) { tm.visible = true; tm.position.set(f.x, 0.08, f.z); tm.scale.setScalar(1.5); const uu = tm.material.uniforms; uu.k.value = f.left / (f.gift || this.k.loose); uu.c.value.set(f.left < 2 ? '#ff3b30' : f.gift ? '#ffd21f' : '#ffffff'); uu.w.value = 0.14; }
      if (this.state === 'dead') { if (f.left < 3.4) f.left = Math.min(f.left, 9); continue; }
      if (hyp(f.x - this.x, f.z - this.z) < 1.95 && f.age > 0.45 && f.y < 1.6) { f.fly = 0; f.y = p.y; u.uFlash.value = 0; if (!f.gift) this.stats.saved++; this.fx.ring(f.x, f.z, 2.4, '#7dff8a', 0.35); this.fx.num.add(tr(f.gift ? '¡PARA TI!' : '¡SALVADO!'), f.x, 1.8, f.z, { c: '#7dff8a', s: 0.75 }); audio.play('charge'); buzz(15); }
      else if (f.left <= 0 || f.hpL <= 0) { f.done = true; this.floors3.remove(f.m); if (!f.gift) this.stats.lost++; this.fx.burst(f.x, 0.6, f.z, 22, [FLOORS[f.k].color, '#ffffff', '#4a4152'], 7, 0.34); this.fx.smoke(f.x, 0.4, f.z, 5, '#ffffff', 4, 0.9); if (!f.gift) this.fx.num.add('-$' + Math.round(f.value), f.x, 1.6, f.z, { c: '#ff5a48', s: 1.05, life: 1.3 }); audio.play('crash'); this.shake = Math.max(this.shake, 0.2); }
    }
    for (; ti < this.timers.length; ti++) this.timers[ti].visible = false;
    this.loose = this.loose.filter(f => !f.done);
    for (const f of this.incoming) { f.v += 46 * dt; f.h -= f.v * dt; const t = this.tip(); f.m.position.set(t[0], t[1] + Math.max(0, f.h), t[2]); f.m.rotation.set(0, PI / 4 + f.h * 0.12, 0); if (f.h <= 0) { f.done = true; f.t = 0; f.tx = t[0]; f.ty = t[1] + H; f.tz = t[2]; this.pushFloor(f); this.fx.smoke(t[0], t[1] + 0.2, t[2], 6, '#ffffff', 4, 0.55); this.fx.ring(this.x, this.z, 3, '#ffffff', 0.35); this.shake = Math.max(this.shake, 0.18); audio.play('land'); buzz(30); this.fx.num.add(tr('¡{}!', shortName(f.k)), t[0], t[1] + 1.2, t[2], { c: '#ffffff', s: 0.9, life: 1 }); } }
    this.incoming = this.incoming.filter(f => !f.done);
  }
  updatePicks(dt) {
    const all = this.state === 'won' || this.raid?.rest > 0, by = this.car.top * 0.7;
    for (const p of this.picks) {
      p.t += dt; p.ry += dt * 2.5; const dx = this.x - p.x, dz = this.z - p.z, d = hyp(dx, dz);
      if (p.fly) { p.fly += dt; const v = 9 + p.fly * 42, dy = by - p.y, l = hyp(d, dy) || 1; if (l < v * dt + 0.45) { const v = p.v * (this.hot > 0 ? DRIFT.mul : 1) * (this.perk.tips || 1); if (this.perk.tips && p.kind === 'box' && this.clock > this.tipT) { this.tipT = this.clock + 5; this.fx.num.add(tr('¡PROPINA!'), this.x, this.car.top + 0.4, this.z, { c: '#7dff8a', s: 0.8, life: 0.9 }); } p.done = true; this.cash += v; this.gain += v; audio.play('cash'); continue; } p.x += dx / l * v * dt; p.y += dy / l * v * dt; p.z += dz / l * v * dt; continue; }
      p.vy -= 22 * dt; if (p.soft && p.y > 0.3) { p.vy = Math.max(p.vy, -5.5); p.x += Math.sin(p.t * 3 + p.soft) * dt * 1.6; } p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; if (p.y < 0.25) { p.y = 0.25; p.vy = p.vy < -3 ? -p.vy * 0.4 : 0; p.vx *= 0.6; p.vz *= 0.6; }
      const r = this.state === 'calm' ? 0 : hyp(p.x, p.z); if (r > R) { p.x *= R / r; p.z *= R / r; }
      if ((p.soft ? p.y < 2.6 : p.t > 0.4) && this.state !== 'dead' && (d < this.magnet || (all && p.t > 0.5))) p.fly = 0.01; if (p.t > 18 && !all) p.done = true;
    }
    this.picks = this.picks.filter(p => !p.done); this.gainT -= dt; if (this.gain >= 1 && this.gainT <= 0) { this.fx.num.add('+$' + Math.round(this.gain), this.x + rnd(-0.5, 0.5), 2.2, this.z + 0.8, { c: this.hot > 0 ? '#ffd21f' : '#8dff9c', s: this.hot > 0 ? 0.95 : 0.72, life: 0.8 }); this.gain = 0; this.gainT = 0.28; }
  }

  /* ---------- Latigazo de Torre ---------- */
  whipDmg() { return (WHIP.base + WHIP.floor * this.sim.f.reduce((a, f) => a + LVL_DMG[f.lvl] * this.mast[f.k], 0)) * this.k.whip; }
  updateWhip(dt) {
    const v = hyp(this.vx, this.vz); this.whipCd -= dt;
    if (v > this.maxV * 0.38) { const a = Math.atan2(this.vx, this.vz); let da = a - this.lastA; if (da > PI) da -= 2 * PI; if (da < -PI) da += 2 * PI; this.lastA = a; if (this.spin && Math.sign(da) !== Math.sign(this.spin) && Math.abs(da) > 0.01) this.spin *= Math.exp(-14 * dt); if (Math.abs(da) > 1.6 * dt) { this.spin += da; this.spinT = 0.4; } }
    this.spinT -= dt; if (this.spinT <= 0) this.spin *= Math.exp(-7 * dt);
    const ch = this.n >= 2 && this.whipCd <= 0 && !this.k.noWhip ? clamp(Math.abs(this.spin) / 5.6, 0, 1) : 0; if (ch >= 1 && !this.charged) { this.charged = true; audio.play('charge'); buzz(12); this.fx.num.add(tr('¡FRENA!'), this.x, this.car.top + 0.8, this.z, { c: '#ffd21f', s: 1, life: 0.7 }); }
    if (ch < 0.55) this.charged = false; this.chargeK = ch; this.heldT = this.charged ? this.heldT + dt : 0; if (ch > 0.6 && this.heldT < WHIP.secs) this.sim.hold = Math.max(this.sim.hold, WHIP.hold);
    if (this.charged && this.input.m < 0.22 && this.state === 'play') { const dir = Math.sign(this.spin); this.sim.startWhip(Math.atan2(this.vz, this.vx), -dir); this.whipHit = new Set(); this.whipCd = WHIP.cd; this.inv = Math.max(this.inv, 0.7); this.spin = 0; this.charged = false; this.stats.whips++; audio.play('whip'); this.slow(0.5, 0.42); this.shake = Math.max(this.shake, 0.5); this.fx.ring(this.x, this.z, Math.min(3.6 + this.n * 0.5, 13), '#ffd21f', 0.6); this.fx.smoke(this.x, 0.3, this.z, 8, '#ffffff', 5, 0.8); buzz([20, 20, 90]); this.ui.shout(tr('¡LATIGAZO!'), 'good'); }
    const w = this.sim.whip; if (w && w.t < w.sweep && this.n) {
      // Pega por donde va el barrido y no por donde anda la punta: una torre alta va con retraso y dejaba medio círculo sin tocar
      const r = 3.6 + this.n * 0.5, a = this.sim.whipA(w), rr = Math.min(r, 13), D = this.whipDmg(); this.whipR = rr;
      this.fx.trailPoint(this.x + Math.cos(a) * rr, 1.1, this.z + Math.sin(a) * rr, this.x + Math.cos(a) * rr * 0.5, 1.5, this.z + Math.sin(a) * rr * 0.5); this.tw = (this.tw || 0) - w.dir * dt * 9;
      for (const e of this.enemies) { if (e.dead || this.whipHit.has(e)) continue; const dx = e.x - this.x, dz = e.z - this.z, d = hyp(dx, dz); if (d > rr + e.r) continue; let da = Math.atan2(dz, dx) - a; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < 0.55 || d < 2.5) { this.whipHit.add(e); this.damage(e, D * (e.boss ? WHIP.boss : 1), { dx: dx / d, dz: dz / d, k: 17, crit: true, stun: WHIP.stun, whip: true }); this.fx.sparks(e.x, 1, e.z, 6, '#ffd21f', 9); } }
    } else if (this.tw) this.tw = damp(this.tw % (PI / 2), 0, 8, dt);
  }

  /* ---------- Derrape ---------- */
  // Aguantar la torre torcida sin que se caiga: saltan chispas de los pies, primero azules y luego naranjas, y al llegar los billetes valen el doble un rato
  updateDrift(dt) {
    const S = this.sim, live = this.state === 'play' && !(this.raid?.rest > 0); this.hot = live ? Math.max(0, this.hot - dt) : 0; this.driftCd = Math.max(0, this.driftCd - dt); if (!live || S.whip || S.grace > 0 || this.n < 3 || this.driftCd > 0) { this.drift = this.lean = 0; return; }
    this.lean = S.tension > DRIFT.at ? DRIFT.gap : this.lean - dt; this.drift = clamp(this.drift + (this.lean > 0 ? dt : -dt * 1.5) / DRIFT.secs, 0, 1); const k = this.drift;
    if (k > 0.25 && Math.random() < dt * 55) { const a = Math.atan2(-this.vz, -this.vx) + rnd(-0.6, 0.6), v = rnd(2, 5); this.fx.glow.add({ x: this.x + Math.cos(a) * 0.5, y: 0.15, z: this.z + Math.sin(a) * 0.5, vx: Math.cos(a) * v, vy: rnd(1, 3.5), vz: Math.sin(a) * v, c: k > 0.65 ? '#ff9a2e' : '#7fd8ff', s: 0.1 + k * 0.1, life: rnd(0.2, 0.4), g: 12 }); }
    if (k < 1) return; this.drift = 0; this.hot = DRIFT.last; this.driftCd = DRIFT.last + DRIFT.rest; this.stats.drifts++; audio.play('drift'); buzz([15, 25, 40]); this.fx.ring(this.x, this.z, 4.5, '#ffc21a', 0.45); this.fx.sparks(this.x, 0.4, this.z, 22, '#ffb03a', 9, 0.17); const t = this.tip(); this.fx.num.add(tr('¡DERRAPE!'), t[0], t[1] + 1, t[2], { c: '#ffc21a', s: 1.05, life: 1.3 });
  }

  /* ---------- Bucle ---------- */
  update(rdt) {
    if (this.raid?.open) return;   // hay contratos en la mesa: todo quieto hasta que firmes
    rdt = Math.min(rdt, 1 / 20); if (this.slowT > 0) { this.slowT -= rdt; } else this.ts = damp(this.ts, 1, 7, rdt); if (this.stop > 0) { this.stop -= rdt; rdt *= 0.05; }
    const dt = rdt * this.ts; this.clock += dt; this.inv -= dt; this.shake = Math.max(0, this.shake - rdt * 1.6); this.zoom = damp(this.zoom, 0, this.slowT > 0 ? 0.4 : 4, rdt); this.hurtF = Math.max(0, (this.hurtF || 0) - dt * 4); this.swipe = Math.max(0, (this.swipe || 0) - dt * 4);
    const st = this.state, play = st === 'play', calm = st === 'calm', act = st !== 'idle' && !calm, move = play || calm;
    if (play && this.wait && this.input.m > 0) this.wait = false; const hold = play && this.wait;   // la primera vez nada se mueve hasta que tocas
    const rest = play && this.raid?.rest > 0; if (rest) this.breathe(rdt); else if (play && !hold) { this.t += dt; if (this.clock - this.lastHurt > PLAYER.regenDelay) this.hp = Math.min(this.maxHp, this.hp + PLAYER.regen * dt); this.direct(dt); }
    // movimiento
    this.maxV = PLAYER.speed * this.k.speed * (calm ? this.world.pace : (this.perk.light ? 1 : 1 - PLAYER.weight * this.n) * (this.bog > 0 ? 0.55 : 1) * (this.extra.star ? EVENTS.star.speed : 1)); this.stun -= dt; const I = this.input, k = move && this.stun <= 0 ? I.m : 0, b = this; drive(b, I.x * k * this.maxV, I.z * k * this.maxV, this.n, dt, this.shoes || PLAYER);
    this.x += this.vx * dt; this.z += this.vz * dt; const v = hyp(this.vx, this.vz), hit = this.world.collide(this, 0.6); if (hit) { const q = this.vx * hit[0] + this.vz * hit[1]; if (q < 0) { this.vx -= hit[0] * q; this.vz -= hit[1] * q; } }
    GHOST[0].visible = GHOST[1].visible = calm && !this.stroll.map; if (calm && this.stroll.map) this.vx = this.vz = 0; else if (calm) { const h = this.world.hold(this); if (h) { const q = this.vx * h[0] + this.vz * h[1]; if (q > 0) { this.vx -= h[0] * q; this.vz -= h[1] * q; } } } else { const rr = hyp(this.x, this.z), lim = R + 0.4; if (rr > lim) { const nx = this.x / rr, nz = this.z / rr; this.x = nx * lim; this.z = nz * lim; const q = this.vx * nx + this.vz * nz; if (q > 0) { this.vx -= nx * q; this.vz -= nz * q; } } }
    if (play && !this.extra.star) for (const r of this.world.rocks) { r.cd -= dt; if (r.cd <= 0 && v > 2.6 && hyp(r.x - this.x, r.z - this.z) < r.r + 0.42) this.trip(r, v); }
    if (v > 0.5) this.face = angDamp(this.face, Math.atan2(this.vx, this.vz), 13, dt);
    if (this.perk.light && play && v > this.maxV * 0.75 && Math.random() < dt * 40) { const s = pick([-0.32, 0.32]), c = Math.cos(this.face), q = Math.sin(this.face), x = this.x + s * c - 0.65 * q, z = this.z - s * q - 0.65 * c; this.fx.glow.add({ x, y: 2.1, z, vx: -q * 4 + rnd(-0.6, 0.6), vy: rnd(0, 1), vz: -c * 4 + rnd(-0.6, 0.6), c: pick(['#ff7a1f', '#ffc43a']), s: rnd(0.16, 0.26), life: rnd(0.18, 0.32), g: 0 }); }   // llamas por los tubos de escape
    this.car.anim(this.clock, v * (dt ? 1 : 0) * dt * 60); const hop = st === 'won' ? this.party.hop() : 0; this.bob = hop + Math.abs(Math.sin(this.clock * 9)) * 0.03 * Math.min(1, v / 5);
    if (st === 'won') this.face = angDamp(this.face, 0.25 + Math.sin(this.endT * 3) * 0.5, 5, rdt); this.player.position.set(this.x, hop, this.z); this.player.rotation.y = this.face; const lz = clamp(v / 7, 0, 1) * 0.1; this.player.rotation.x = 0; this.car.root.rotation.x = damp(this.car.root.rotation.x, st === 'dead' ? 1.35 : lz, 8, dt);
    // torre
    if (this.n) { const br = this.sim.step(dt, this.x, this.z, this.vx, this.vz); if (br >= 0 && !rest && !this.extra.star && (move || st === 'dead')) this.collapse(br); if (this.sim.tension > 0.72 && move) audio.play('creak', this.sim.tension); } else this.sim.tension = 0;
    if (act) { this.updateWhip(dt); this.updateDrift(dt); } this.poseTower(dt); this.ties.draw(act && st !== 'dead' ? this.sim.f : [], this.clock, dt); if (calm) { this.stroll.update(rdt); this.updatePicks(dt); }
    this.extra.update(rest || hold ? 0 : dt); if (act) { this.hazards.update(dt); this.wild.update(dt); this.updateFloors(dt); this.updateEnemies(hold ? 0 : dt); this.updateShots(dt); this.updatePicks(dt); this.updateLoose(dt); this.updatePads(dt); }
    if (st === 'dead' || st === 'won') {
      this.endT += rdt; if (st === 'won') this.party.update(rdt);
      if (this.endT > (st === 'won' ? this.party.end : this.inf ? 3.8 : 2.6) && !this.sent) { this.sent = true; const win = st === 'won', value = win ? this.value + [...this.picks.map(p => p.v), ...this.loose.map(f => f.value)].reduce((a, v) => a + v, 0) : this.final.value; if (this.inf) this.ui.resultsInf({ m: this.metres, reto: this.inf.reto, photo: this.photo, stats: this.stats }); else this.ui.results({ win, value, stats: this.stats, zone: this.zone, land: this.land, who: this.bosses.map(b => +b.k.slice(4)), floors: this.sim.f.map(f => ({ k: f.k, lvl: f.lvl, value: f.value })), raid: this.raid, keep: win ? 1 : DEATH_KEEP }); }
    } else this.sent = false;
    if (this.inf) this.poseInf(rdt); this.pose(dt); this.fx.update(dt); if (act) this.ui.hud(this); else if (calm) this.ui.cityHud(this);
  }
  trip(r, v) { r.cd = 1.4; this.tripAt = this.t; const n = v || 1, dx = this.vx / n, dz = this.vz / n; this.vx *= 0.15; this.vz *= 0.15; this.stun = 0.28; this.sim.kick(dx, dz, 5 + v * 0.8, 0.55); this.shake = Math.max(this.shake, 0.3); this.stop = 0.05; audio.play('thud'); audio.play('hurt'); buzz(50); this.fx.smoke(r.x, 0.3, r.z, 5, '#ffffff', 3, 0.5); this.fx.num.add(tr('¡TROPEZÓN!'), this.x, this.car.top + 0.4, this.z, { c: '#ffffff', s: 0.95, life: 1 }); this.x -= dx * 0.25; this.z -= dz * 0.25; }
  /* ---------- Asalto a un barrio: tres rondas con la misma torre ---------- */
  // Fin de ronda: el campo queda limpio, los pisos caídos vuelven, se recupera algo de vida y se recoge lo que haya por el suelo
  breakUp() {
    const R = this.raid; R.rest = 1.7; this.hazards.reset(); this.wild.reset(); this.sim.calm = true; this.sim.whip = null; this.charged = false; this.chargeK = 0; this.slow(0.4, 0.5); this.fx.ring(this.x, this.z, 16, '#ffd21f', 0.8); this.fx.ring(this.x, this.z, 9, '#ffffff', 0.5); audio.play('win'); buzz([40, 40, 90]);
    for (const e of this.enemies) if (!e.dead) { e.on = false; e.hp = e.prize = 0; this.kill(e, { dx: e.x - this.x, dz: e.z - this.z, k: 12 }); } this.shots = this.shots.filter(s => !s.foe); this.gather();
    const h = Math.min(this.maxHp - this.hp, this.maxHp * HEAL); if (h > 0.5) { this.hp += h; this.fx.num.add('+' + Math.round(h), this.x, 2.8, this.z + 0.6, { c: '#6dffb0', s: 1.1, life: 1.2 }); this.fx.ring(this.x, this.z, 3, '#6dffb0', 0.6); audio.play('heal'); } this.ui.hush(); this.ui.shout(tr('¡RONDA GANADA!'), 'good');
  }
  gather() { for (const f of this.loose) if (f.fly === undefined) { f.fly = 0; f.y = f.m.position.y; f.m.material.userData.u.uFlash.value = 0; this.stats.saved++; } }   // los pisos caídos vuelven solos a la torre
  breathe(rdt) { const R = this.raid; this.gather(); if ((R.rest -= rdt) > 0 || this.incoming.length || this.loose.length) { R.rest = Math.max(R.rest, 0.01); return; } R.rest = 0; R.open = offer(this); this.input = { x: 0, z: 0, m: 0 }; this.vx = this.vz = 0; this.ui.hud(this); this.ui.deals(this, R.open); }
  // Firmado: se aplica y empieza la ronda siguiente con la torre tal y como estaba
  deal(k) { const R = this.raid; if (!R?.open?.includes(k)) return; R.open = null; R.r++; sign(this, k); this.sim.calm = false; this.sim.grace = 0.4; this.inv = 1.2; this.lastHurt = this.clock; this.spawnT = 0.4; const t = this.tip(); this.fx.ring(this.x, this.z, 6, '#ffd21f', 0.6); this.fx.sparks(t[0], t[1], t[2], 18, '#ffe27a', 9, 0.18); audio.play('buy', 2); buzz(30); }

  direct(dt) {
    const R = this.raid; if (R && R.r < ROUNDS && this.t >= R.r * ROUND_LEN) return this.breakUp();
    const w = Math.floor(this.t / WAVE_LEN), rw = R ? w % 3 : w; if ((this.inf || this.t < BOSS_AT) && w !== this.wave) { this.wave = w; if (w && R && !rw) { this.ui.banner(tr('Ronda {} de {}', R.r, ROUNDS), tr('Aquí no se va nadie a casa'), 'level'); audio.play('wave2'); } else if (w && !this.inf) { this.ui.banner(tr('Oleada {}', rw + 1), tr(['', 'Ya vienen los del bate', 'Ojo, que hay matones', 'Esto se llena', 'Aquí no se va nadie a casa', 'La última, y sale el jefe'][w])); audio.play('wave2'); } }
    if (this.inf) this.warm(); else if (this.t >= BOSS_AT && !this.bosses.length) this.spawnBoss();
    const heat = this.heat;
    const alive = this.enemies.reduce((a, e) => a + (e.dead ? 0 : 1), 0), capN = this.boss ? 10 : 13 + this.wave * 6 + heat * 2; this.spawnT -= dt;
    if (this.spawnT <= 0 && alive < Math.min(capN, 52)) { this.spawnT = (this.boss ? 1.4 : Math.max(0.34, 0.95 - this.wave * 0.1 - heat * 0.04)) / this.k.rush; const m = [...MIX, ...(this.land ? LANDS[this.land].wild : [])].filter(o => heat >= o[3] && this.wave >= o[2]).map(o => [o[0], o[1] * (o[3] && o[3] === heat ? 1.8 : 1)]), n = this.wave >= 2 && Math.random() < 0.3 ? 3 : 1; let tot = 0; for (const o of m) tot += o[1]; let r = rnd(tot), k = m[0][0]; for (const o of m) if ((r -= o[1]) <= 0) { k = o[0]; break; } const max = { brute: 2 + heat, thief: (LANDS[this.land || 0].thief || 1) + (heat > 8), bomb: 3 + (heat >> 1), pato: 8 + this.wave * 2 }[k] || (R && k === LANDS[this.land].wild[0][0] ? 4 + this.wave : 0); if (max && this.enemies.filter(e => e.k === k).length >= max) k = m[0][0]; const e = max ? this.wild.brood(k) : this.spawn(k); if (n > 1 && !max) for (let i = 1; i < n; i++) this.spawn(k, e.x + rnd(-1.4, 1.4), e.z + rnd(-1.4, 1.4)); }
  }

  /* ---------- Pintar instancias ---------- */
  pose(dt) {
    const cnt = {}, bl = this.blobs.visible; let bn = 0; const blob = (x, z, r) => { if (bl && bn < 100) { O.position.set(x, 0.04, z); O.rotation.set(0, 0, 0); O.scale.set(r, 1, r); O.updateMatrix(); this.blobs.setMatrixAt(bn++, O.matrix); } };
    for (const e of this.enemies) {
      const k = e.form || e.k, m = this.pool[k] || this.breed(k), i = cnt[k] = (cnt[k] ?? -1) + 1; if (i >= m.instanceMatrix.count) { cnt[k]--; continue; }
      const w = e.dead ? 0 : Math.sin(e.ph) * 0.09 * (e.amp ?? 0), s = e.s * (0.3 + 0.7 * e.pop) * (e.dead ? Math.max(0.55, 1 - e.tt * 0.4) : 1), sq = e.fl > 0.6 ? 1.12 : 1; O.position.set(e.x, Math.max(-1, e.y) + (e.lift || 0) * e.s + (e.dead ? 0.5 : Math.abs(Math.cos(e.ph)) * 0.07 * this.k.hop * (e.amp ?? 0)), e.z); if (e.rx) O.rotation.set(e.rx, e.a, 0, 'YXZ'); else if (e.dead) O.rotation.set(e.tt * e.sp, e.a, 0); else O.rotation.set(e.stun > 0 ? 0.1 * Math.sin(this.clock * 20) : 0, e.a, w); O.scale.set(s * sq, s / sq, s * sq); O.updateMatrix(); O.rotation.order = 'XYZ'; m.setMatrixAt(i, O.matrix); m.userData.fx.setXYZW(i, e.fl > 0.5 ? (e.c.big ? 0.5 : 1) : 0, e.ph, e.amp ?? 0.7, e.gold ? 2 : !e.dead && (e.slow > 0 || e.stun > 0) ? e.boss ? 0.35 : 1 : 0); blob(e.x, e.z, e.r * 1.1 * e.s);
    }
    for (const k in this.pool) { const m = this.pool[k]; m.count = (cnt[k] ?? -1) + 1; m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.userData.fx.needsUpdate = true; } }
    const ic = {}; const put = (k, x, y, z, rx, ry, rz, s = 1) => { const m = this.items[k], i = ic[k] = (ic[k] ?? -1) + 1; if (i >= m.instanceMatrix.count) { ic[k]--; return; } O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };
    for (const p of this.picks) { const s = p.t > 14 && Math.sin(p.t * 20) > 0 ? 0.6 : 1; put(p.kind, p.x, p.y + 0.12 + (p.fly ? 0 : Math.sin(this.clock * 4 + p.ry) * 0.05), p.z, p.fly ? p.fly * 9 : 0.25, p.ry, 0, 1.12 * s); }
    for (const s of this.shots) { if (s.kind === 'coffee') continue; if (s.kind === 'rocket') { O.position.set(s.x, s.y, s.z); O.up.set(0, 1, 0); D.set(s.x + s.dx, s.y + s.dy, s.z + s.dz); O.lookAt(D); const m = this.items.rocket, i = ic.rocket = (ic.rocket ?? -1) + 1; if (i < 40) { O.scale.setScalar(1.3); O.updateMatrix(); m.setMatrixAt(i, O.matrix); } else ic.rocket--; } else if (s.kind === 'pizza') put('pizza', s.x, s.y, s.z, 0.15, s.t * 16, 0, 1.5); else if (s.kind === 'ticket') put('ticket', s.x, s.y, s.z, 0.3, s.a, Math.sin(s.t * 14) * 0.5, 1.15); else put(s.kind, s.x, s.y, s.z, s.t * 9, s.t * 5, 0, s.kind === 'bell' ? 1.05 : s.kind === 'scoop' ? 1.5 : 1.3); }
    for (const q of this.drones) put('drone', q.x, q.y, q.z, 0.12, this.clock * 2, 0, 1.25);
    for (const q of this.dogs) put('dog', q.x, Math.abs(Math.sin(q.ph)) * 0.16 + Math.sin((q.jump || 0) * PI) * 0.5, q.z, 0, q.a, 0, 1.25);
    for (const l of this.wild.lobs) put(l.kind, l.x, l.y, l.z, l.t * 5, l.t * 3, 0, l.kind === 'snow' ? 1.9 : 1.5);
    for (const f of this.hazards.safes) put('safe', f.x, f.y, f.z, 0, f.ry, 0, 1.15);
    if (this.laserK > 0.05) for (const l of this.lasers) { const m = this.items.laser, i = ic.laser = (ic.laser ?? -1) + 1; if (i > 39) { ic.laser--; break; } O.position.set(this.x, 1.05, this.z); O.rotation.set(0, l.a, 0); O.scale.set(1 + this.swipe * 0.3, 1, l.len); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }
    for (const k in this.items) { const m = this.items[k]; m.count = (ic[k] ?? -1) + 1; m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = true; }
    if (bl) { blob(this.x, this.z, 1.1); for (const f of this.loose) blob(f.x, f.z, 1); this.blobs.count = bn; this.blobs.instanceMatrix.needsUpdate = true; }
    // aro del jugador: vida, golpe y carga del latigazo
    const live = this.state === 'play'; this.aura.visible = live; if (live) { const u = this.aura.material.uniforms, X = this.extra.star, ch = X ? 0 : this.chargeK || 0, h = X ? this.extra.left / EVENTS.star.secs : this.hp / this.maxHp; this.aura.position.set(this.x, 0.07, this.z); this.aura.scale.setScalar(PLAYER.aura * (1 + this.swipe * 0.1)); u.k.value = ch > 0.25 ? ch : h; u.c.value.set(X ? '#ffd21f' : ch > 0.25 ? (ch >= 1 ? '#ffffff' : '#ffd21f') : h > 0.5 ? '#6dff8f' : h > 0.25 ? '#ffc21a' : '#ff3b30'); u.w.value = X || ch > 0.25 ? 0.16 : 0.09; u.f.value = this.swipe * 0.35 + (ch >= 1 ? 0.3 : 0); this.aura.rotation.y = PI; }
    // flecha hacia lo más útil: piso caído o plataforma que ya puedes pagar
    let g = null; const ls = this.loose.filter(f => f.fly === undefined && (f.down || f.gift)); if (live && ls.length) { const f = ls.reduce((a, b) => hyp(a.x - this.x, a.z - this.z) < hyp(b.x - this.x, b.z - this.z) ? a : b); g = [f.x, f.z, f.gift ? '#ffd21f' : '#ff5a48']; } else if (live && this.extra.van) g = [this.extra.van.x, this.extra.van.z, '#ffd21f']; else if (live) { const ps = this.pads.filter(p => p.ok); if (ps.length) { const p = ps.reduce((a, b) => hyp(a.x - this.x, a.z - this.z) < hyp(b.x - this.x, b.z - this.z) ? a : b); g = [p.x, p.z, '#ffd21f']; } } else if (this.state === 'calm') g = this.stroll.goal();
    const gd = g ? hyp(g[0] - this.x, g[1] - this.z) : 0; this.arrow.visible = !!g && gd > 3; if (this.arrow.visible) { const a = Math.atan2(g[0] - this.x, g[1] - this.z), r = 3.1 + Math.sin(this.clock * 8) * 0.18; this.arrow.position.set(this.x + Math.sin(a) * r, 0.12, this.z + Math.cos(a) * r); this.arrow.rotation.y = a; this.arrow.material.color.set(g[2]); }
  }
}
