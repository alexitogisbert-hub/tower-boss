// La banda del juego. Tres temas escritos nota a nota: a es la estrofa, b el estribillo y j lo que suena con el jefe.
// Melodía: nota.duración en semicorcheas, '-' es silencio, '|' separa compases (cada uno suma 16).
const SONGS = [
  { // Rumba de barrio, en la menor con cadencia andaluza
    bpm: [98, 118, 136], swing: 0,
    a: ['Am G F E Am G F E', `a4.3 b4.1 c5.4 b4.2 a4.2 e5.4 | d5.3 c5.1 b4.4 g4.2 a4.2 b4.4 | c5.3 b4.1 a4.4 f4.2 g4.2 a4.4 | g#4.4 b4.2 g#4.2 e4.6 -.2
      | a4.3 b4.1 c5.4 d5.2 e5.2 a5.4 | g5.3 f5.1 e5.2 d5.2 b4.4 d5.4 | c5.2 d5.2 e5.2 f5.2 e5.2 d5.2 c5.2 a4.2 | b4.2 c5.2 b4.2 g#4.2 e4.4 -.4`],
    b: ['Dm Dm Am Am F E Am E', `f5.6 e5.2 d5.4 a4.4 | d5.2 e5.2 f5.2 g5.2 a5.6 -.2 | e5.6 d5.2 c5.4 a4.4 | c5.2 d5.2 e5.2 c5.2 a4.6 -.2
      | a5.3 g5.1 f5.4 e5.2 f5.2 a5.4 | g#5.3 f5.1 e5.4 b4.2 d5.2 e5.4 | c5.2 b4.2 a4.2 b4.2 c5.2 d5.2 e5.4 | e5.2 f5.2 e5.2 d5.2 b4.4 g#4.4`],
    j: ['Am Am F E Am G F E', `a4.2 a4.2 c5.2 a4.2 e5.2 d5.2 c5.2 b4.2 | a4.2 a4.2 c5.2 e5.2 a5.4 g#5.4 | f5.2 f5.2 a5.2 f5.2 c5.2 d5.2 f5.4 | e5.3 f5.1 e5.2 d5.2 b4.2 g#4.2 e4.4
      | a5.2 e5.2 c5.2 e5.2 a5.2 b5.2 c6.4 | b5.2 g5.2 d5.2 g5.2 b5.4 g5.4 | a5.2 f5.2 c5.2 f5.2 a5.2 g5.2 f5.4 | g#5.2 e5.2 b4.2 e5.2 g#5.2 b5.2 e5.4`],
  },
  { // Bossa de ascensor, en do mayor. Con el jefe se pone en re menor y se acaba la broma
    bpm: [92, 112, 132], swing: 0.12,
    a: ['Dm7 G7 Em7 A7 Dm7 G7 CM7 CM7', `f5.3 e5.3 d5.2 a4.6 -.2 | b4.3 c5.3 d5.2 f5.4 e5.4 | g5.3 e5.3 d5.2 b4.6 -.2 | c#5.3 d5.3 e5.2 g5.4 f5.2 e5.2
      | f5.3 a5.3 f5.2 d5.4 c5.2 d5.2 | b4.3 d5.3 f5.2 a5.4 g5.4 | e5.6 d5.2 e5.2 g5.2 b4.4 | c5.10 -.6`],
    b: ['FM7 Fm6 Em7 A7 Dm7 G7 CM7 A7', `a5.6 g5.2 f5.4 e5.4 | g#5.6 g5.2 f5.4 d5.4 | g5.6 e5.2 d5.4 b4.4 | c#5.2 e5.2 g5.4 a5.6 -.2
      | a5.3 g5.1 f5.2 e5.2 d5.2 e5.2 f5.2 a4.2 | b4.2 d5.2 f5.2 a5.2 g5.4 d5.4 | e5.3 g5.3 e5.2 c5.6 -.2 | -.4 e5.2 c#5.2 a4.2 b4.2 c#5.4`],
    j: ['Dm A# Gm A7 Dm A# Em7b5 A7', `d5.2 -.2 d5.2 f5.2 e5.2 d5.2 a4.4 | d5.2 -.2 d5.2 f5.2 a#5.4 a5.2 f5.2 | g5.2 -.2 g5.2 a#5.2 a5.2 g5.2 d5.4 | c#5.2 e5.2 g5.2 e5.2 a5.6 -.2
      | a5.2 a5.2 g#5.2 a5.2 f5.4 d5.4 | a#5.3 a5.1 g5.2 f5.2 d5.4 f5.4 | e5.2 g5.2 a#5.2 g5.2 e5.4 d5.4 | c#5.4 a4.2 c#5.2 e5.4 g5.4`],
  },
  { // Madrugada en la avenida, en mi menor
    bpm: [100, 122, 142], swing: 0,
    a: ['Em C G D Em C Am B', `e5.6 b4.2 g5.4 f#5.4 | e5.6 c5.2 g4.6 -.2 | b4.6 d5.2 g5.4 f#5.4 | d5.4 a4.4 f#5.6 -.2
      | b5.6 a5.2 g5.4 e5.4 | g5.4 e5.4 c5.4 e5.4 | a5.6 g5.2 e5.4 c5.4 | b4.4 d#5.4 f#5.4 a5.4`],
    b: ['C D Em Em C D B B7', `g5.2 e5.2 c5.2 e5.2 g5.4 e5.4 | a5.2 f#5.2 d5.2 f#5.2 a5.4 f#5.4 | b5.8 g5.4 e5.4 | -.4 b4.2 d5.2 e5.2 g5.2 f#5.4
      | e5.6 d5.2 c5.4 g4.4 | f#5.6 e5.2 d5.4 a4.4 | d#5.4 f#5.4 b5.4 a5.4 | f#5.2 d#5.2 b4.2 d#5.2 f#5.6 -.2`],
    j: ['Em Em F Em C D B B7', `e5.2 e5.2 g5.2 e5.2 a#5.4 a5.2 g5.2 | e5.2 e5.2 g5.2 a5.2 b5.4 g5.2 e5.2 | f5.2 f5.2 a5.2 f5.2 c5.4 f5.4 | e5.2 d#5.2 e5.2 g5.2 b5.6 -.2
      | g5.2 e5.2 c5.2 e5.2 g5.2 a5.2 b5.2 g5.2 | a5.2 f#5.2 d5.2 f#5.2 a5.4 f#5.4 | b5.3 a5.1 f#5.2 d#5.2 b4.4 f#5.4 | d#5.2 f#5.2 a5.2 f#5.2 b5.6 -.2`],
  },
];
const FORM = ['aa', 'aaba', 'j'];                       // menú · partida · jefe
const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], m6: [0, 3, 7, 9], m7b5: [0, 3, 6, 10] };
const pc = s => PC[s[0].toLowerCase()] + (s[1] === '#' ? 1 : 0), midi = s => pc(s) + 12 * (+s.at(-1) + 1), hz = m => 440 * 2 ** ((m - 69) / 12), into = (p, lo) => lo + ((p - lo) % 12 + 12) % 12;
const chord = n => { const k = n[1] === '#' ? 2 : 1, r = pc(n), q = QUAL[n.slice(k)]; return { bass: into(r, 38), five: into(r, 38) + (q[2] === 6 ? 6 : 7) - (into(r, 38) > 43 ? 12 : 0), notes: q.map(i => into(r + i, 53)).sort((a, b) => a - b) }; };
const melody = t => { const o = []; t.split('|').forEach((b, i) => { let p = i * 16; for (const k of b.trim().split(/\s+/)) { const [n, d] = k.split('.'); if (n !== '-') o[p] = [midi(n), +d]; p += +d; } if (p !== i * 16 + 16) throw Error('Compás ' + i + ': ' + b); }); return o; };
export const TUNES = SONGS.map(s => ({ ...s, ...Object.fromEntries(['a', 'b', 'j'].map(k => [k, { ch: s[k][0].split(' ').map(chord), mel: melody(s[k][1]) }])) }));

export class Band {
  constructor(ac, out, noise) {
    this.ac = ac; this.out = out; this.noise = noise;
    // Cuerda pulsada: un pellizco de ruido dando vueltas en un bucle que lo va apagando
    const sr = ac.sampleRate, p = Math.round(sr / 220), b = ac.createBuffer(1, sr * 1.5 | 0, sr), d = b.getChannelData(0); let l = 0; for (let i = 0; i < p; i++) d[i] = l = l * 0.35 + (Math.random() * 2 - 1) * 0.65; for (let i = p + 1; i < d.length; i++) d[i] = (d[i - p] + d[i - p - 1]) * 0.4975; this.string = b; this.base = sr / (p + 0.5);
    this.echo = ac.createGain(); const dl = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(); dl.delayTime.value = 0.36; fb.gain.value = 0.3; wet.gain.value = 0.28; this.echo.connect(dl).connect(fb).connect(dl); dl.connect(wet).connect(out);
  }
  env(t, g, a, dur, to = this.out) { const n = this.ac.createGain(); n.gain.setValueAtTime(0.0001, t); n.gain.linearRampToValueAtTime(g, t + a); n.gain.exponentialRampToValueAtTime(0.0001, t + dur); n.connect(to); return n; }
  osc(t, type, f, dur, to, f1) { const o = this.ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.connect(to); o.start(t); o.stop(t + dur + 0.02); }
  pluck(t, m, g, dur) { const s = this.ac.createBufferSource(); s.buffer = this.string; s.playbackRate.value = hz(m) / this.base; s.connect(this.env(t, g, 0.002, dur)); s.start(t); s.stop(t + dur + 0.02); }
  vibes(t, m, g, dur) { const e = this.env(t, g, 0.004, dur + 0.35); e.connect(this.echo); this.osc(t, 'sine', hz(m), dur + 0.35, e); this.osc(t, 'sine', hz(m) * 4, 0.16, this.env(t, g * 0.35, 0.002, 0.16)); }
  synth(t, m, g, dur, open = 2600) { const f = this.ac.createBiquadFilter(), e = this.env(t, g, 0.012, dur + 0.08); f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(open, t); f.frequency.exponentialRampToValueAtTime(Math.max(300, open * 0.35), t + dur); f.connect(e); if (open > 2000) e.connect(this.echo); for (const d of [0.996, 1.004]) this.osc(t, 'sawtooth', hz(m) * d, dur + 0.08, f); }
  hit(t, dur, type, freq, g, q = 0.8) { const s = this.ac.createBufferSource(), f = this.ac.createBiquadFilter(); s.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = q; s.connect(f).connect(this.env(t, g, 0.001, dur)); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02); }
  kick(t, g, f = 130) { this.osc(t, 'sine', f, 0.16, this.env(t, g, 0.002, 0.16), 42); }
  clap(t, g) { for (const d of [0, 0.011, 0.021]) this.hit(t + d, d ? 0.09 : 0.03, 'bandpass', 1500, g, 1.4); }

  // Toca una semicorchea y devuelve lo que dura
  step(t, n, mode, zone) {
    const S = TUNES[zone], form = FORM[mode] || 'a', bar = (n >> 4) % (form.length * 8), part = S[form[bar >> 3]], i = bar & 7, s = n % 16, C = part.ch[i], len = 15 / S.bpm[Math.min(mode, 2)], pass = Math.floor((n >> 4) / 8);
    if (mode < 3) {
      const at = t + (s % 2 ? S.swing * len : 0) + Math.random() * 0.005, v = (s % 4 === 0 ? 1 : s % 2 ? 0.74 : 0.86) * (0.93 + Math.random() * 0.14), play = mode > 0, boss = mode === 2, last = i === 7, note = part.mel[i * 16 + s], solo = mode || pass % 2 === 0;   // en el menú la melodía descansa una vuelta sí y otra no
      if (zone === 0) this.rumba(at, s, C, len, v, play, boss, last); else if (zone === 1) this.bossa(at, s, C, len, v, play, boss, last); else this.neon(at, s, C, len, v, play, boss, last);
      if (note && solo) {
        const [m, d] = note, D = d * len;
        if (zone === 0) { this.pluck(at, m, 0.74 * v, Math.min(1.1, D + 0.25)); if (boss || form[bar >> 3] === 'b') this.pluck(at + 0.012, m - 12, 0.34 * v, D + 0.15); }
        else if (zone === 1) this.vibes(at, m, 0.17 * v, D); else this.synth(at, m, 0.21 * v, D * 0.92);
      }
    }
    return len;
  }
  rumba(t, s, C, len, v, play, boss, last) {
    const down = [0, 6, 12].includes(s); if ([0, 3, 6, 8, 11, 12, 14].includes(s)) (down ? C.notes : [...C.notes].reverse()).forEach((m, j) => this.pluck(t + j * 0.011, m, (down ? 0.24 : 0.15) * v, down ? 0.34 : 0.13));   // rasgueo
    if (s === 0 || s === 8) this.pluck(t, s ? C.five : C.bass, 0.8 * v, 0.5); if (s === 6 || s === 14) this.pluck(t, C.bass, 0.55 * v, 0.24);
    if (!play) return;
    if ([0, 6, 10].includes(s) || (boss && s % 4 === 0)) this.kick(t, 0.6 * v); if (s === 4 || s === 12) this.hit(t, 0.1, 'bandpass', 900, 0.75 * v, 0.9);   // cajón
    if ([2, 4, 7, 10, 12, 15].includes(s)) this.clap(t, (s % 8 === 4 ? 0.34 : 0.2) * v); if (last && s > 11) this.kick(t, 0.5, 190 - (s - 12) * 20);   // palmas
  }
  bossa(t, s, C, len, v, play, boss, last) {
    if ([0, 6, 8, 14].includes(s)) { const m = s === 8 || s === 6 ? C.five : C.bass; this.osc(t, 'triangle', hz(m), 0.3, this.env(t, 0.46 * v, 0.008, 0.3)); }
    if ((boss ? [0, 4, 8, 12, 14] : [0, 3, 6, 10, 13]).includes(s)) C.notes.forEach(m => this.osc(t, 'triangle', hz(m), 0.24, this.env(t, 0.075 * v, 0.006, 0.24)));
    if (!play) return;
    if ([0, 6, 8, 14].includes(s)) this.kick(t, (boss ? 0.6 : 0.42) * v, 100); this.hit(t, 0.04, 'highpass', 7500, (s % 4 === 2 ? 0.17 : 0.09) * v);   // escobillas
    if ([0, 3, 6, 10, 12].includes(s)) { this.hit(t, 0.03, 'bandpass', 2300, 0.5 * v, 6); this.osc(t, 'sine', 1650, 0.03, this.env(t, 0.1 * v, 0.001, 0.03)); }   // aro
    if (boss && s % 8 === 4) this.hit(t, 0.12, 'bandpass', 1500, 0.42); if (last && s > 11) this.hit(t, 0.07, 'bandpass', 700 + (s - 12) * 120, 0.5, 3);
  }
  neon(t, s, C, len, v, play, boss, last) {
    if (s % 2 === 0 || boss) this.synth(t, s % 4 === 2 ? C.bass + 12 : C.bass, 0.2 * v, 0.11, 900);
    if (s % 2 === 0) { const a = [...C.notes, C.notes[0] + 12], m = a[(s / 2 * 3) % a.length] + 12; this.osc(t, 'square', hz(m), 0.1, this.env(t, 0.032 * v, 0.003, 0.1, this.echo)); }
    if (s === 0) C.notes.forEach(m => this.synth(t, m, 0.028, len * 15, 1300));
    if (!play) return;
    if (s % 4 === 0) this.kick(t, 0.75 * v, 150); if (s % 8 === 4) { this.hit(t, 0.17, 'bandpass', 1700, 0.55 * v); this.osc(t, 'triangle', 210, 0.1, this.env(t, 0.22, 0.002, 0.1), 130); }
    if (s % 4 === 2) this.hit(t, 0.07, 'highpass', 8000, 0.24 * v); else if (boss || s % 2 === 0) this.hit(t, 0.025, 'highpass', 9000, 0.12 * v); if (last && s > 11) this.hit(t, 0.1, 'bandpass', 1700, 0.3 + (s - 12) * 0.08);
  }
}
