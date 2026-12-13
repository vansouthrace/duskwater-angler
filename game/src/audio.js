// audio.js — every sound is a tiny WebAudio oscillator phrase; no files, no network.
// The context is created on the first user gesture so browsers never block it.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo, delay) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain || 0.08, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain, lowpass) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const frames = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass || 900;
  const amp = ac.createGain();
  amp.gain.value = gain || 0.12;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
}

export const sfx = {
  cast() { tone(500, 0.28, 'sine', 0.05, 1400); },
  splash() { noiseBurst(0.35, 0.16, 700); tone(220, 0.2, 'sine', 0.05, 90); },
  nibble() { tone(880, 0.07, 'triangle', 0.06); },
  bite() { tone(1180, 0.1, 'square', 0.05); tone(1560, 0.14, 'square', 0.05, null, 0.09); },
  strike() { noiseBurst(0.18, 0.1, 1600); tone(340, 0.16, 'triangle', 0.07, 620); },
  reelTick() { tone(1900, 0.03, 'square', 0.015); },
  strain() { tone(140, 0.22, 'sawtooth', 0.035, 110); },
  snap() { noiseBurst(0.12, 0.2, 3000); tone(900, 0.3, 'sine', 0.07, 120, 0.03); },
  jump() { noiseBurst(0.3, 0.13, 900); },
  coin() { tone(1320, 0.09, 'triangle', 0.07); tone(1760, 0.16, 'triangle', 0.07, null, 0.08); },
  fanfare(big) {
    const notes = big ? [523, 659, 784, 1047, 1319] : [523, 659, 784];
    notes.forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, null, i * 0.1));
  },
  buy() { tone(990, 0.08, 'triangle', 0.07); tone(1480, 0.14, 'triangle', 0.07, null, 0.07); },
  denied() { tone(200, 0.18, 'square', 0.045, 150); },
  gull() { tone(1500, 0.16, 'sine', 0.025, 1100); tone(1500, 0.14, 'sine', 0.02, 1050, 0.2); },
  // A soft two-note "day is done" chime for the end-of-day tally.
  dayEnd() { tone(659, 0.35, 'triangle', 0.08); tone(523, 0.55, 'triangle', 0.08, null, 0.3); },
};
