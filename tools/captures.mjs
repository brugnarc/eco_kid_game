// Captures d'écran headless (aucune fenêtre) des écrans principaux, aux deux formats cibles.
// Usage : npm run build && node tools/captures.mjs [dossier]   (défaut : docs/captures/lot01)
// Lance `vite preview` sur dist/ (port 5299), photographie, puis l'arrête.

import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const OUT = process.argv[2] ?? 'docs/captures/lot01';
const PORT = 5299;
const BASE = `http://127.0.0.1:${PORT}/`;
mkdirSync(OUT, { recursive: true });

const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore' });
const until = Date.now() + 20000;
for (;;) {
  try {
    if ((await fetch(BASE)).ok) break;
  } catch { /* pas encore prêt */ }
  if (Date.now() > until) throw new Error('vite preview ne répond pas');
  await new Promise((r) => setTimeout(r, 200));
}

const SIZES = { tel: { width: 844, height: 390 }, tab: { width: 1180, height: 820 } };
// [nom, url, attente en ms avant la photo, action facultative]
const SHOTS = [
  ['demarrage', '', 900],
  ['accueil', '?test&speed=1&coins=4', 1600],
  ['accueil-sans-pieces', '?test&speed=1&coins=0', 1200],
  ['paiement', '?test&speed=1&coins=4', 1500, async (p) => { await p.locator('.tile[data-game="billes"]').tap(); }],
  ['jeu-eclate-chiffre', '?test&speed=1&seed=4&game=eclate-chiffre', 1300],
  ['jeu-eclate-indice', '?test&speed=1&seed=4&game=eclate-chiffre', 2600, async (p) => {
    await p.waitForTimeout(900);
    const a = await p.locator('.choices').getAttribute('data-answer');
    const wrong = p.locator(`.choice:not([data-id="${a}"])`).first();
    await wrong.tap({ force: true });
    await p.waitForTimeout(600);
    await wrong.tap({ force: true });
  }],
  ['jeu-memory', '?test&speed=1&seed=2&game=memory', 5600, async (p) => {
    await p.waitForTimeout(3700);
    await p.locator('.mem-card').nth(0).tap({ force: true });
  }],
  ['jeu-billes', '?test&speed=1&seed=1&game=billes', 2600, async (p) => {
    await p.waitForTimeout(1200);
    await p.locator('canvas').tap({ position: { x: 300, y: 200 } });
  }],
  ['fete-guitare', '?test&speed=1&seed=1&celebrate=guitare', 2100],
  ['fete-bisou', '?test&speed=1&seed=1&celebrate=bisou', 2500],
  ['fete-danse', '?test&speed=1&seed=1&celebrate=danse', 1900],
  ['fin-pieces', '?test&speed=0.2&seed=3&coins=3&game=eclate-chiffre', 0, async (p) => {
    for (let i = 0; i < 5; i++) {
      const b = p.locator('.choices[data-answer]');
      await b.waitFor();
      const a = await b.getAttribute('data-answer');
      await b.locator(`.choice[data-id="${a}"]`).tap({ force: true });
      await p.waitForFunction((n) => document.querySelectorAll('.star.is-on').length >= n, i + 1);
    }
    await p.locator('.end-actions.is-on').waitFor({ timeout: 15000 });
    await p.waitForTimeout(400);
  }],
  ['zone-parent', '?test&speed=1&coins=6&parent', 600],
];

const browser = await chromium.launch();
for (const [fmt, vp] of Object.entries(SIZES)) {
  await Promise.all(SHOTS.map(async ([name, q, ms, act]) => {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => console.error(`${name}: ${e.message}`));
    await p.goto(BASE + q);
    if (act) await act(p);
    await p.waitForTimeout(ms);
    await p.screenshot({ path: `${OUT}/${fmt}-${name}.png` });
    await ctx.close();
  }));
}
await browser.close();
server.kill();
console.log(`captures écrites dans ${OUT}`);
