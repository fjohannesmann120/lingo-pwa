// Native Sprachausgabe über die Web Speech API (auf Apple-Geräten mit Siri-Stimmen).
// iOS-Besonderheiten:
//  • Die allererste Ausgabe muss in einer Nutzer-Geste passieren → beim ersten Tippen entsperren.
//  • cancel() direkt vor speak() verschluckt die Ausgabe oft → nur abbrechen, wenn wirklich etwas läuft.
//  • Die Synthese hängt manchmal im Pause-Zustand → resume() und notfalls ein zweiter Versuch.
let voices: SpeechSynthesisVoice[] = [];
let unlocked = false;
let silent = false;

/** Leise-Modus: nur noch Vorlesen auf ausdrücklichen Tipp (force) */
export function setSpeechSilent(v: boolean) {
  silent = v;
  if (v && speechSupported()) window.speechSynthesis.cancel();
}

export const speechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

function loadVoices() {
  if (!speechSupported()) return;
  voices = window.speechSynthesis.getVoices();
}

if (speechSupported()) {
  loadVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
}

/** Leere Äußerung in einer Nutzer-Geste – gibt die Sprachausgabe auf iOS frei. */
export function unlockSpeech() {
  if (unlocked || !speechSupported()) return;
  unlocked = true;
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    window.speechSynthesis.speak(u);
  } catch {
    /* ignore */
  }
  loadVoices();
}

export function installSpeechUnlock() {
  if (!speechSupported()) return;
  const handler = () => {
    unlockSpeech();
    window.removeEventListener('pointerdown', handler, true);
    window.removeEventListener('touchend', handler, true);
  };
  window.addEventListener('pointerdown', handler, true);
  window.addEventListener('touchend', handler, true);
}

export function voicesFor(code: string): SpeechSynthesisVoice[] {
  if (!voices.length) loadVoices();
  const norm = (l: string) => l.replace('_', '-').toLowerCase();
  const exact = voices.filter((v) => norm(v.lang) === code.toLowerCase());
  return exact.length ? exact : voices.filter((v) => norm(v.lang).startsWith(code.slice(0, 2)));
}

function pickVoice(code: string): SpeechSynthesisVoice | undefined {
  const pool = voicesFor(code);
  // Bevorzugt hochwertige Stimmen (Premium/Enhanced auf macOS/iOS), meidet Spaß-Stimmen
  const serious = pool.filter((v) => !/eloquence|novelty|bad news|bells|bubbles|jester|organ|whisper|zarvox|trinoids|albert/i.test(v.name));
  const list = serious.length ? serious : pool;
  return list.find((v) => /premium|enhanced|erweitert/i.test(v.name)) ?? list.find((v) => v.localService) ?? list[0];
}

let attempt = 0;

export function speak(text: string, code: string, opts: { slow?: boolean; slowRate?: number; force?: boolean } = {}) {
  if (!speechSupported()) return;
  if (silent && !opts.force) return;
  const synth = window.speechSynthesis;
  const id = ++attempt;
  const busy = synth.speaking || synth.pending;
  if (busy) synth.cancel();
  if (synth.paused) synth.resume();

  const make = () => {
    const u = new SpeechSynthesisUtterance(text.replace(/[¿¡]/g, ''));
    u.lang = code;
    const v = pickVoice(code);
    if (v) u.voice = v;
    u.rate = opts.slow ? (opts.slowRate ?? 0.55) : 0.95;
    u.pitch = 1;
    u.volume = 1;
    return u;
  };

  let started = false;
  const u = make();
  u.onstart = () => (started = true);
  const run = () => {
    if (id !== attempt) return;
    synth.speak(u);
    // Fallback: kam nach 900 ms nichts, noch einmal versuchen (ohne explizite Stimme)
    setTimeout(() => {
      if (id !== attempt || started || synth.speaking) return;
      synth.cancel();
      const retry = make();
      retry.voice = null;
      synth.speak(retry);
    }, 900);
  };
  // Synchron sprechen, wenn nichts läuft (zählt dann noch als Nutzer-Geste);
  // nach cancel() kurz warten, sonst ignoriert Safari die neue Ausgabe gelegentlich.
  if (busy) setTimeout(run, 80);
  else run();
}

export function hasVoiceFor(code: string) {
  return voicesFor(code).length > 0;
}
