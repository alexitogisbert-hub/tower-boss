// Los efectos se sintetizan aquí mismo. La música son tres canciones de music/ (CC0) y solo se descarga la que toca, si la música está puesta.
let ac, master, noise, on = true, songs = true;
const last = {};
export const audio = {
  init() {
    if (ac) { if (ac.state !== 'running') ac.resume?.(); return; }
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;   // sin un toque previo el navegador no deja sonar
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ac.destination);
      master = ac.createGain(); master.gain.value = on ? 0.55 : 0; master.connect(comp); tune();
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch { ac = null; }
  },
  set(v, m) { on = v; songs = m; if (master) master.gain.setTargetAtTime(v ? 0.55 : 0, ac.currentTime, 0.03); tune(); },
  pause(p) { if (ac) p ? ac.suspend() : ac.resume(); },
  // 0 menú · 1 partida · 2 jefe · 3 silencio. «boss»: la partida tiene jefe
  music(k, b = false) { want = k; boss = b; clearTimeout(ahead); tune(); },
  play(name, v = 1) {
    if (!ac || !on || ac.state !== 'running') return;
    const t = ac.currentTime, gap = GAP[name] ?? 0.04; if (t - (last[name] || 0) < gap) return; last[name] = t; SFX[name]?.(t, v);
  },
};
/* ---- Música ---- */
// Cada archivo repite un trozo del final delante y del principio detrás: con PAD segundos de margen la vuelta no se nota, meta el navegador el silencio que meta.
const SONGS = [['music/menu.mp3', 73.84617], ['music/partida.mp3', 86.70968], ['music/jefe.mp3', 81.23077]], PAD = 0.1, VOL = 0.2, files = [];
let want = 3, aim = 3, now = null, boss = false, ahead;
const file = k => files[k] ||= fetch(SONGS[k][0]).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(e => { files[k] = null; throw e; });
function hush(secs) { if (!now) return; const { s, g } = now, t = ac.currentTime; now = null; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.setTargetAtTime(0, t, secs / 4); s.stop(t + secs * 1.5); }
async function tune() {
  const k = ac && songs ? want : 3; if (k === aim) return; aim = k;
  if (k === 3) return hush(0.5);
  if (now?.k === k) return;
  try {
    const b = await ac.decodeAudioData((await file(k)).slice(0)); if (aim !== k || now?.k === k) return;   // ya ha cambiado el momento
    hush(0.6); const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + (k === 2 ? 0.9 : 0.1); s.buffer = b; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + SONGS[k][1];   // la del jefe espera a que acabe su aviso
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(VOL, t + 0.25); s.connect(g).connect(ac.destination); s.start(t, PAD); now = { k, s, g };
    if (boss) ahead = setTimeout(() => songs && file(2).catch(() => {}), 60e3);   // la del jefe se baja con la partida en marcha, para que entre a tiempo
  } catch { if (aim === k) aim = 3; }   // sin conexión: se juega sin música y se prueba en el siguiente cambio
}
const GAP = { cash: 0.045, hit: 0.05, boom: 0.08, creak: 0.28, shot: 0.07, zap: 0.1, step: 0.2, laser: 0.14, bite: 0.12, firework: 0.12, swoosh: 0.12, note: 0.02, heal: 0.2 };
function tone(t, f0, f1, dur, type = 'square', g = 0.2, out = master) { const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + 0.006); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(a).connect(out); o.start(t); o.stop(t + dur + 0.02); }
function hiss(t, dur, freq, g = 0.3, type = 'lowpass', f1 = freq, out = master, q = 0.8) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (f1 !== freq) f.frequency.exponentialRampToValueAtTime(f1, t + dur); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(a).connect(out); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02); }
let combo = 0, comboT = 0, streak = 0, streakT = -99;
const SFX = {
  cash(t) { combo = t - comboT < 0.5 ? Math.min(combo + 1, 14) : 0; comboT = t; const f = 720 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33][combo] / 12); tone(t, f, f, 0.09, 'triangle', 0.16); tone(t + 0.03, f * 1.5, f * 1.5, 0.08, 'sine', 0.08); },
  hit(t, v) { tone(t, 230 * v, 70, 0.1, 'square', 0.13); hiss(t, 0.07, 2400, 0.22); },
  kill(t) { tone(t, 420, 900, 0.09, 'triangle', 0.13); hiss(t, 0.1, 1200, 0.2); },
  land(t) { tone(t, 150, 42, 0.28, 'sine', 0.6); hiss(t, 0.18, 700, 0.4); tone(t + 0.05, 520, 780, 0.16, 'triangle', 0.16); tone(t + 0.12, 780, 1040, 0.2, 'triangle', 0.14); },
  // Compra: un «pop» y dos toques de campanita. Al encadenar compras sube de tono; las grandes (v = 2) llevan una nota más
  buy(t, v) {
    streak = t - streakT < 9 ? Math.min(streak + 1, 7) : 0; streakT = t; const f = 523.25 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][streak] / 12), bell = (d, k, g, l) => { tone(t + d, f * k, f * k, l, 'sine', g); tone(t + d, f * k * 3.93, f * k * 3.93, 0.06, 'sine', g * 0.3); };
    tone(t, 360, 980, 0.05, 'sine', 0.2); bell(0.035, 1, 0.17, 0.16); bell(0.105, 1.5, 0.19, v > 1 ? 0.2 : 0.3); if (v > 1) bell(0.175, 2, 0.17, 0.36);
  },
  fall(t) { tone(t, 700, 90, 0.7, 'sawtooth', 0.13); hiss(t, 0.5, 900, 0.3, 'lowpass', 200); },
  crash(t) { hiss(t, 0.45, 1800, 0.5, 'lowpass', 150); tone(t, 90, 30, 0.4, 'sine', 0.5); },
  combo(t) { [659, 988, 1319].forEach((f, i) => { tone(t + i * 0.055, f, f, 0.2, 'triangle', 0.12); tone(t + i * 0.055, f * 2, f * 2, 0.1, 'sine', 0.05); }); },
  drift(t) { hiss(t, 0.3, 1800, 0.3, 'bandpass', 5200, master, 2); tone(t, 260, 1040, 0.2, 'sawtooth', 0.08); tone(t + 0.17, 1046, 1046, 0.24, 'triangle', 0.16); },
  tick(t, v) { tone(t, 520 + v * 420, 520 + v * 420, 0.06, 'square', 0.1); tone(t, 260 + v * 210, 260 + v * 210, 0.05, 'triangle', 0.16); },
  gira(t) { tone(t, 180, 720, 0.4, 'sawtooth', 0.06); tone(t, 90, 360, 0.4, 'triangle', 0.2); hiss(t, 0.4, 1800, 0.18); },
  golpe(t) { tone(t, 170, 36, 0.5, 'sine', 0.75); hiss(t, 0.22, 900, 0.5); hiss(t, 0.5, 5000, 0.12, 'highpass'); },
  jack(t) { [659, 784, 988, 1318].forEach((f, i) => { tone(t + i * 0.07, f, f, 0.14, 'square', 0.08); tone(t + i * 0.07, f / 2, f / 2, 0.16, 'triangle', 0.16); }); for (let i = 0; i < 12; i++) tone(t + 0.32 + i * 0.055, i % 2 ? 2093 : 1568, i % 2 ? 2093 : 1568, 0.07, 'triangle', 0.13); tone(t + 0.32, 659, 659, 0.8, 'sawtooth', 0.04); hiss(t + 0.3, 0.8, 6000, 0.16, 'highpass'); },
  flop(t) { [311, 294, 277].forEach((f, i) => { tone(t + i * 0.19, f, f * 0.97, 0.17, 'sawtooth', 0.09); tone(t + i * 0.19, f / 2, f / 2, 0.17, 'triangle', 0.2); }); tone(t + 0.57, 262, 196, 0.6, 'sawtooth', 0.1); tone(t + 0.57, 131, 98, 0.6, 'triangle', 0.24); },
  event(t) { [0, 0.13, 0.26].forEach((d, i) => { tone(t + d, i === 1 ? 740 : 988, i === 1 ? 740 : 988, 0.12, 'square', 0.08); tone(t + d, i === 1 ? 370 : 494, i === 1 ? 370 : 494, 0.12, 'triangle', 0.14); }); },
  thud(t) { tone(t, 120, 50, 0.14, 'sine', 0.35); hiss(t, 0.08, 800, 0.2); },
  creak(t, v) { tone(t, 180 + v * 90, 120 + v * 130, 0.22, 'sawtooth', 0.05 + v * 0.05); },
  swoosh(t) { hiss(t, 0.34, 700, 0.3, 'bandpass', 2600, master, 1.8); },
  whip(t) { hiss(t, 0.65, 500, 0.7, 'bandpass', 3800, master, 1.6); tone(t + 0.1, 200, 900, 0.4, 'sawtooth', 0.12); tone(t + 0.45, 160, 40, 0.3, 'sine', 0.6); },
  boom(t) { hiss(t, 0.35, 1500, 0.5, 'lowpass', 120); tone(t, 130, 35, 0.32, 'sine', 0.5); },
  shot(t) { tone(t, 620, 260, 0.07, 'square', 0.05); },
  zap(t) { tone(t, 1900, 200, 0.16, 'sawtooth', 0.09); hiss(t, 0.12, 5000, 0.14, 'highpass'); },
  wave(t) { tone(t, 330, 660, 0.25, 'sine', 0.15); tone(t + 0.05, 495, 990, 0.25, 'sine', 0.1); },
  hurt(t) { tone(t, 300, 110, 0.2, 'sawtooth', 0.22); hiss(t, 0.12, 900, 0.3); },
  charge(t) { tone(t, 300, 1200, 0.25, 'triangle', 0.14); },
  boss(t) { [98, 98, 92, 73].forEach((f, i) => { tone(t + i * 0.24, f, f, 0.34, 'sawtooth', 0.24); tone(t + i * 0.24, f * 1.5, f * 1.5, 0.34, 'square', 0.1); }); },
  wave2(t) { tone(t, 392, 392, 0.12, 'square', 0.1); tone(t + 0.12, 523, 523, 0.2, 'square', 0.1); },
  win(t) { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => { tone(t + i * 0.1, f, f, 0.3, 'triangle', 0.2); tone(t + i * 0.1, f / 2, f / 2, 0.3, 'square', 0.07); }); },
  lose(t) { [392, 349, 311, 196].forEach((f, i) => tone(t + i * 0.2, f, f * 0.97, 0.4, 'triangle', 0.2)); },
  note(t, i) { const f = 392 * 2 ** ([0, 2, 4, 7, 9][i % 5] / 12 + Math.floor(i / 5) / 2.2); tone(t, f, f, 0.22, 'triangle', 0.2); tone(t, f * 2, f * 2, 0.12, 'sine', 0.08); },
  crown(t) { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => { tone(t + (i < 3 ? 0 : 0.14), f, f, i < 3 ? 0.18 : 0.95, 'triangle', 0.13); tone(t + (i < 3 ? 0 : 0.14), f / 2, f / 2, 0.6, 'sawtooth', 0.035); }); hiss(t, 1.1, 6000, 0.22, 'highpass'); },
  firework(t) { hiss(t, 0.5, 2600, 0.24, 'lowpass', 300); tone(t, 170, 50, 0.2, 'sine', 0.25); hiss(t + 0.12, 0.5, 6500, 0.07, 'highpass'); },
  freeze(t) { tone(t, 1500, 2600, 0.18, 'sine', 0.12); hiss(t, 0.2, 6000, 0.15, 'highpass'); },
  heal(t) { tone(t, 660, 660, 0.12, 'sine', 0.14); tone(t + 0.08, 990, 990, 0.2, 'sine', 0.12); },
  laser(t) { tone(t, 1300, 700, 0.09, 'sawtooth', 0.035); },
  bite(t) { tone(t, 520, 230, 0.07, 'square', 0.08); hiss(t, 0.04, 2200, 0.14); },
  fuse(t) { hiss(t, 0.9, 4200, 0.16, 'highpass', 7500); [0, 0.24, 0.44, 0.6, 0.73, 0.84].forEach(d => tone(t + d, 1250, 1250, 0.05, 'square', 0.07)); },
  wind(t) { hiss(t, 3.6, 420, 0.5, 'bandpass', 1300, master, 2.2); hiss(t + 1.1, 2.2, 900, 0.4, 'bandpass', 500, master, 3); },
  tap(t) { tone(t, 500, 760, 0.07, 'triangle', 0.16); },
  deny(t) { tone(t, 180, 140, 0.14, 'square', 0.12); },
};
