# LINGO – Spanisch & Russisch (PWA)

Lokale Lern-App, ohne Backend und ohne Login. Vite + React + TypeScript + Tailwind.

## App öffnen
**https://fjohannesmann120.github.io/lingo-pwa/**
iPhone: in Safari öffnen → Teilen → „Zum Home-Bildschirm“. Funktioniert danach auch offline.
Jeder Push auf `main` wird automatisch per GitHub Actions neu veröffentlicht.

## Start (Mac)
```bash
npm install
npm run dev -- --host        # Entwicklung, im WLAN erreichbar
npm run build && npm run preview   # Produktions-Build inkl. Service Worker (Offline)
npm run dev:https            # HTTPS (selbstsigniert) – für Service-Worker-Tests auf dem iPhone
```

## Struktur
- `src/data` – Lehrpläne (es/ru, je 8 Lektionen, 82 Vokabeln + Sätze), kyrillisches Alphabet
- `src/lib` – SRS (SM-2), Sprachausgabe, Web-Audio-Sounds, Transliteration, Gamification, Speicher/Backup
- `src/state/store.tsx` – zentraler Zustand (localStorage)
- `src/screens` – Heute, Lernen, Review, Wörter, Profil, Lektion, Karteikarten, Kyrillisch-Trainer
- `public/` – Manifest, Icons (`npm run icons` rendert die PNGs aus `icon.svg` neu)
