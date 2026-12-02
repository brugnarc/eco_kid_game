#!/usr/bin/env node
// Garde-fou du style (lancé par `npm test`).
// Refuse toute couleur (#hex, rgb(), hsl()) ou taille en px écrite dans src/ hors de :
//   - src/ui/theme.css (le seul endroit des couleurs et tailles) ;
//   - src/mascot/ : le dessin du dragon et de ses numéros a droit à ses couleurs et à ses px,
//     mais les couleurs seulement en tête de fichier, au-dessus d'une ligne « FIN-PALETTE ».
// Usage : node tools/check-style.mjs [dossier]   (défaut : src)

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = process.argv[2] ?? 'src';
const EXT = /\.(ts|css|html)$/;
const COLOR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/;
const PX = /\b\d+(\.\d+)?px\b/;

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
  const out = [];
  let inPalette = mascot && text.includes('FIN-PALETTE');
  text.split(/\r?\n/).forEach((line, i) => {
    if (mascot && line.includes('FIN-PALETTE')) {
      inPalette = false;
      return;
    }
    const code = line.replace(/^\s*\/\/.*$/, '').replace(/^\s*\*.*$/, '').replace(/\/\*.*?\*\//g, '');
    if (COLOR.test(code) && !(mascot && inPalette)) out.push({ line: i + 1, text: line.trim(), why: 'couleur écrite en dur' });
    if (PX.test(code) && !mascot) out.push({ line: i + 1, text: line.trim(), why: 'taille en px écrite en dur' });
  });
  return out;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1].endsWith('check-style.mjs')) {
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
