// Tiny WebAudio synth for game feedback sounds. No audio files needed.
let ctx = null;
let master = null;
let muted = localStorage.getItem('bk_muted') === '1';

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'square', vol = 0.3, delay = 0, slide = 0, attack = 0.005 } = {}) {
  if (muted) return;
  const a = ac();
  if (!a) return;
  const t0 = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function noise(dur, { vol = 0.3, delay = 0, filter = 1200, q = 1 } = {}) {
  if (muted) return;
  const a = ac();
  if (!a) return;
  const t0 = a.currentTime + delay;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = filter; f.Q.value = q;
  const g = a.createGain();
  g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t0);
}

const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const note = (base, step) => base * Math.pow(2, PENTA[Math.min(step, PENTA.length - 1)] / 12);

export const sfx = {
  get muted() { return muted; },
  toggle() {
    muted = !muted;
    localStorage.setItem('bk_muted', muted ? '1' : '0');
    return muted;
  },
  unlock() { ac(); },
  click() { tone(660, 0.05, { type: 'square', vol: 0.12 }); noise(0.03, { vol: 0.15, filter: 3000 }); },
  type() { noise(0.02, { vol: 0.06, filter: 2500 + Math.random() * 1500 }); },
  dig(i = 0) { noise(0.07, { vol: 0.35, filter: 500 + i * 120, q: 2 }); tone(120 + i * 15, 0.06, { type: 'triangle', vol: 0.15 }); },
  breakBlock() { noise(0.25, { vol: 0.5, filter: 700, q: 0.8 }); noise(0.15, { vol: 0.3, filter: 2200, delay: 0.03 }); },
  wrong() {
    tone(220, 0.12, { type: 'sawtooth', vol: 0.2, slide: -80 });
    tone(160, 0.2, { type: 'sawtooth', vol: 0.18, delay: 0.1, slide: -60 });
    noise(0.12, { vol: 0.25, filter: 300 });
  },
  tick(urgent) { tone(urgent ? 1200 : 900, 0.03, { type: 'square', vol: urgent ? 0.1 : 0.05 }); },
  orb(i = 0) { tone(note(1046, i % 8) * (1 + Math.random() * 0.03), 0.12, { type: 'sine', vol: 0.18 }); },
  reveal(tierIndex) {
    // Rising arpeggio: rarer = longer & higher.
    const steps = 2 + tierIndex * 2;
    for (let i = 0; i < steps; i++) tone(note(392, i), 0.16, { type: i % 2 ? 'triangle' : 'square', vol: 0.14, delay: i * 0.065 });
    if (tierIndex >= 3) {
      tone(note(784, steps), 0.6, { type: 'triangle', vol: 0.18, delay: steps * 0.065 });
      tone(note(392, steps), 0.6, { type: 'sine', vol: 0.15, delay: steps * 0.065 });
    }
    if (tierIndex >= 5) {
      for (let i = 0; i < 10; i++) tone(note(1568, i % 6) , 0.1, { type: 'sine', vol: 0.08, delay: 0.7 + i * 0.05 });
      noise(0.6, { vol: 0.15, filter: 5000, delay: 0.6 });
    }
  },
  combo(n) { for (let i = 0; i < 3; i++) tone(note(523, n + i), 0.1, { type: 'square', vol: 0.1, delay: i * 0.05 }); },
  levelUp() {
    [0, 2, 4, 5, 7].forEach((s, i) => tone(note(523, s), 0.22, { type: 'square', vol: 0.12, delay: i * 0.09 }));
    tone(note(1046, 5), 0.6, { type: 'triangle', vol: 0.18, delay: 0.5 });
  },
  chestOpen() { noise(0.3, { vol: 0.3, filter: 400 }); tone(180, 0.3, { type: 'triangle', vol: 0.2, slide: 120 }); },
  coin(i = 0) { tone(note(1318, i % 6), 0.08, { type: 'square', vol: 0.08 }); tone(note(1318, (i % 6) + 2), 0.12, { type: 'square', vol: 0.08, delay: 0.06 }); },
  achievement() { [0, 4, 7, 12].forEach((s, i) => tone(523 * Math.pow(2, s / 12), 0.25, { type: 'triangle', vol: 0.15, delay: i * 0.08 })); },
  fanfare() {
    [0, 4, 7, 12, 7, 12, 16].forEach((s, i) => tone(392 * Math.pow(2, s / 12), 0.2, { type: 'square', vol: 0.12, delay: i * 0.11 }));
  },
  gameOver() { [7, 4, 0, -5].forEach((s, i) => tone(330 * Math.pow(2, s / 12), 0.3, { type: 'triangle', vol: 0.15, delay: i * 0.16 })); },
};
