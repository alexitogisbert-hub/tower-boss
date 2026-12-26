// Contratos del asalto: entre ronda y ronda salen tres y se firma uno. Duran hasta el final del asalto y se suman.
// Para añadir otro basta una línea aquí (con un icono de index.html) y sus frases en text.js.
import { MAX_LVL, PLAYER } from './config.js';
import { floorGeo } from './models.js';
import { setGeo, pick } from './gfx.js';

export const ROUNDS = 3, HEAL = 0.25;   // rondas de un asalto · parte de la vida que se recupera entre una y otra

// Multiplicadores de una partida normal: con todo a 1 el juego es el de siempre. Los cambian los contratos y las reglas de cada barrio (mod, en lands.js)
// firm: aguante de la torre · foe: velocidad de los enemigos · hop: brinco al andar · rush: ritmo al que salen · cash: billetes que sueltan · rate: cadencia de la torre
// boss: vida del jefe · grip: agarre del suelo · gust y crane: frecuencia del viento y de las cajas fuertes · slip: pisos de más que tira un golpe fuerte
export const PLAIN = { firm: 1, foe: 1, hop: 1, rush: 1, cash: 1, rate: 1, boss: 1, grip: 1, gust: 1, crane: 1, slip: 0, noWhip: false };
export const twist = (g, mod) => { for (const q in mod) if (typeof g.k[q] === 'number' && q !== 'slip' && q !== 'loose') g.k[q] *= mod[q]; else g.k[q] = q === 'loose' ? g.k[q] + mod[q] : mod[q]; g.sim.firm = g.k.firm; g.shoes = g.k.grip === 1 ? null : { ...PLAYER, turn: PLAYER.turn * g.k.grip, brake: PLAYER.brake * g.k.grip }; };

const low = g => g.sim.f.filter(f => f.lvl < MAX_LVL), room = g => g.load < g.cap || low(g).length > 0;
// good / bad: lo que ganas y lo que te cuesta · mod: multiplicadores · now: lo que pasa al firmar · ok: cuándo tiene sentido ofrecerlo · not: con cuál se anula
export const DEALS = {
  luna:  { icon: 'c-luna', name: 'Gravedad lunar',   good: 'Tu torre aguanta el doble', bad: 'Ellos corren un 25 % más', mod: { firm: 2, foe: 1.25, hop: 6 } },
  saldo: { icon: 'u-haggle', name: 'Liquidación total', good: 'Los pisos cuestan un 30 % menos', bad: 'Pierdes ahora un 40 % de la vida', mod: { price: 0.7 }, now: g => { g.hp *= 0.6; }, ok: room },
  over:  { icon: 'u-speed', name: 'Overclock',        good: 'Tu torre ataca un 50 % más rápido', bad: 'Te quedas sin latigazo', mod: { rate: 1.5, noWhip: true }, not: 'blin' },
  oro:   { icon: 'i-coin', name: 'Fiebre del oro',   good: 'Sueltan el doble de billetes', bad: 'Salen un 30 % más rápido', mod: { cash: 2, rush: 1.3 } },
  blin:  { icon: 'c-shield', name: 'Torre blindada',   good: 'Latigazo el doble de fuerte y 3 s más para rescatar', bad: 'Corres un 15 % más lento', mod: { whip: 2, loose: 3, speed: 0.85 }, not: 'over' },
  doble: { icon: 'c-dice', name: 'Doble o nada',     good: 'Tus pisos dan el doble de dinero', bad: 'Cada golpe fuerte te tira un piso más', mod: { income: 2, slip: 1 } },
  prest: { icon: 'c-bill', name: 'Préstamo exprés',  good: 'Te llevas {} ahora mismo', bad: 'El jefe tendrá un 25 % más de vida', mod: { boss: 1.25 }, sum: g => 4 * g.price('cafe'), now: g => { g.cash += DEALS.prest.sum(g); } },
  taller: { icon: 'c-wrench', name: 'Reparación de emergencia', good: 'Vida al máximo y un piso sube de nivel', bad: 'Los pisos cuestan un 15 % más', mod: { price: 1.15 }, ok: g => low(g).length > 0, now: g => { g.hp = g.maxHp; const f = pick(low(g)); if (!f) return; f.lvl++; f.value += g.price(f.k, true); setGeo(f.m, floorGeo(f.k, f.lvl)); f.m.material.userData.u.uFlash.value = 1; f.sq = 0.26; } },
};
// Tres al azar, sin repetir lo ya firmado ni ofrecer lo que no serviría de nada
export function offer(g, n = 3) { const own = g.raid.deals, L = Object.keys(DEALS).filter(k => !own.includes(k) && !own.includes(DEALS[k].not) && (DEALS[k].ok?.(g) ?? true)), out = []; while (out.length < n && L.length) out.push(L.splice(Math.floor(Math.random() * L.length), 1)[0]); return out; }
export function sign(g, k) { const d = DEALS[k]; g.raid.deals.push(k); d.now?.(g); twist(g, d.mod); }
