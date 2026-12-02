// E4 — Les doigts : une main (SVG dessiné par le code) lève N doigts, l'enfant touche le chiffre.
// On compte comme en France : le pouce d'abord, puis l'index, le majeur… Au-delà de 5, deux
// mains : la première est grande ouverte (5), la seconde montre le reste.

import type { ChooseGame, Round, Visual } from '../../core/types';
import { h } from '../../ui/tap';
import './doigts.css';

/** Par niveau : plage de nombres montrés et nombre de réponses. */
export const LEVELS = [
  { min: 1, max: 3, answers: 2 },
  { min: 1, max: 5, answers: 3 },
  { min: 6, max: 10, answers: 3 },
];

const NUM = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'];

/** Un doigt : base (sur la paume), bout levé, bout replié, épaisseur. Pouce à droite. */
const FINGERS: { x: number; up: number; w: number }[] = [
  { x: 64, up: 16, w: 10 }, // index
  { x: 51, up: 10, w: 10 }, // majeur
  { x: 38, up: 16, w: 10 }, // annulaire
  { x: 25, up: 28, w: 9 }, // auriculaire
];
const BASE = 60;
const FOLD = 52;

function line(x1: number, y1: number, x2: number, y2: number, w: number): string {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${w}"/>`;
}

/** Le dessin d'une main qui lève `n` doigts (0 à 5) ; `mirror` la retourne (pouce à gauche). */
export function handSvg(n: number, mirror = false): string {
  const thumbUp = n >= 1;
  const parts: string[] = [line(46, 80, 46, 98, 52)]; // la paume
  FINGERS.forEach((f, i) => {
    const up = n >= i + 2;
    parts.push(line(f.x, BASE, f.x, up ? f.up : FOLD, f.w));
  });
  if (thumbUp) parts.push(line(66, 98, 88, 62, 14));
  const body = parts.join('');
  const edge = `<g class="dg-edge">${body.replace(/stroke-width="(\d+)"/g, (_, w) => `stroke-width="${Number(w) + 7}"`)}</g>`;
  const fill = `<g class="dg-fill">${body}</g>`;
  // le pouce replié passe devant la paume : son propre liseré
  const fold = thumbUp ? '' : `<g class="dg-edge">${line(66, 100, 50, 84, 21)}</g><g class="dg-fill">${line(66, 100, 50, 84, 14)}</g>`;
  // les plis des doigts repliés : un petit trait sur la paume
  const creases = FINGERS.filter((_, i) => n < i + 2).map((f) => `<line class="dg-crease" x1="${f.x - 4}" y1="${FOLD + 6}" x2="${f.x + 4}" y2="${FOLD + 6}"/>`).join('');
  const flip = mirror ? ' transform="translate(100 0) scale(-1 1)"' : '';
  return `<svg viewBox="0 0 100 130" aria-hidden="true"><g${flip}>${edge}${fill}${creases}${fold}</g></svg>`;
}

/** La scène : une ou deux mains. */
export function hands(n: number): Visual {
  return {
    render(el) {
      const box = h('div', 'dg-hands');
      const counts = n > 5 ? [5, n - 5] : [n];
      counts.forEach((k, i) => {
        // deux mains paumes vers nous : les pouces se font face
        const hand = h('span', 'dg-hand', handSvg(k, counts.length === 2 && i === 1));
        hand.style.setProperty('--i', String(i));
        box.append(hand);
      });
      el.append(box);
    },
  };
}

const game: ChooseGame = {
  type: 'choose',
  id: 'doigts',
  title: 'Les doigts',
  icon: '🖐️',
  kind: 'earn',
  look: 'card',
  skill: {
    id: 'doigts',
    label: 'Compter sur ses doigts',
    levels: ['Une main, 1 à 3 doigts', 'Une main, 1 à 5 doigts', 'Deux mains, 6 à 10 doigts'],
  },

  makeRound(level, rng, previous): Round {
    const L = LEVELS[Math.min(level, LEVELS.length) - 1];
    const all = Array.from({ length: L.max - L.min + 1 }, (_, i) => L.min + i);
    const targets = previous ? all.filter((n) => String(n) !== previous.answer) : all;
    const n = rng.pick(targets);
    const others = rng.sample(all.filter((k) => k !== n), L.answers - 1);
    const numbers = rng.shuffle([n, ...others]);
    return {
      prompt: 'Combien de doigts ?',
      scene: hands(n),
      choices: numbers.map((k) => ({ id: String(k), name: String(k), visual: { text: String(k) } })),
      answer: String(n),
      praise: n === 1 ? 'Un doigt !' : `${NUM[n][0].toUpperCase()}${NUM[n].slice(1)} doigts !`,
    };
  },
};

export default game;
