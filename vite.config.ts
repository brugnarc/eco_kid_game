import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

// base relative : le site marche sous n'importe quel sous-chemin (GitHub Pages).
export default defineConfig({
  base: './',
  plugins: [
    VitePWA({
      registerType: 'prompt',
      injectRegister: false, // enregistré dans main.ts (mise à jour appliquée à l'accueil)
      includeAssets: ['icon.svg', 'sounds/animals/*.mp3'],
      manifest: {
        name: 'Les jeux du dragon',
        short_name: 'Dragon',
        lang: 'fr',
        display: 'fullscreen',
        orientation: 'landscape',
        start_url: './',
        scope: './',
        background_color: '#2fb5a8',
        theme_color: '#2fb5a8',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,mp3}'],
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts', 'tools/**/*.test.ts'],
    environment: 'node',
  },
});
