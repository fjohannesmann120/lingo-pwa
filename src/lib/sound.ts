// Dezente Sound-Effekte mit der Web Audio API – ohne Audio-Dateien.
let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(v: boolean) {
  enabled = v;
}

function ac(): AudioContext | null {
  if (!enabled) return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.12) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + start;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  tap() {
    tone(660, 0, 0.05, 'triangle', 0.04);
  },
  correct(combo = 0) {
    const lift = Math.min(combo, 8) * 30;
    tone(660 + lift, 0, 0.12, 'sine', 0.11);
    tone(990 + lift, 0.08, 0.18, 'sine', 0.09);
  },
  wrong() {
    tone(220, 0, 0.16, 'triangle', 0.1);
    tone(165, 0.1, 0.22, 'triangle', 0.08);
  },
  complete() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.09, 0.28, 'sine', 0.1));
  },
  levelUp() {
    [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, i * 0.07, 0.3, 'triangle', 0.08));
  },
  flip() {
    tone(440, 0, 0.06, 'sine', 0.05);
    tone(560, 0.04, 0.06, 'sine', 0.04);
  },
};
