// E16 — Les formes : une forme de couleur en haut, des trous en dessous ; il touche le trou
// où elle rentre. À la réussite la forme remplit son trou (CSS de formes.css).

import type { ChooseGame, Round } from '../../core/types';
import { SHAPES, type Shape } from '../../content/shapes';
import { COLORS } from '../../content/colors';
import './formes.css';

/** Ordre d'introduction : rond, carré, triangle → étoile, cœur, ovale. */
export const ORDER = ['rond', 'carre', 'triangle', 'etoile', 'coeur', 'ovale'];

/** Par niveau : combien de formes connues (début d'ORDER) et combien de trous. */
export const LEVELS = [
  { pool: 3, holes: 2 },
  { pool: 3, holes: 3 },
  { pool: 6, holes: 3 },
  { pool: 6, holes: 4 },
];

/** Couleurs vives pour la pièce (pas noir ni blanc : on doit voir la forme). */
const PIECE_COLORS = COLORS.filter((c) => !['noir', 'blanc', 'marron'].includes(c.id));

const shapeOf = (id: string): Shape => SHAPES.find((s) => s.id === id)!;

function pieceSvg(s: Shape, fill: string): string {
  return `<svg class="forme-piece" viewBox="-4 -4 108 108" width="100%" height="100%">
    <path d="${s.path}" fill="${fill}" stroke="var(--white)" stroke-width="5" stroke-linejoin="round"/>
    <path d="${s.path}" fill="none" stroke="var(--shadow)" stroke-width="2" stroke-linejoin="round" transform="translate(50 50) scale(.86) translate(-50 -50)"/>
  </svg>`;
}

function holeSvg(s: Shape, fill: string): string {
  return `<svg class="forme-hole" viewBox="-4 -4 108 108" width="100%" height="100%">
    <path d="${s.path}" fill="var(--lagoon-ink)" stroke="var(--cream-edge)" stroke-width="5" stroke-linejoin="round"/>
    <path class="forme-fill" d="${s.path}" fill="${fill}" stroke="var(--white)" stroke-width="5" stroke-linejoin="round"/>
  </svg>`;
}

const svgVisual = (html: string) => ({ render: (el: HTMLElement) => { el.innerHTML = html; } });

const game: ChooseGame = {
  type: 'choose',
  id: 'formes',
  title: 'Les formes',
  icon: '🔺',
  kind: 'earn',
  look: 'card',
  skill: {
    id: 'formes',
    label: 'Reconnaître les formes',
    levels: [
      '2 trous : rond, carré, triangle',
      '3 trous : rond, carré, triangle',
      '3 trous : + étoile, cœur, ovale',
      '4 trous : les 6 formes',
    ],
  },

  makeRound(level, rng, previous): Round {
    const { pool, holes } = LEVELS[Math.min(level, LEVELS.length) - 1];
    const ids = ORDER.slice(0, pool);
    const targets = previous ? ids.filter((id) => id !== previous.answer) : ids;
    const answer = rng.pick(targets);
    const others = rng.sample(ids.filter((id) => id !== answer), holes - 1);
    const color = rng.pick(PIECE_COLORS).css;
    const s = shapeOf(answer);
    return {
      prompt: `Où va ${s.name} ?`,
      scene: svgVisual(pieceSvg(s, color)),
      choices: rng.shuffle([answer, ...others]).map((id) => {
        const o = shapeOf(id);
        return { id, name: o.name, visual: svgVisual(holeSvg(o, color)) };
      }),
      answer,
      praise: `C'est ${s.name} !`,
    };
  },
};

export default game;
