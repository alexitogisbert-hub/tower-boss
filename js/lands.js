// Las zonas de tu ciudad, en el orden en que se compran. Todo lo que hay que tocar para añadir una está aquí.
import { PLACES } from './places.js';
import { SELVA } from './selva.js';

// at: dónde cae, en metros (la plaza de siempre es 0,0 y el norte va en negativo). Las calles que los unen están en streets.js
// casas: en los sitios cuyas casas no pegan en tierra firme, qué se pone en su lugar (letras de solidos)
// arco: colores de la puerta por la que se entra
// chip: color de su botón en el mapa, si no vale el de la puerta
// price: lo que cuesta el sitio · hard: nivel (desde 0) al que equivale su batalla; sube despacio · boss: quién la defiende · wild: quién entra además de los de siempre [tipo, peso, desde la oleada, 0]; el primero es el bicho del barrio, que no sale en ningún otro · pet: cómo se le llama en la tarjeta
// rule: la regla del barrio, tal y como se lee en su tarjeta · mod: los multiplicadores con que se cumple (PLAIN, en deals.js) · thief: carteristas a la vez
export const LANDS = [
  { at: [0, 0], th: PLACES[0], chip: '#d8442f' },
  { at: [-14, -160], th: SELVA, chip: '#2f9e57', price: 15000, hard: 8, boss: [3], wild: [['mono', 4, 0, 0]], pet: 'sus monos', news: 'Que no se te suban los monos', rule: 'Los monos trepan a tu torre: gira y salen volando' },
  { at: [48, -314], th: PLACES[3], arco: ['#8a4f2a', '#ffe2a8'], price: 25000, hard: 7.7, boss: [4], wild: [['rolo', 4, 0, 0], ['thief', 2.2, 1, 0]], pet: 'sus armadillos', thief: 3, news: 'Los armadillos embisten rodando', rule: 'Nido de carteristas: atrápalos antes de que huyan' },
  { at: [-72, -316], th: PLACES[7], arco: ['#18a5b8', '#ffffff'], casas: ['A', 'C'], price: 40000, hard: 8.5, boss: [5], wild: [['crab', 4, 0, 0]], pet: 'sus cangrejos', mod: { gust: 2.2 }, news: 'Si un cangrejo te pellizca, cojeas', rule: 'El viento del mar sopla el doble de veces' },
  { at: [56, -470], th: PLACES[4], arco: ['#8f5433', '#ffffff'], price: 60000, hard: 8.8, boss: [6], wild: [['ping', 4, 0, 0]], pet: 'sus pingüinos', mod: { grip: 0.5 }, news: 'Los pingüinos se tiran de barriga', rule: 'Suelo helado: te cuesta frenar y girar' },
  { at: [-64, -472], th: PLACES[6], arco: ['#3a4149', '#ffb52e'], price: 85000, hard: 9.1, boss: [7], wild: [['topo', 4, 0, 0]], pet: 'sus topos', mod: { crane: 1.8 }, news: 'Los topos salen bajo tus pies', rule: 'Las grúas sueltan carga: caen el doble de cajas' },
  { at: [-6, -626], th: PLACES[5], arco: ['#ff3f7e', '#ffe23d'], price: 115000, hard: 9.4, boss: [8], wild: [['pato', 3, 0, 0], ['bomb', 2.6, 0, 0]], pet: 'sus patos', news: 'Los patos de goma atacan en fila', rule: 'Bombas con patas por todas partes. También les dan a ellos' },
  { at: [54, -780], th: PLACES[2], arco: ['#3b2f6d', '#5ff2ff'], price: 150000, hard: 9.7, boss: [9], wild: [['bat', 4, 0, 0]], pet: 'sus murciélagos', mod: { rush: 1.25, cash: 1.2 }, news: 'Los murciélagos van a por la punta de la torre', rule: 'Hora punta: salen un 25 % más rápido y sueltan más dinero' },
  { at: [-66, -782], th: PLACES[1], arco: ['#2d2a4a', '#f0cf7a'], price: 200000, hard: 10, boss: [10], wild: [['palo', 3, 0, 0]], pet: 'sus palomas', mod: { price: 1.25, income: 1.4 }, news: 'Las palomas se comen tus billetes', rule: 'Zona cara: los pisos cuestan un 25 % más y dan un 40 % más' },
  { at: [-4, -936], th: PLACES[8], arco: ['#5d6382', '#5ff2ff'], casas: ['M', 'B'], price: 260000, hard: 11, boss: [11], wild: [['alien', 4, 0, 0]], pet: 'sus marcianos', mod: { firm: 1.5, foe: 1.15, hop: 6 }, news: 'Los marcianos aparecen a tu lado', rule: 'Poca gravedad: tu torre aguanta más y ellos corren más' },
];
export const CITY = 10;   // en el selector del menú, tu ciudad va detrás del nivel 10

/* ---- Lo que da cada torre plantada ---- */
const HOURS = 4;   // lo que tarda en llenarse un montón de billetes
export const cap = z => Math.round(z.v * 0.12 * (1 + 0.25 * z.up));
export const bank = (z, now = Date.now()) => Math.min(cap(z), Math.max(0, z.b + (now - z.at) / 36e5 / HOURS * cap(z)));   // si el reloj del móvil va hacia atrás, no resta
export const upPrice = z => Math.round(z.v * 0.1 * 1.4 ** z.up / 10) * 10;
export const UP_MAX = 10;
export const collect = z => { const v = Math.floor(bank(z)); z.b = 0; z.at = Date.now(); return v; };
// La torre se guarda en una línea, de abajo arriba: «cafe2 gym1 …»
export const pack = f => f.map(o => o.k + o.lvl).join(' ');
export const unpack = t => t.split(' ').filter(Boolean).map(s => [s.slice(0, -1), +s.slice(-1)]);
export const planted = (floors, value) => ({ t: pack(floors), v: Math.round(value), up: 0, p: 0, b: Math.round(value * 0.03), at: Date.now() });   // nace con algo dentro: se cobra nada más verla
// Revancha ganada con una torre mejor: se cambia la plantada y conserva los pisos que le hayas pagado
export function replant(z, floors, value) { if (value <= z.v) return false; const own = unpack(z.t), extra = z.up ? own.slice(-z.up) : [], b = bank(z); z.t = pack([...floors, ...extra.map(([k, lvl]) => ({ k, lvl }))]); z.v = Math.round(value); z.b = b; z.at = Date.now(); return true; }
export const newCity = first => ({ z: [first], paid: 0, built: false });
