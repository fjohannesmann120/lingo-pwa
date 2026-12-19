// Native Sprachausgabe über die Web Speech API (auf Apple-Geräten mit Siri-Stimmen).
let voices: SpeechSynthesisVoice[] = [];

function loadVoices() {
  if (!('speechSynthesis' in window)) return;
  voices = window.speechSynthesis.getVoices();
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
}

export const speechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

function pickVoice(code: string): SpeechSynthesisVoice | undefined {
  if (!voices.length) loadVoices();
  const base = code.slice(0, 2);
  const exact = voices.filter((v) => v.lang.replace('_', '-').toLowerCase() === code.toLowerCase());
  const pool = exact.length ? exact : voices.filter((v) => v.lang.toLowerCase().startsWith(base));
  // Bevorzugt hochwertige Stimmen (Premium/Enhanced auf macOS/iOS)
  return (
    pool.find((v) => /premium|enhanced|erweitert/i.test(v.name)) ??
    pool.find((v) => v.localService) ??
    pool[0]
  );
}

export function speak(text: string, code: string, opts: { slow?: boolean; slowRate?: number } = {}) {
  if (!speechSupported()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[¿¡]/g, ''));
  u.lang = code;
  const v = pickVoice(code);
  if (v) u.voice = v;
  u.rate = opts.slow ? (opts.slowRate ?? 0.55) : 0.95;
  u.pitch = 1;
  synth.speak(u);
}

export function hasVoiceFor(code: string) {
  return !!pickVoice(code);
}
