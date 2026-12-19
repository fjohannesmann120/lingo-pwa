import { defineConfig, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const plugins: PluginOption[] = [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      // Manifest liegt statisch in public/manifest.json (funktioniert so auch im Dev-Modus)
      manifest: false,
      includeAssets: ['favicon.svg', 'icon.svg', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'manifest.json'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,json,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
      devOptions: { enabled: false },
    }),
  ];
  // `npm run dev:https` → selbstsigniertes Zertifikat (nötig für Service Worker auf dem iPhone im WLAN)
  if (mode === 'https') plugins.push(basicSsl());

  return {
    // Relative Pfade: läuft lokal (/) und auf GitHub Pages (/<repo>/) gleichermaßen
    base: './',
    plugins,
    server: { host: true, port: 5173, strictPort: false },
    preview: { host: true, port: 4173 },
  };
});
