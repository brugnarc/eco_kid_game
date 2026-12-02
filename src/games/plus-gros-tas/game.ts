// E5 — Le plus gros tas : deux paniers d'objets, « Où il y a le plus de pommes ? ».
// D'abord un écart qui saute aux yeux (1 contre 5), puis des tas proches (3 contre 4),
// puis « le moins » mêlé au « le plus ».

import type { ChooseGame, Round, Visual } from '../../core/types';
import { OBJECTS, type Thing } from '../../content/objects';
import { h } from '../../ui/tap';
import './plus-gros-tas.css';

export const MAX = 6;

/** Par niveau : écart minimal et maximal entre les deux tas, « le moins » possible ou non. */
export const LEVELS = [
  { gapMin: 3, gapMax: 5, less: false },
  { gapMin: 1, gapMax: 1, less: false },
  { gapMin: 1, gapMax: 2, less: true },
];

export const THINGS: Thing[] = [...OBJECTS.fruits, ...OBJECTS.jouets, ...OBJECTS.nature];

function ofPlural(t: Thing): string {
  return /^[aeiouyéèêàâh]/i.test(t.plural) ? `d'${t.plural}` : `de ${t.plural}`;
}

/** Rangées d'un tas, du bas vers le haut : il a l'air d'un tas, pas d'une grille. */
const ROWS: Record<number, number[]> = { 1: [1], 2: [2], 3: [2, 1], 4: [3, 1], 5: [3, 2], 6: [3, 2, 1] };

/** Un panier et son tas de `n` objets. */
export function heap(n: number, t: Thing): Visual {
  return {
    render(el) {
      const box = h('span', 'tas');
      const pile = h('span', 'tas-pile');
      let k = 0;
      for (const count of ROWS[n]) {
        const row = h('span', 'tas-row');
        for (let i = 0; i < count; i++) {
          const s = h('span', 'tas-thing', t.emoji);
          s.style.setProperty('--k', String(k++));
          row.append(s);
        }
        pile.append(row);
      }
      box.append(pile, h('span', 'tas-basket'));
      el.append(box);
    },
  };
}

const game: ChooseGame = {
  type: 'choose',
  id: 'plus-gros-tas',
  title: 'Le plus gros tas',
  icon: '🧺',
  kind: 'earn',
  look: 'card',
  skill: {
    id: 'comparer',
    label: 'Comparer deux quantités',
    levels: ['Écart évident (1 contre 5)', 'Tas proches (3 contre 4)', '« Le plus » et « le moins »'],
  },

  makeRound(level, rng, previous): Round {
    const L = LEVELS[Math.min(level, LEVELS.length) - 1];
    const gap = rng.int(L.gapMin, L.gapMax);
    const small = rng.int(1, MAX - gap);
    const big = small + gap;
    const less = L.less && rng.next() < 0.5;
    const pool = previous ? THINGS.filter((t) => !previous.prompt.endsWith(`${t.plural} ?`)) : THINGS;
    const thing = rng.pick(pool);
    const [left, right] = rng.shuffle([big, small]);
    const want = less ? small : big;
    const answer = left === want ? 'gauche' : 'droite';
    return {
      prompt: `Où il y a le ${less ? 'moins' : 'plus'} ${ofPlural(thing)} ?`,
      choices: [
        { id: 'gauche', name: String(left), visual: heap(left, thing) },
        { id: 'droite', name: String(right), visual: heap(right, thing) },
      ],
      answer,
      praise: want === 1 ? `Là, il y en a juste ${thing.feminine ? 'une' : 'un'} !` : `Là, il y en a ${want} !`,
    };
  },
};

export default game;
