// Todos los números de equilibrio del juego viven aquí.
import { t } from './text.js';

export const PLAYER = {
  speed: 7.4, accel: 30, turn: 34, brake: 24, weight: 0.007,   // weight: velocidad perdida por piso
  hp: 100, regen: 4, regenDelay: 5,
  aura: 2.2, auraDmg: 13, hitEvery: 0.36, ramMul: 1.7,
};

export const BOSS_AT = 135;       // el jefe entra en el 2:15
export const WAVE_LEN = 22.5;     // 6 oleadas encadenadas hasta el jefe
export const ROUND_LEN = BOSS_AT / 2;   // asalto a un barrio: las seis oleadas se reparten en dos rondas y la tercera es la del jefe
export const DEATH_KEEP = 0.25;   // parte del valor que se cobra al morir
export const LOOSE_TIME = 5;      // segundos que aguanta un piso caído
export const MAX_LVL = 3;
// Encarecimiento por cada piso que ya llevas: fuerte hasta el décimo y suave después.
export const priceMul = n => 1.27 ** Math.min(n, 10) * 1.12 ** Math.max(0, n - 10);
export const LVL_INC = [0, 1, 1.9, 3.2];
export const LVL_DMG = [0, 1, 1.7, 2.8];

// base: precio inicial · inc: dólares por segundo · w: frecuencia con que aparece su plataforma
// unlock: capital que cuesta desbloquearlo (sin unlock, disponible desde el principio)
export const FLOORS = {
  cafe:   { name: 'Café',       color: '#ff3b30', base: 25,  inc: 3,   w: 5, desc: 'Hace caja sin parar y el chorro frena a quien pilla.' },
  gym:    { name: 'Gimnasio',   color: '#ffd400', base: 40,  inc: 1,   w: 3, desc: 'La torre pega más rápido. Y llueven pesas.' },
  casino: { name: 'Casino',     color: '#e0249a', base: 55,  inc: 2,   w: 3, desc: 'Más golpes críticos y una música que atonta.' },
  bank:   { name: 'Banco',      color: '#22a565', base: 65,  inc: 1,   w: 3, desc: 'Los de debajo rinden más. Tira lingotes que explotan.' },
  pizza:  { name: 'Pizzería',   color: '#f2782a', base: 45,  inc: 2.2, w: 3, unlock: 800,   desc: 'Lanza pizzas que dan la vuelta y vuelven a pegar.' },
  ice:    { name: 'Heladería',  color: '#ff8fc0', base: 60,  inc: 2,   w: 3, unlock: 2500,  desc: 'Bolazos de helado que dejan tieso a medio grupo.' },
  clinic: { name: 'Clínica',    color: '#2fc6a4', base: 70,  inc: 1.5, w: 2, unlock: 5000,  desc: 'Te pone una tirita cada pocos segundos.' },
  tesla:  { name: 'Torre Tesla', short: 'Tesla', color: '#19c8e0', base: 80, inc: 2, w: 3, unlock: 9000, desc: 'El calambre salta de uno a otro, hasta cinco.' },
  disco:  { name: 'Discoteca',  color: '#8a3ffc', base: 85,  inc: 2.5, w: 3, unlock: 15000, desc: 'Láseres girando a tu alrededor toda la noche.' },
  hotel:  { name: 'Hotel',      color: '#3f6fd8', base: 130, inc: 7,   w: 2, unlock: 22000, desc: 'El que más dinero da. Y sí, caen maletas.' },
  heli:   { name: 'Helipuerto', color: '#ff7a1a', base: 95,  inc: 2.5, w: 3, unlock: 32000, desc: 'Drones que te siguen y disparan por su cuenta.' },
  pet:    { name: 'Tienda de Mascotas', short: 'Mascotas', color: '#a8643a', base: 100, inc: 2.5, w: 3, unlock: 45000, desc: 'Suelta a los perros y ellos se encargan.' },
  rocket: { name: 'Fábrica de Cohetes', short: 'Cohetes', color: '#6f7f99', base: 120, inc: 2, w: 3, unlock: 70000, desc: 'Cohetes que buscan solos. Y menudo bombazo.' },
};
export const shortName = k => FLOORS[k].short || FLOORS[k].name;
export const GYM_SPEED = 0.22, BANK_MULT = 0.25, CASINO_CRIT = 0.1, BASE_CRIT = 0.05;

// Mejoras permanentes. 'per' es lo que suma cada nivel; 'fmt' cómo se enseña el total; 'from', niveles que hay que superar para verla.
export const UPGRADES = {
  steel:  { name: 'Cimientos',   max: 10, base: 300, growth: 1.75, per: 1,     desc: 'La torre aguanta más meneo' },
  power:  { name: 'Golpe',       max: 10, base: 300, growth: 1.7,  per: 0.12,  desc: 'Pegas más fuerte', fmt: l => `+${l * 12} %` },
  health: { name: 'Vida',        max: 10, base: 250, growth: 1.65, per: 10,    desc: 'Aguantas más golpes', fmt: l => `${100 + l * 10}` },
  magnet: { name: 'Imán',        from: 1, max: 10, base: 250, growth: 1.65, per: 0.62,  desc: 'Recoges desde más lejos', fmt: l => `+${l * 23} %` },
  income: { name: 'Ingresos',    from: 1, max: 10, base: 400, growth: 1.75, per: 0.05,  desc: 'Tus pisos ganan más', fmt: l => `+${l * 5} %` },
  seed:   { name: 'Ahorros',     from: 2, max: 10, base: 200, growth: 1.6,  per: 25,    desc: 'Empiezas con algo en el bolsillo', fmt: l => `+$${l * 25}` },
  haggle: { name: 'Regateo',     from: 2, max: 8,  base: 500, growth: 1.8,  per: 0.03,  desc: 'Te hacen precio en cada piso', fmt: l => `-${l * 3} %` },
  speed:  { name: 'Velocidad',   from: 3, max: 6,  base: 500, growth: 2,    per: 0.025, desc: 'Corres más rápido', fmt: l => `+${l * 2.5} %`.replace('.', ',') },
  rescue: { name: 'Rescate',     from: 3, max: 5,  base: 400, growth: 2.1,  per: 0.7,   desc: 'Más tiempo para recoger lo que se cae', fmt: l => `${(5 + l * 0.7).toFixed(1).replace('.', ',').replace(',0', '')} s` },
  whip:   { name: 'Latigazo',    from: 2, max: 8,  base: 300, growth: 1.7,  per: 0.2,   desc: 'La torre pega más al dar el latigazo', fmt: l => `+${l * 20} %` },
};
export const upCost = (k, lvl) => Math.round(UPGRADES[k].base * UPGRADES[k].growth ** lvl / 10) * 10;
// Nivel permanente de cada negocio: más dinero y más daño de ese piso en todas las partidas.
export const MASTER = { max: 10, per: 0.06, growth: 1.65 };
export const masterCost = (k, lvl) => Math.round((150 + FLOORS[k].base * 4 + (FLOORS[k].unlock || 0) * 0.02) * MASTER.growth ** lvl / 10) * 10;

// Cada portador tiene algo que los otros no: perk es lo que se lee en su tarjeta y lo demás, lo que hace. En la Torre infinita no cuentan
export const CARRIERS = {
  bici: { name: 'Repartidor', cap: 12, cost: 0,     desc: 'Autónomo: no tiene a quién quejarse.', perk: 'Recoge un 50 % más de dinero', tips: 1.5 },
  sumo: { name: 'Sumo',       cap: 20, cost: 15000,  desc: 'Desayuna dos veces. Se le nota.', perk: 'Los golpes mueven la torre la mitad', guard: 0.5 },
  exo:  { name: 'Exoesqueleto', cap: 30, cost: 90000, desc: 'Ni suda ni pide aumento.', perk: 'Corre un 15 % más y el peso no le frena', speed: 1.15, light: true, firm: 1.4, guard: 1.4 },   // firm: a más velocidad, más bandazo; esto lo compensa. guard lo deshace en los golpes, que son cosa del Sumo
};
// Latigazo: base más lo que suma cada piso según su nivel y su negocio. Mientras cargas, y hasta 'secs' segundos después, la torre aguanta 'hold' más; durante el latigazo no se rompe
export const WHIP = { base: 34, floor: 15, boss: 1.25, stun: 1.2, hold: 0.8, secs: 1.2, cd: 1.6 };

// Torre infinita: sin tope de pisos, sin jefe y sin mejoras. Todos juegan con lo mismo, para que los metros se puedan comparar.
export const INF = {
  floor: 3,                      // metros que cuenta cada piso
  cash: 90,                      // dinero para arrancar: los tres primeros pisos salen seguidos
  steel: 9, taper: -0.25,        // aguante de la torre (como Cimientos) y dónde parte: en negativo, por abajo
  chain: 0.35,                   // lo tocado que tiene que ir un piso para que lo arrastre el de encima (0,7 en los niveles)
  half: 0.5, from: 6,            // se acaba si cae de golpe esta parte de la torre, a partir de tantos pisos
  loose: 3, dmg: 0.6,            // segundos para rescatar un piso y daño que recibes
  up: 1.12, up2: 1.01,           // encarecimiento por piso: los ocho primeros y los demás
  heat: 18, max: 14,             // cada cuántos segundos sube la dificultad un nivel, y hasta cuál
  pay: 25, step: 30,             // capital por metro · metros entre marcas cuando no hay récord que batir
};
export const infPrice = n => INF.up ** Math.min(n, 8) * INF.up2 ** Math.max(0, n - 8);

// kick: fuerza con que sacude la torre · at: altura del golpe (0 base, 1 punta)
export const ENEMIES = {
  rival:     { hp: 12,  spd: 4.0, r: 0.5,  dmg: 5,  kick: 2.5, cash: 3,  scale: 1.1 },
  gang:      { hp: 28,  spd: 3.7, r: 0.5,  dmg: 9,  kick: 4.5, cash: 5,  scale: 1.15 },
  inspector: { hp: 24,  spd: 3.1, r: 0.5,  dmg: 7,  kick: 3.5, cash: 6, scale: 1.15, ranged: true },
  case:      { hp: 46,  spd: 5.0, r: 0.6,  dmg: 11,  kick: 6,   cash: 8, scale: 1.15, hop: true },
  bomb:      { hp: 26,  spd: 4.7, r: 0.55, dmg: 16, kick: 10,  cash: 7,  scale: 1.15, bomb: true },
  thief:     { hp: 60,  spd: 5.6, r: 0.5,  dmg: 0,  kick: 1.5, cash: 10, scale: 1.15, thief: true },
  mono:      { hp: 30,  spd: 5.2, r: 0.45, dmg: 0,  kick: 3.2, cash: 7,  scale: 1.1, climb: true },   // trepa a la torre y la zarandea
  // Los bichos de tu ciudad, uno por barrio. Cómo se mueve cada uno está en wild.js
  rolo:      { hp: 46,  spd: 3.6, r: 0.55, dmg: 10, kick: 6,   cash: 8,  scale: 1.15 },
  crab:      { hp: 42,  spd: 4.5, r: 0.6,  dmg: 7,  kick: 4,   cash: 7,  scale: 1.0, pinch: 1 },   // segundos que te deja cojeando
  ping:      { hp: 36,  spd: 3.4, r: 0.5,  dmg: 8,  kick: 5.5, cash: 7,  scale: 1.1 },
  topo:      { hp: 36,  spd: 4.8, r: 0.5,  dmg: 8,  kick: 6,   cash: 8,  scale: 1.15 },
  pato:      { hp: 22,  spd: 4.5, r: 0.5,  dmg: 6,  kick: 3,   cash: 3,  scale: 1.0, pack: 4 },   // salen en filas de cuatro
  bat:       { hp: 28,  spd: 5.4, r: 0.5,  dmg: 6,  kick: 4,   cash: 7,  scale: 1.3 },
  palo:      { hp: 36,  spd: 5.0, r: 0.5,  dmg: 0,  kick: 0,   cash: 6,  scale: 1.2 },
  alien:     { hp: 38,  spd: 3.4, r: 0.5,  dmg: 8,  kick: 4.5, cash: 8,  scale: 1.1 },
  van:       { hp: 190, spd: 4.4, r: 1.15, dmg: 10, kick: 6,  cash: 0,  scale: 1.15, big: true, van: true },   // solo sale como sorpresa: cruza la plaza y se va
  brute:     { hp: 170, spd: 2.5, r: 1.0,  dmg: 20, kick: 13,  cash: 25, scale: 1.2, big: true },
};
export const BOSS = [
  { hp: 7500, spd: 3.0, r: 1.7, dmg: 20, kick: 14, cash: 180, scale: 2.1, moves: ['charge', 'slam', 'call'] },
  { hp: 10000, spd: 3.0, r: 1.6, dmg: 20, kick: 14, cash: 260, scale: 2.1, moves: ['fan', 'slam', 'charge', 'slam'] },
  { hp: 13000, spd: 3.2, r: 1.8, dmg: 24, kick: 15, cash: 380, scale: 2.2, moves: ['slam', 'charge', 'fan', 'call'] },
  { hp: 11000, spd: 3.1, r: 1.8, dmg: 20, kick: 13, cash: 420, scale: 2.0, moves: ['charge', 'hang', 'slam', 'pets'] },   // Don Gorilón, el de la Selva
  // Los demás jefes de tu ciudad. El primer ataque de cada uno es solo suyo (MOVES, en wild.js); 'pets' llama a los bichos del barrio
  { hp: 12000, spd: 3.3, r: 1.8, dmg: 18, kick: 12, cash: 420, scale: 2.0, moves: ['stampede', 'slam', 'pets'] },   // Búfalo Billete
  { hp: 12000, spd: 2.8, r: 1.9, dmg: 20, kick: 13, cash: 430, scale: 1.9, moves: ['ink', 'slam', 'pets', 'charge'] },   // Capitán Pulpo
  { hp: 12000, spd: 3.0, r: 1.9, dmg: 20, kick: 13, cash: 440, scale: 2.0, moves: ['snow', 'slam', 'pets', 'charge'] },   // Yeti Montaña
  { hp: 12000, spd: 2.9, r: 1.9, dmg: 20, kick: 13, cash: 450, scale: 2.0, moves: ['quake', 'charge', 'rain', 'pets'] },   // Don Bulldozer
  { hp: 12000, spd: 2.8, r: 1.8, dmg: 20, kick: 13, cash: 460, scale: 1.8, moves: ['trunk', 'slam', 'pets', 'charge'] },   // Doña Trompa
  { hp: 12000, spd: 3.0, r: 1.8, dmg: 20, kick: 13, cash: 470, scale: 1.95, moves: ['beat', 'slam', 'pets', 'charge'] },   // DJ Búho
  { hp: 12000, spd: 3.2, r: 1.7, dmg: 21, kick: 13, cash: 480, scale: 2.05, moves: ['dive', 'charge', 'fan', 'pets'] },   // Don Tiburón
  { hp: 12000, spd: 3.0, r: 1.9, dmg: 21, kick: 13, cash: 500, scale: 1.9, moves: ['beam', 'fan', 'slam', 'pets'] },   // El Casero Cósmico
];
// Un nivel, una amenaza nueva. Lo que entra en un nivel se queda en todos los siguientes.
// [tipo, peso, desde la oleada, desde el nivel]
export const MIX = [
  ['rival', 5, 0, 0], ['gang', 3, 1, 0], ['brute', 0.5, 2, 0],
  ['inspector', 1.8, 1, 1], ['case', 1.8, 1, 2], ['bomb', 1.5, 1, 3], ['thief', 0.8, 1, 5],
];
// Derrape: con la torre torcida a más de 'at' de su límite durante 'secs' segundos, los billetes que recoges valen 'mul' veces más durante 'last'.
// Al bambolearse pasa por el centro en cada vaivén: 'gap' es lo que puede estar derecha sin que se corte la cuenta
export const DRIFT = { at: 0.65, gap: 0.4, secs: 1.8, last: 5, mul: 2, rest: 2 };
// Combos, derrape y sorpresas dan ventaja: desde el nivel 2 los enemigos aguantan este tanto más, para que ganar cueste parecido a antes
export const TOUGH = 1.15;
// Sorpresas: salen de una ruleta que gira 'spin' segundos y se queda 'stop' enseñando lo que ha tocado, con el juego a 'slow' de su velocidad. n: cuántas por partida · oro y mala: probabilidad de súper buena y de mala. Como mucho una mala por partida, y ninguna en el nivel 1
export const LUCK = { n: [1, 2, 2, 3], oro: 0.18, mala: 0.28, spin: 1.5, stop: 0.4, slow: 0.2 };
// secs: lo que duran · pay: lo que reparten, en cafés al precio del momento · luck: 'oro' súper buena, 'mala', y sin nada, buena
export const EVENTS = {
  rain: { name: '¡Llueven billetes!', sub: 'Corre a por ellos',            secs: 7,  pay: 4, n: 64 },
  van:  { name: '¡Furgón blindado!',  sub: 'Reviéntalo antes de que escape', secs: 14, pay: 8 },
  dark: { name: '¡Apagón!',           sub: 'A oscuras sueltan el doble',   secs: 10 },
  sale: { name: '¡Rebajas!',          sub: 'Construir cuesta la mitad',    secs: 12, off: 0.5 },
  gift: { name: '¡Piso gratis!',      sub: 'Cógelo antes de que lo rompan', secs: 14, last: 9 },   // last: segundos que aguanta en el suelo
  herd: { name: '¡Estampida!',        sub: 'Dales un latigazo',            secs: 13, pay: 8, rows: 6, n: 4, spd: 5.6 },
  star: { name: '¡Imparable!',        sub: 'Atropella a todo el mundo',    secs: 8, speed: 1.25 },
  jack: { name: '¡Premio gordo!',     sub: 'Coge todo lo que puedas',      secs: 8, pay: 36, n: 130, luck: 'oro' },
  boost: { name: '¡Subidón!',         sub: 'Toda la torre al nivel máximo', secs: 6, luck: 'oro' },
  free: { name: '¡Barra libre!',      sub: 'Construir es gratis',          secs: 12, off: 0, luck: 'oro' },
  tax:  { name: '¡Hacienda!',         sub: 'Gasta ya: se lleva la mitad',  secs: 7, take: 0.5, luck: 'mala' },
  quake: { name: '¡Terremoto!',       sub: 'No corras o se cae la torre',  secs: 7, wait: 1.2, each: 0.5, kick: [1, 1.6], luck: 'mala' },   // kick: sacudida quieto y lo que suma cada m/s. Quieto no tira ni 18 pisos; a tope, casi seguro desde 8
  strike: { name: '¡Huelga!',         sub: 'Nadie trabaja: usa el latigazo', secs: 8, luck: 'mala' },
};
export const WIND_AT = 4, SAFES_AT = 6, ELITE_AT = 7, TWIN_AT = 8;   // nivel (desde 0) en que entra cada peligro
export const NEWS = ['Don Fajardo quiere su parte', 'Llega la inspección', 'Maletines con muelles', 'Bombas con patas', 'Se levanta viento', 'Carteristas sueltos', 'Caen cajas fuertes', 'Matones bañados en oro', 'Dos jefes a la vez'];
export const news = z => NEWS[z] || 'Todo junto y sin descanso';
// Cómo crece todo con el nivel (z desde 0). La vida sube más deprisa que las mejoras: hay que invertir para avanzar.
export const LAST = 7.6;   // tope para los niveles 9 y 10: traen dos jefes y son la puerta de la ciudad, no un muro
export const zoneScale = z => ({ hp: 1 + 0.3 * z + 0.017 * z * z, cash: 1 + 0.2 * z, dmg: 1 + 0.11 * z, kick: 1 + 0.04 * z, price: 1 + 0.22 * z });
for (const list of [FLOORS, UPGRADES, CARRIERS]) for (const o of Object.values(list)) for (const k of ['name', 'short', 'desc', 'perk']) if (o[k]) o[k] = t(o[k]);
