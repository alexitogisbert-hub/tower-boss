// Banco de pruebas de la torre: ¿a cuántos pisos se rompe cada maniobra?
import { TowerSim, PHYS, drive } from '../js/tower.js';
import { PLAYER } from '../js/config.js';
const DT = 1 / 60;
for (const a of process.argv.slice(2)) { const [k, v] = a.split('='); PHYS[k] = +v; }
function run(n, steel, man) {
  const t = new TowerSim(); t.steel = steel;
  let x = 0, z = 0, vx = 0, vz = 0, lost = 0, peak = 0;
  for (let i = 0; i < n; i++) t.push({}, 0, 0, 0, 0);
  const spd = PLAYER.speed * (1 - PLAYER.weight * n);
  for (let f = 0; f < 60 * 7; f++) {
    const [ix, iz, kick] = man(f * DT, f);
    const tx = ix * spd, tz = iz * spd;
    const v = { vx, vz }; drive(v, tx, tz, n - lost, DT, PLAYER); vx = v.vx; vz = v.vz;
    if (kick) { t.kick(kick[0], kick[1], kick[2], kick[4]); if (kick[3]) { vx *= kick[3]; vz *= kick[3]; } }
    x += vx * DT; z += vz * DT;
    const b = t.step(DT, x, z, vx, vz);
    if (f > 112) peak = Math.max(peak, t.tension);
    if (b >= 0) lost += t.cut(b).length;
  }
  return [lost, peak];
}
const M = {
  'arrancar': t => [t > 1.9 ? 1 : 0, 0],
  'soltar dedo': t => [t < 2 ? 1 : 0, 0],
  'frenar suave': t => [t < 2 ? 1 : Math.max(0, 1 - (t - 2) / .7), 0],
  'giro 90': t => t < 2 ? [1, 0] : [0, 1],
  'soltar joystick medio': t => [t < 2 ? .6 : 0, 0],
  'giro 180': t => t < 2 ? [1, 0] : [-1, 0],
  'círculo lento 1.7s': t => [Math.cos(t * 3.7), Math.sin(t * 3.7)],
  'círculo rápido 1.1s': t => [Math.cos(t * 5.7), Math.sin(t * 5.7)],
  'círculo frenético .7s': t => [Math.cos(t * 9), Math.sin(t * 9)],
  'zigzag 3Hz': t => [1, Math.sin(t * 19) > 0 ? 1 : -1].map(v => v * .7),
  'golpe pequeño': (t, f) => [1, 0, f === 120 ? [0, 1, 3] : 0],
  'golpe grande': (t, f) => [1, 0, f === 120 ? [0, 1, 13, 0, .7] : 0],
  'piedra': (t, f) => [1, 0, f === 120 ? [1, 0, 11, .2, .55] : 0],
};
for (const steel of [0, 4, 10]) {
  console.log('\nCimientos', steel, '  (pisos perdidos / tensión máx)');
  const ns = [2, 4, 6, 8, 10, 12, 15, 20, 30];
  console.log(''.padEnd(24), ns.map(n => String(n).padStart(8)).join(''));
  for (const k in M) console.log(k.padEnd(24), ns.map(n => { const [l, p] = run(n, steel, M[k]); return (l ? '-' + l : p.toFixed(2)).padStart(8); }).join(''));
}
