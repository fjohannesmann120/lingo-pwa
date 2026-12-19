import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { StoreProvider } from './state/store';
import { installAudioUnlock } from './lib/sound';
import { installSpeechUnlock } from './lib/speech';

// iOS gibt Ton erst nach einer Berührung frei – wir entsperren beim ersten Tippen
installAudioUnlock();
installSpeechUnlock();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </StrictMode>,
);

// Service Worker (Offline) – nur im Produktions-Build
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true })).catch(() => {});
}
