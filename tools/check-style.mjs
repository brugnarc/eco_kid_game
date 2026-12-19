#!/usr/bin/env node
// Garde-fou du style (lancé par `npm test`).
// Refuse toute couleur (#hex, rgb(), hsl()) ou taille en px écrite dans src/ hors de :
//   - src/ui/theme.css (le seul endroit des couleurs et tailles) ;
//   - src/mascot/ : le dessin du dragon et de ses numéros a droit à ses couleurs et à ses px,
//     mais les couleurs seulement en tête de fichier, au-dessus d'une ligne « FIN-PALETTE ».
// Usage : node tools/check-style.mjs [dossier]   (défaut : src)

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.argv[2] ?? 'src';
const EXT = /\.(ts|css|html)$/;
const COLOR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/;
const PX = /\b\d+(\.\d+)?px\b/;
const MATH_RANDOM = /\bMath\.random\s*\(/;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

/** Rend la liste des fautes d'un fichier : { line, text, why }. */
export function check(path, text) {
  const rel = path.split(sep).join('/');
  if (rel.endsWith('ui/theme.css')) return [];
  if (/\.(test|smoke)\.ts$/.test(rel)) return [];
  const mascot = rel.includes('/mascot/') || rel.startsWith('mascot/');
  const inGameTs = (rel.includes('/games/') || rel.startsWith('games/')) && rel.endsWith('.ts');
  const out = [];
  let inPalette = mascot && text.includes('FIN-PALETTE');
  let inBlockComment = false;
  text.split(/\r?\n/).forEach((line, i) => {
    if (mascot && line.includes('FIN-PALETTE')) {
      inPalette = false;
      return;
    }
    let code = '';
    let idx = 0;
    while (idx < line.length) {
      if (inBlockComment) {
        const end = line.indexOf('*/', idx);
        if (end === -1) break;
        inBlockComment = false;
        idx = end + 2;
      } else {
        const bStart = line.indexOf('/*', idx);
        const lStart = line.indexOf('//', idx);
        const validLineComment = lStart !== -1 && (lStart === 0 || line[lStart - 1] !== ':');
        if (bStart !== -1 && (!validLineComment || bStart < lStart)) {
          code += line.slice(idx, bStart);
          inBlockComment = true;
          idx = bStart + 2;
        } else if (validLineComment) {
          code += line.slice(idx, lStart);
          break;
        } else {
          code += line.slice(idx);
          break;
        }
      }
    }
    if (COLOR.test(code) && !(mascot && inPalette)) out.push({ line: i + 1, text: line.trim(), why: 'couleur écrite en dur' });
    if (PX.test(code) && !mascot) out.push({ line: i + 1, text: line.trim(), why: 'taille en px écrite en dur' });
    if (inGameTs && MATH_RANDOM.test(code)) out.push({ line: i + 1, text: line.trim(), why: 'Math.random() interdit dans un jeu (utiliser rng)' });
  });
  return out;
}

const isMain = process.argv[1] && (import.meta.url === pathToFileURL(process.argv[1]).href || process.argv[1].endsWith('check-style.mjs'));
if (isMain) {
  const files = walk(ROOT).filter((f) => EXT.test(f));
  let n = 0;
  for (const f of files) {
    for (const e of check(f, readFileSync(f, 'utf8'))) {
      n++;
      console.error(`${relative('.', f)}:${e.line}  ${e.why} — nommer une variable de src/ui/theme.css\n    ${e.text}`);
    }
  }
  if (n) {
    console.error(`\ncheck-style : ${n} faute(s).`);
    process.exit(1);
  }
  console.log(`check-style : ${files.length} fichiers, aucun littéral de couleur ni de px hors de theme.css.`);
}
