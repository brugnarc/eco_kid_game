// Mesure de fluidité sur un appareil lent simulé : processeur ralenti (×6 par défaut),
// écran de tablette. Pour chaque écran : images par seconde et pire image, en headless.
//   node tools/perf.mjs [lenteur] [jeu…]       (vite preview doit pouvoir démarrer)
// Sur une machine chargée, ne comparer que des écrans mesurés dans le même passage.

import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';

const slow = Number(process.argv[2] ?? 6);
const only = process.argv.slice(3);
const games = only.length ? only : readdirSync('src/games').filter((d) => !d.includes('.'));
const port = 4610;
const srv = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { shell: true });
let log = '';
srv.stdout.on('data', (d) => (log += d));
srv.stderr.on('data', (d) => (log += d));
let url;
for (let i = 0; i < 200 && !url; i++) {
  await new Promise((r) => setTimeout(r, 300));
  url = log.replace(/\x1b\[[0-9;]*m/g, '').match(new RegExp(`http://localhost:${port}\\S*`))?.[0];
}
if (!url) {
  console.log(log); // souvent : un autre « vite preview » de ce dépôt tourne déjà (un seul permis)
  process.exit(1);
}
const browser = await chromium.launch();
const rows = [];
try {
  for (const id of ['_accueil', ...games]) {
    const page = await browser.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true, deviceScaleFactor: Number(process.env.DSF ?? 1.5) });
    const cdp = await page.context().newCDPSession(page);
    await page.goto(url + (id === '_accueil' ? '?test&speed=1&seed=2' : `?test&speed=1&seed=2&game=${id}`));
    await page.waitForTimeout(1200);
    if (id === 'voiture') {
      await page.locator('.vo-bays [data-car="rouge"]').tap();
      await page.locator('.vo-place').first().tap();
      await page.waitForSelector('[data-phase="drive"]', { timeout: 20000 });
    }
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
    await page.waitForTimeout(5000); // laisser la finesse s'adapter
    const r = await page.evaluate(
      () =>
        new Promise((done) => {
          const gaps = [];
          let last = performance.now();
          const t0 = last;
          const f = (now) => {
            gaps.push(now - last);
            last = now;
            if (now - t0 < 4000) requestAnimationFrame(f);
            else done(gaps.slice(2));
          };
          requestAnimationFrame(f);
        }),
    );
    const fps = (r.length / r.reduce((a, b) => a + b, 0)) * 1000;
    rows.push({ id, fps: Math.round(fps), pire: Math.round(Math.max(...r)), lentes: r.filter((g) => g > 50).length });
    await page.close();
  }
} finally {
  await browser.close();
  spawn('taskkill', ['/pid', String(srv.pid), '/T', '/F']);
}
rows.sort((a, b) => a.fps - b.fps);
console.log(`processeur ×${slow} — images/s, pire image (ms), images > 50 ms sur 4 s`);
for (const r of rows) console.log(`${r.id.padEnd(16)} ${String(r.fps).padStart(3)} i/s  pire ${String(r.pire).padStart(4)}  lentes ${r.lentes}`);
