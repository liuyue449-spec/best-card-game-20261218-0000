// audio.js — original synthesized sound: card snaps, hits, heals, fanfares.
// WebAudio oscillators only; nothing is loaded and M mutes everything.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (muted) return null;
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.14, type = 'sine', gain = 0.12, when = 0, slide = 0) {
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.06); },
  play() { tone(330, 0.12, 'triangle', 0.12); tone(495, 0.16, 'triangle', 0.1, 0.06); },
  spell() { tone(880, 0.22, 'sine', 0.1, 0, -420); tone(1320, 0.18, 'sine', 0.06, 0.05); },
  hit() { tone(150, 0.16, 'square', 0.1, 0, -70); },
  heroHit() { tone(110, 0.28, 'sawtooth', 0.12, 0, -50); tone(220, 0.2, 'square', 0.07, 0.03); },
  heal() { tone(523, 0.16, 'sine', 0.09); tone(659, 0.16, 'sine', 0.09, 0.09); tone(784, 0.24, 'sine', 0.09, 0.18); },
  death() { tone(300, 0.3, 'triangle', 0.1, 0, -210); },
  draw() { tone(520, 0.06, 'triangle', 0.05, 0, 160); },
  error() { tone(180, 0.14, 'square', 0.07); },
  turn() { tone(440, 0.1, 'triangle', 0.07); tone(587, 0.14, 'triangle', 0.07, 0.08); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.13, i * 0.14)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, i * 0.18)); },
};
