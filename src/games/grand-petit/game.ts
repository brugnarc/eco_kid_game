// E17 — Grand et petit : « Touche le plus grand éléphant ! ». Le même animal en plusieurs
// tailles, posés sur le sol de leur carte. 2 tailles très différentes → 3 tailles →
// « le plus petit » mêlé.

import type { ChooseGame, Round } from '../../core/types';
import { ANIMALS, type Animal } from '../../content/animals';
import { h } from '../../ui/tap';
import './grand-petit.css';

/** Par niveau : les échelles montrées (1 = la plus grande) et si l'on demande aussi « petit ». */
export const LEVELS = [
  { sizes: [1, 0.42], small: false },
  { sizes: [1, 0.68, 0.4], small: false },
  { sizes: [1, 0.42], small: true },
  { sizes: [1, 0.68, 0.4], small: true },
];

/** Accord : « la plus grande vache », « le plus grand éléphant ». Les noms en « l' » ne
 *  disent pas leur genre : on ne garde que ceux qu'on sait masculins. */
const ELIDED_MASC = ['elephant', 'oiseau'];
export const POOL: Animal[] = ANIMALS.filter((a) => !a.name.startsWith("l'") || ELIDED_MASC.includes(a.id));
const feminine = (a: Animal) => a.name.startsWith('la ');
const noun = (a: Animal) => a.name.replace(/^(le |la |l')/, '');

export function askFor(a: Animal, small: boolean): string {
  const f = feminine(a);
  const adj = small ? (f ? 'petite' : 'petit') : (f ? 'grande' : 'grand');
  return `${f ? 'la' : 'le'} plus ${adj} ${noun(a)}`;
}

const game: ChooseGame = {
  type: 'choose',
  id: 'grand-petit',
  title: 'Grand et petit',
  icon: '🐘',
  kind: 'earn',
  look: 'card',
  skill: {
    id: 'tailles',
    label: 'Comparer les tailles',
    levels: [
      '2 tailles, le plus grand',
      '3 tailles, le plus grand',
      '2 tailles, grand ou petit',
      '3 tailles, grand ou petit',
    ],
  },

  makeRound(level, rng, previous): Round {
    const { sizes, small } = LEVELS[Math.min(level, LEVELS.length) - 1];
    const prevAnimal = previous?.choices[0]?.name;
    const animal = rng.pick(POOL.filter((a) => a.id !== prevAnimal));
    const wantSmall = small && rng.next() < 0.5;
    // id = rang de taille : s0 la plus grande … sN la plus petite
    const ids = sizes.map((_, i) => `s${i}`);
    const answer = wantSmall ? ids[ids.length - 1] : ids[0];
    const what = askFor(animal, wantSmall);
    return {
      prompt: `Touche ${what} !`,
      choices: rng.shuffle(ids).map((id) => {
        const scale = sizes[Number(id.slice(1))];
        return {
          id,
          name: animal.id,
          visual: {
            render: (el: HTMLElement) => {
              const cell = h('span', 'gp-cell');
              const em = h('span', 'gp-animal', animal.emoji);
              em.style.setProperty('--k', String(scale));
              cell.append(h('span', 'gp-ground'), em);
              el.append(cell);
            },
          },
        };
      }),
      answer,
      praise: `C'est ${what} !`,
    };
  },
};

export default game;
