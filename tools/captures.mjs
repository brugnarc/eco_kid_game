// Captures d'écran headless (aucune fenêtre), une à la fois, aux deux formats cibles.
//
// Usage :
//   node tools/captures.mjs <dossier> [vues…] [--levels] [--size tel|tab]
//
// Sans vue : tous les jeux du registre (niveau 1 ; --levels = chaque niveau) et tous les
// numéros de fête. Vues possibles :
//   accueil                       l'accueil (4 pièces)
//   game:<id>[:<niveau>][:win]    ?test&speed=1&game=<id>&level=N ; « win » touche la bonne
//                                 réponse (data-answer) puis photographie l'effet
//   fete:<id>[@ms]                ?test&speed=1&celebrate=<id>, photo après ms (défaut 1800)
//   games | fetes                 tous les jeux / tous les numéros
//   <nom>=<requête>[@ms]          n'importe quelle URL : `parent=?test&parent@600`
//
// Lance le serveur de dev de Vite (pas de build nécessaire), lit la liste des jeux et des
// numéros dans le code, attend la fin des animations d'entrée (finies) avant chaque photo.
// Les captures ne se commitent pas (docs/captures/ est ignoré par git).

import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  if (i < 0) return undefined;
  const [, v] = args.splice(i, 2);
  return v ?? true;
};
const allLevels = args.includes('--levels');
if (allLevels) args.splice(args.indexOf('--levels'), 1);
const onlySize = flag('--size');
const OUT = args.shift();
if (!OUT) {
  console.error('usage : node tools/captures.mjs <dossier> [vues…] [--levels] [--size tel|tab]');
  process.exit(1);
}
mkdirSync(OUT, { recursive: true });

// port propre au checkout (comme la fumée), décalé pour ne pas croiser `npm test`
const PORT = 5900 + (createHash('md5').update(process.cwd()).digest().readUInt16BE(0) % 90);
const BASE = `http://127.0.0.1:${PORT}/`;
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore' });
const stop = () => server.kill();
process.on('exit', stop);
const until = Date.now() + 30000;
for (;;) {
  try {
    if ((await fetch(BASE)).ok) break;
  } catch { /* pas encore prêt */ }
  if (Date.now() > until) throw new Error('le serveur de Vite ne répond pas');
  await new Promise((r) => setTimeout(r, 200));
}

const SIZES = Object.entries({ tel: { width: 844, height: 390 }, tab: { width: 1180, height: 820 } }).filter(([k]) => !onlySize || k === onlySize);
const browser = await chromium.launch();

/** Jeux (id, nombre de niveaux) et numéros de fête, lus dans le code par le serveur de dev. */
async function discover() {
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  await p.goto(BASE + '?test');
  const found = await p.evaluate(async () => {
    const reg = await import('/src/core/registry.ts');
    const cel = await import('/src/mascot/celebrations/index.ts');
    return {
      games: reg.GAMES.map((g) => ({ id: g.id, levels: g.skill ? g.skill.levels.length : 1 })),
      fetes: cel.CELEBRATIONS.map((c) => c.id),
    };
  });
  await ctx.close();
  return found;
}

/** Une vue = { name, query, ms, win } */
function gameViews(g, level) {
  const levels = level ? [level] : allLevels ? Array.from({ length: g.levels }, (_, i) => i + 1) : [1];
  return levels.map((n) => ({ name: `jeu-${g.id}-n${n}`, query: `?test&speed=1&seed=1&game=${g.id}&level=${n}`, ms: 300 }));
}
const feteView = (id, ms = 1800) => ({ name: `fete-${id}`, query: `?test&speed=1&seed=1&celebrate=${id}`, ms, fixed: true });

let known;
const views = [];
for (const spec of args.length ? args : ['games', 'fetes']) {
  if (spec === 'games' || spec === 'fetes' || spec.startsWith('game:')) known ??= await discover();
  if (spec === 'accueil') views.push({ name: 'accueil', query: '?test&speed=1&coins=4', ms: 600 });
  else if (spec === 'games') known.games.forEach((g) => views.push(...gameViews(g)));
  else if (spec === 'fetes') known.fetes.forEach((id) => views.push(feteView(id)));
  else if (spec.startsWith('game:')) {
    const [, id, a, b] = spec.split(':');
    const g = known.games.find((x) => x.id === id);
    if (!g) throw new Error(`jeu inconnu : ${id}`);
    const level = a && a !== 'win' ? Number(a) : undefined;
    const win = a === 'win' || b === 'win';
    for (const v of gameViews(g, level)) views.push(win ? { ...v, name: `${v.name}-gagne`, win: true } : v);
  } else if (spec.startsWith('fete:')) {
    const [id, ms] = spec.slice(5).split('@');
    views.push(feteView(id, ms ? Number(ms) : undefined));
  } else if (spec.includes('=')) {
    const [name, rest] = spec.split(/=(.*)/s);
    const [query, ms] = rest.split('@');
    views.push({ name, query, ms: ms ? Number(ms) : 600 });
  } else throw new Error(`vue inconnue : ${spec}`);
}

/** Attend que les animations finies (entrées, transitions) soient terminées ; ignore les boucles. */
async function settle(p, maxMs = 6000) {
  await p.waitForFunction(
    () =>
      document.getAnimations().every((a) => {
        if (a.playState !== 'running') return true;
        const t = a.effect?.getComputedTiming();
        return !t || t.endTime === Infinity || t.iterations === Infinity;
      }),
    undefined,
    { timeout: maxMs, polling: 100 },
  ).catch(() => console.warn('  (animations encore en cours, photo quand même)'));
}

let errors = 0;
for (const [fmt, vp] of SIZES) {
  for (const v of views) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => {
      errors++;
      console.error(`${v.name} : ${e.message}`);
    });
    await p.goto(BASE + v.query);
    await p.waitForLoadState('networkidle');
    if (v.fixed) {
      await p.waitForTimeout(v.ms);
    } else {
      await p.waitForTimeout(v.ms);
      await settle(p);
      if (v.win) {
        const board = p.locator('[data-answer]').first();
        await board.waitFor({ timeout: 8000 });
        const a = await board.getAttribute('data-answer');
        await board.locator(`[data-id="${a}"]`).first().tap({ force: true });
        await p.waitForTimeout(900);
      }
    }
    await p.screenshot({ path: `${OUT}/${fmt}-${v.name}.png` });
    await ctx.close();
    console.log(`${fmt}-${v.name}.png`);
  }
}
await browser.close();
stop();
console.log(`${views.length * SIZES.length} captures dans ${OUT}${errors ? ` — ${errors} erreur(s) de page` : ''}`);
process.exit(errors ? 1 : 0);
