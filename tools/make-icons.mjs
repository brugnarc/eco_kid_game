// Génère public/icon-192.png et public/icon-512.png à partir du dessin du dragon
// (rendu headless par Playwright, aucune fenêtre). Usage : npm run icons
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';

const svg = readFileSync('public/icon.svg', 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
for (const size of [192, 512]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
  writeFileSync(`public/icon-${size}.png`, await page.screenshot({ omitBackground: false }));
}
await browser.close();
console.log('icônes écrites');
