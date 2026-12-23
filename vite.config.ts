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
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,mp3,webmanifest}'],
        globIgnores: ['soir*', 'assets/soir-*', 'workbox-*.js'],
        navigateFallbackDenylist: [/\/soir\.html(?:\?|$)/],
        // Le nettoyage des anciennes versions de Workbox engloberait aussi le
        // sous-scope du soir. Chaque worker continue de purger ses propres fichiers.
        cleanupOutdatedCaches: false,
      },
    }),
    // soir.html possède son propre manifest (soir.webmanifest) : retirer celui du hub injecté par VitePWA.
    {
      name: 'soir-standalone-manifest',
      enforce: 'post',
      transformIndexHtml: {
        order: 'post',
        handler(html, ctx) {
          if (!ctx.filename.endsWith('soir.html')) return html;
          return html.replace(/<link rel="manifest" href="[^"]*manifest\.webmanifest">\s*/g, '');
        },
      },
      async writeBundle({ dir }, bundle) {
        const html = bundle['soir.html'];
        if (!dir || html?.type !== 'asset') return;
        // Entrée, CSS et modules partagés référencés par Vite, sans les jeux ni leurs sons.
        const assets = Array.from(String(html.source).matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g), m => m[1]);
        await generateSW({
          swDest: resolve(dir, 'soir-sw.js'),
          globDirectory: dir,
          globPatterns: ['soir.html', 'soir.webmanifest', 'soir-icon.*', 'soir-icon-*.png', 'assets/*.woff2', ...assets],
          cacheId: 'arthur-soir',
          navigateFallback: 'soir.html',
          inlineWorkboxRuntime: true,
          sourcemap: false,
          skipWaiting: true,
          clientsClaim: true,
        });
      },
    },
  ],
  test: {
    include: ['src/**/*.test.ts', 'tools/**/*.test.ts'],
    environment: 'node',
  },
});
