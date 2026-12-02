// E15 — Range les couleurs : un jouet d'une couleur apparaît, il touche la boîte de la même
// couleur. La consigne ne dit pas la couleur (il la reconnaît à l'œil) ; la voix la dit après.
// À la réussite, le jouet saute dans sa boîte (classe is-win du socle, CSS de couleurs.css).

import type { ChooseGame, Round } from '../../core/types';
import { colorById, type ColorEntry } from '../../content/colors';
import './couleurs.css';

/** Ordre d'introduction des couleurs (brief : rouge/bleu/jaune → vert, orange → …). */
export const ORDER = ['rouge', 'bleu', 'jaune', 'vert', 'orange', 'rose', 'violet', 'marron', 'noir', 'blanc'];

/** Par niveau : combien de couleurs connues (début d'ORDER) et combien de boîtes. */
export const LEVELS = [
  { pool: 3, boxes: 2 },
  { pool: 5, boxes: 3 },
  { pool: 8, boxes: 3 },
  { pool: 10, boxes: 4 },
];

interface Toy {
  id: string;
  name: string;
  feminine: boolean;
  /** Dessin SVG (viewBox 0 0 100 100) ; `c` = la couleur (variable CSS). */
  svg: (c: string) => string;
}

const EDGE = 'stroke="var(--shadow-strong)" stroke-width="3" stroke-linejoin="round"';

const TOYS: Toy[] = [
  {
    id: 'balle', name: 'la balle', feminine: true,
    svg: (c) => `<circle cx="50" cy="52" r="40" fill="${c}" ${EDGE}/>
      <path d="M14 40 Q50 62 86 40 L88 50 Q50 74 12 50 Z" fill="var(--shine)"/>
      <ellipse cx="36" cy="30" rx="10" ry="6" fill="var(--shine)"/>`,
  },
  {
    id: 'cube', name: 'le cube', feminine: false,
    svg: (c) => `<path d="M20 34 L50 20 L82 34 L82 78 L52 92 L20 78 Z" fill="${c}" ${EDGE}/>
      <path d="M20 34 L50 20 L82 34 L52 48 Z" fill="var(--shine)"/>
      <path d="M52 48 L82 34 L82 78 L52 92 Z" fill="var(--shadow)"/>`,
  },
  {
    id: 'voiture', name: 'la voiture', feminine: true,
    svg: (c) => `<path d="M8 66 L12 50 L28 46 L38 30 L66 30 L78 46 L92 52 L92 66 Z" fill="${c}" ${EDGE}/>
      <path d="M41 35 L52 35 L52 46 L33 46 Z M57 35 L64 35 L72 46 L57 46 Z" fill="var(--shine)"/>
      <circle cx="28" cy="68" r="11" fill="var(--lagoon-ink)"/><circle cx="28" cy="68" r="4" fill="var(--cream-edge)"/>
      <circle cx="72" cy="68" r="11" fill="var(--lagoon-ink)"/><circle cx="72" cy="68" r="4" fill="var(--cream-edge)"/>`,
  },
  {
    id: 'ballon', name: 'le ballon', feminine: false,
    svg: (c) => `<path d="M50 70 Q44 82 52 96" fill="none" stroke="var(--lagoon-ink)" stroke-width="2.5"/>
      <ellipse cx="50" cy="38" rx="29" ry="34" fill="${c}" ${EDGE}/>
      <path d="M46 71 L54 71 L50 66 Z" fill="${c}" ${EDGE}/>
      <ellipse cx="39" cy="24" rx="7" ry="10" fill="var(--shine)"/>`,
  },
];

/** La boîte ouverte d'une couleur, avec le jouet caché dedans (montré à la réussite). */
function boxSvg(c: string, toy: string): string {
  return `<svg class="coul-box" viewBox="0 0 100 100" width="100%" height="100%">
    <rect x="12" y="30" width="76" height="22" rx="6" fill="${c}" ${EDGE}/>
    <rect x="16" y="33" width="68" height="16" rx="4" fill="var(--shadow-strong)"/>
    <g class="coul-in"><svg x="25" y="2" width="50" height="50" viewBox="0 0 100 100">${toy}</svg></g>
    <path d="M10 44 H90 L84 90 Q83 94 78 94 H22 Q17 94 16 90 Z" fill="${c}" ${EDGE}/>
    <path d="M18 52 H82 L81 60 H19 Z" fill="var(--shine)"/>
  </svg>`;
}

const svgVisual = (html: string) => ({ render: (el: HTMLElement) => { el.innerHTML = html; } });

const game: ChooseGame = {
  type: 'choose',
  id: 'couleurs',
  title: 'Range les couleurs',
  icon: '🎨',
  kind: 'earn',
  look: 'card',
  skill: {
    id: 'couleurs',
    label: 'Reconnaître les couleurs',
    levels: [
      '2 boîtes : rouge, bleu, jaune',
      '3 boîtes : + vert, orange',
      '3 boîtes : + rose, violet, marron',
      '4 boîtes : les 10 couleurs',
    ],
  },

  makeRound(level, rng, previous): Round {
    const { pool, boxes } = LEVELS[Math.min(level, LEVELS.length) - 1];
    const colors = ORDER.slice(0, pool).map((id) => colorById(id)!) as ColorEntry[];
    const targets = previous ? colors.filter((c) => c.id !== previous.answer) : colors;
    const answer = rng.pick(targets);
    const others = rng.sample(colors.filter((c) => c.id !== answer.id), boxes - 1);
    const toy = rng.pick(TOYS);
    const shown = rng.shuffle([answer, ...others]);
    const adj = toy.feminine ? answer.feminine : answer.name;
    const noun = toy.name.charAt(0).toUpperCase() + toy.name.slice(1);
    return {
      prompt: `Où va ${toy.name} ?`,
      scene: svgVisual(`<svg class="coul-toy" viewBox="0 0 100 100" width="100%" height="100%">${toy.svg(answer.css)}</svg>`),
      choices: shown.map((c) => ({ id: c.id, name: c.name, visual: svgVisual(boxSvg(c.css, toy.svg(answer.css))) })),
      answer: answer.id,
      praise: `${noun} ${adj} !`,
    };
  },
};

export default game;
