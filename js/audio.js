// Sonido sintetizado: nada que descargar.
let ac, master, music, noise, on = true, step = 0, next = 0, timer = 0, mode = 0, zone = 0;
const last = {};
export const audio = {
  init() {
    if (ac) { ac.resume?.(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ac.destination);
      master = ac.createGain(); master.gain.value = on ? 0.55 : 0; master.connect(comp);
      music = ac.createGain(); music.gain.value = 0.34; music.connect(master);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      next = ac.currentTime + 0.1; timer = setInterval(sched, 60);
    } catch { ac = null; }
  },
  set(v) { on = v; if (master) master.gain.setTargetAtTime(v ? 0.55 : 0, ac.currentTime, 0.03); },
  pause(p) { if (ac) p ? ac.suspend() : ac.resume(); },
  music(m, z = zone) { mode = m; zone = z % 3; },      // 0 menú · 1 partida · 2 jefe · 3 silencio
  play(name, v = 1) {
    if (!ac || !on || ac.state !== 'running') return;
    const t = ac.currentTime, gap = GAP[name] ?? 0.04; if (t - (last[name] || 0) < gap) return; last[name] = t; SFX[name]?.(t, v);
  },
};
const GAP = { cash: 0.045, hit: 0.05, boom: 0.08, creak: 0.28, shot: 0.07, zap: 0.1, step: 0.2, laser: 0.14, bite: 0.12, firework: 0.12, note: 0.02, heal: 0.2 };
function tone(t, f0, f1, dur, type = 'square', g = 0.2, out = master) { const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + 0.006); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(a).connect(out); o.start(t); o.stop(t + dur + 0.02); }
function hiss(t, dur, freq, g = 0.3, type = 'lowpass', f1 = freq, out = master, q = 0.8) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (f1 !== freq) f.frequency.exponentialRampToValueAtTime(f1, t + dur); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(a).connect(out); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02); }
let combo = 0, comboT = 0;
const SFX = {
  cash(t) { combo = t - comboT < 0.5 ? Math.min(combo + 1, 14) : 0; comboT = t; const f = 720 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33][combo] / 12); tone(t, f, f, 0.09, 'triangle', 0.16); tone(t + 0.03, f * 1.5, f * 1.5, 0.08, 'sine', 0.08); },
  hit(t, v) { tone(t, 230 * v, 70, 0.1, 'square', 0.13); hiss(t, 0.07, 2400, 0.22); },
  kill(t) { tone(t, 420, 900, 0.09, 'triangle', 0.13); hiss(t, 0.1, 1200, 0.2); },
  land(t) { tone(t, 150, 42, 0.28, 'sine', 0.6); hiss(t, 0.18, 700, 0.4); tone(t + 0.05, 520, 780, 0.16, 'triangle', 0.16); tone(t + 0.12, 780, 1040, 0.2, 'triangle', 0.14); },
  up(t) { [523, 659, 784, 1046].forEach((f, i) => tone(t + i * 0.06, f, f, 0.2, 'triangle', 0.15)); },
  fall(t) { tone(t, 700, 90, 0.7, 'sawtooth', 0.13); hiss(t, 0.5, 900, 0.3, 'lowpass', 200); },
  crash(t) { hiss(t, 0.45, 1800, 0.5, 'lowpass', 150); tone(t, 90, 30, 0.4, 'sine', 0.5); },
  thud(t) { tone(t, 120, 50, 0.14, 'sine', 0.35); hiss(t, 0.08, 800, 0.2); },
  creak(t, v) { tone(t, 180 + v * 90, 120 + v * 130, 0.22, 'sawtooth', 0.05 + v * 0.05); },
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
const SCALES = [[0, 3, 5, 7, 10], [0, 2, 5, 7, 9], [0, 3, 6, 7, 10]], ROOT = [110, 98, 82.4], PROG = [[0, 0, 5, 7], [0, 9, 5, 7], [0, 0, 3, -2]];
function sched() {
  if (!ac || ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + 0.05;
  while (next < ac.currentTime + 0.18) {
    const bpm = mode === 2 ? 150 : mode === 1 ? 128 : 100, s = step % 16, bar = (step >> 4) % 4, root = ROOT[zone] * 2 ** (PROG[zone][bar] / 12), sc = SCALES[zone];
    if (mode < 3 && on) {
      if (mode) { if (s % 4 === 0) tone(next, 140, 42, 0.16, 'sine', 0.75, music); if (s % 8 === 4) hiss(next, 0.13, 1800, 0.5, 'highpass', 1800, music); if (s % 2 === 0 || mode === 2) hiss(next, 0.035, 7000, 0.2, 'highpass', 7000, music); }
      if ([0, 3, 6, 8, 11, 14].includes(s)) tone(next, root, root, 0.18, mode === 2 ? 'sawtooth' : 'triangle', mode ? 0.42 : 0.3, music);
      const n = (s * 7 + bar * 3) % 11; if (n < (mode ? 5 : 3)) { const f = root * 4 * 2 ** (sc[n % 5] / 12); tone(next, f, f, 0.14, 'square', 0.085, music); }
    }
    next += 60 / bpm / 4; step++;
  }
}
