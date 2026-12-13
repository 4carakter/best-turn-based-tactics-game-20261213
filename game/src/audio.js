// Tiny WebAudio synth: UI blips, sword hits, heal chime, win/lose stingers.
let ctx = null;
let muted = false;

export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.08),
  move: () => tone(330, 0.12, 'sine', 0.07, 440),
  hit: () => { tone(180, 0.16, 'sawtooth', 0.14, 70); tone(1200, 0.05, 'square', 0.05); },
  shoot: () => tone(900, 0.14, 'triangle', 0.1, 300),
  heal: () => { tone(523, 0.18, 'sine', 0.1); tone(784, 0.24, 'sine', 0.1, null, 0.1); },
  hurt: () => tone(220, 0.18, 'square', 0.09, 140),
  turn: () => { tone(440, 0.1, 'triangle', 0.09); tone(587, 0.14, 'triangle', 0.09, null, 0.09); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, null, i * 0.14)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, null, i * 0.16)),
};
