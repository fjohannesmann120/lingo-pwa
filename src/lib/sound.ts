// Dezente Sound-Effekte mit der Web Audio API – ohne Audio-Dateien.
// iOS-Besonderheiten:
//  • Ton darf erst nach einer Nutzer-Geste starten → beim ersten Tippen „entsperren“.
//  • Der Stumm-Schalter schaltet Web Audio stumm → navigator.audioSession.type = 'playback'
//    (Safari 17+) erlaubt Wiedergabe trotzdem (optional, da es Musik anderer Apps pausiert).
//  • Nach App-Wechsel steht der AudioContext auf „interrupted“ → bei Bedarf fortsetzen.
let ctx: AudioContext | null = null;
let enabled = true;
let ignoreMute = true;

type AudioSessionNav = Navigator & { audioSession?: { type: string } };

export function setSoundEnabled(v: boolean) {
  enabled = v;
}

export function setIgnoreMuteSwitch(v: boolean) {
  ignoreMute = v;
  applyAudioSession();
}

function applyAudioSession() {
  const s = (navigator as AudioSessionNav).audioSession;
  if (!s) return;
  try {
    s.type = ignoreMute ? 'playback' : 'ambient';
  } catch {
    /* ignore */
  }
}

export const audioSessionSupported = () => !!(navigator as AudioSessionNav).audioSession;

function getCtx(): AudioContext | null {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  return ctx;
}

/** Muss synchron in einer Nutzer-Geste laufen (pointerdown/touchend/click). */
export function unlockAudio() {
  applyAudioSession();
  const c = getCtx();
  if (!c) return;
  if (c.state !== 'running') void c.resume().catch(() => {});
  // Ein stiller Puffer „weckt“ die Audio-Hardware auf iOS zuverlässig
  try {
    const buf = c.createBuffer(1, 1, 22050);
    const src = c.createBufferSource();
    src.buffer = buf;
    src.connect(c.destination);
    src.start(0);
  } catch {
    /* ignore */
  }
}

export function audioState(): string {
  return ctx?.state ?? 'nicht gestartet';
}

let unlockInstalled = false;
/** Registriert die automatische Freigabe bei jeder Berührung (nötig auch nach App-Wechsel). */
export function installAudioUnlock() {
  if (unlockInstalled) return;
  unlockInstalled = true;
  const handler = () => {
    if (!ctx || ctx.state !== 'running') unlockAudio();
  };
  for (const ev of ['pointerdown', 'touchend', 'keydown'] as const) {
    window.addEventListener(ev, handler, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ctx && ctx.state !== 'running') void ctx.resume().catch(() => {});
  });
}

function ac(): AudioContext | null {
  if (!enabled) return null;
  const c = getCtx();
  if (!c) return null;
  if (c.state !== 'running') void c.resume().catch(() => {});
  return c;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.12) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + start + 0.01;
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
    tone(660, 0, 0.05, 'triangle', 0.05);
  },
  correct(combo = 0) {
    const lift = Math.min(combo, 8) * 30;
    tone(660 + lift, 0, 0.12, 'sine', 0.16);
    tone(990 + lift, 0.08, 0.18, 'sine', 0.13);
  },
  wrong() {
    tone(220, 0, 0.16, 'triangle', 0.16);
    tone(165, 0.1, 0.22, 'triangle', 0.13);
  },
  complete() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.09, 0.28, 'sine', 0.14));
  },
  levelUp() {
    [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, i * 0.07, 0.3, 'triangle', 0.11));
  },
  flip() {
    tone(440, 0, 0.06, 'sine', 0.07);
    tone(560, 0.04, 0.06, 'sine', 0.06);
  },
};
