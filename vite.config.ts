import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';
import { generateSW } from 'workbox-build';

// base relative : le site marche sous n'importe quel sous-chemin (GitHub Pages).
export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        soir: resolve(import.meta.dirname, 'soir.html'),
        matin: resolve(import.meta.dirname, 'matin.html'),
      },
    },
  },
  plugins: [
    VitePWA({
      registerType: 'prompt',
      injectRegister: false, // enregistré dans main.ts
      manifest: {
        name: 'Les jeux du dragon',
        short_name: 'Dragon',
        lang: 'fr',
        display: 'standalone',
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
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,mp3,webmanifest}'],
        globIgnores: ['soir*', 'matin*', 'assets/soir-*', 'assets/matin-*', 'workbox-*.js'],
        navigateFallbackDenylist: [/\/(?:soir|matin)\.html(?:\?|$)/],
        // Le nettoyage des anciennes versions de Workbox engloberait aussi les
        // sous-scopes du soir et du matin. Chaque worker purge ses propres fichiers.
        cleanupOutdatedCaches: false,
      },
    }),
    // soir.html et matin.html ont chacun leur manifest et service worker indépendants.
    {
      name: 'routines-standalone-pwa',
      enforce: 'post',
      transformIndexHtml: {
        order: 'post',
        handler(html, ctx) {
          if (!ctx.filename.endsWith('soir.html') && !ctx.filename.endsWith('matin.html')) return html;
          return html.replace(/<link rel="manifest" href="[^"]*manifest\.webmanifest">\s*/g, '');
        },
      },
      async writeBundle({ dir }, bundle) {
        if (!dir) return;
        for (const id of ['soir', 'matin'] as const) {
          const entry = `${id}.html`;
          const html = bundle[entry];
          if (html?.type !== 'asset') continue;
          // Entrée, CSS et modules partagés référencés par Vite, sans les jeux ni leurs sons.
          const assets = Array.from(String(html.source).matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g), m => m[1]);
          await generateSW({
            swDest: resolve(dir, `${id}-sw.js`),
            globDirectory: dir,
            globPatterns: [entry, `${id}.webmanifest`, `${id}-icon.*`, `${id}-icon-*.png`, 'assets/*.woff2', ...assets],
            cacheId: `arthur-${id}`,
            navigateFallback: entry,
            inlineWorkboxRuntime: true,
            sourcemap: false,
            skipWaiting: true,
            clientsClaim: true,
          });
        }
      },
    },
  ],
  test: {
    include: ['src/**/*.test.ts', 'tools/**/*.test.ts'],
    environment: 'node',
  },
});
