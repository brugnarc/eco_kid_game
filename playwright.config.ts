import { defineConfig } from '@playwright/test';
import { createHash } from 'node:crypto';

// Tests de fumée : un par jeu (src/games/<id>/game.smoke.ts) + l'accueil (tests/).
// Toujours headless ; le serveur de dev de Vite est lancé sans fenêtre.
// Port propre à chaque checkout (dérivé de son chemin) : des worktrees en parallèle
// ne testent jamais le serveur d'un autre.
const port = 5200 + (createHash('md5').update(process.cwd()).digest().readUInt16BE(0) % 700);

export default defineConfig({
  testMatch: ['src/**/*.smoke.ts', 'tests/**/*.smoke.ts'],
  fullyParallel: true,
  workers: 3,
  retries: 1, // machine partagée : une animation peut manquer un tap sous charge
  timeout: 30000,
  expect: { timeout: 10000 },
  reporter: 'line',
  use: {
    baseURL: `http://127.0.0.1:${port}/`,
    headless: true,
    channel: process.env.PLAYWRIGHT_CHANNEL,
    viewport: { width: 844, height: 390 },
    hasTouch: true,
  },
  webServer: {
    command: `node node_modules/vite/bin/vite.js --port ${port} --strictPort --host 127.0.0.1`,
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: false,
    timeout: 20000,
  },
});
