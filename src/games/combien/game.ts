// E2 — Combien ? Des objets sont posés sur un plateau : « Combien il y a de pommes ? ».
// L'enfant touche la bonne réponse : une face de dé (points) aux premiers niveaux, puis un chiffre.

import type { ChooseGame, Round, Visual } from '../../core/types';
import { OBJECTS, type Thing } from '../../content/objects';
import { h } from '../../ui/tap';
import './combien.css';

/** Par niveau : nombre d'objets possible, nombre de réponses, forme des réponses. */
export const LEVELS = [
  { min: 1, max: 3, answers: 2, dots: true },
  { min: 1, max: 5, answers: 2, dots: true },
  { min: 1, max: 5, answers: 2, dots: false },
  { min: 1, max: 5, answers: 3, dots: false },
];

/** Les objets qu'on compte : des choses qu'Arthur connaît, faciles à reconnaître en petit. */
export const THINGS: Thing[] = [...OBJECTS.fruits, ...OBJECTS.jouets, ...OBJECTS.nature, ...OBJECTS.vehicules];

/** « de pommes », « d'oranges ». */
export function ofPlural(t: Thing): string {
  return /^[aeiouyéèêàâh]/i.test(t.plural) ? `d'${t.plural}` : `de ${t.plural}`;
}

/** « 1 pomme » se dit « une pomme », « un ballon ». */
export function countPhrase(n: number, t: Thing): string {
  if (n === 1) return `${t.feminine ? 'une' : 'un'} ${t.name.replace(/^(la |le |l')/, '')}`;
  return `${n} ${t.plural}`;
}

/** Positions des points d'un dé (sur une grille 3×3, en centièmes). */
const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[28, 22], [72, 22], [28, 50], [72, 50], [28, 78], [72, 78]],
};

/** Une face de dé dessinée en SVG (couleurs par classes, voir combien.css). */
export function dice(n: number): Visual {
  return {
    render(el) {
      const dots = PIPS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10"/>`).join('');
      el.append(h('span', 'cb-dice', `<svg viewBox="0 0 100 100" aria-hidden="true">${dots}</svg>`));
    },
  };
}

/** Le plateau : `n` objets en ligne, bien séparés pour qu'on les compte du doigt. */
function tray(n: number, t: Thing): Visual {
  return {
    render(el) {
      const box = h('div', 'cb-tray');
      for (let i = 0; i < n; i++) {
        const s = h('span', 'cb-thing', t.emoji);
        s.style.setProperty('--i', String(i));
        box.append(s);
      }
      el.append(box);
    },
  };
}

const game: ChooseGame = {
  type: 'choose',
  id: 'combien',
  title: 'Combien ?',
  icon: '🍎',
  kind: 'earn',
  look: 'card',
  skill: {
    id: 'quantite',
    label: 'Dire combien il y en a',
    levels: ['1 à 3 objets, réponses en points', '1 à 5 objets, réponses en points', '1 à 5 objets, réponses en chiffres', '1 à 5 objets, 3 réponses'],
  },

  makeRound(level, rng, previous): Round {
    const L = LEVELS[Math.min(level, LEVELS.length) - 1];
    const all = Array.from({ length: L.max - L.min + 1 }, (_, i) => L.min + i);
    const targets = previous ? all.filter((n) => String(n) !== previous.answer) : all;
    const n = rng.pick(targets);
    const thing = rng.pick(THINGS);
    const others = rng.sample(all.filter((k) => k !== n), L.answers - 1);
    const numbers = rng.shuffle([n, ...others]);
    return {
      prompt: `Combien il y a ${ofPlural(thing)} ?`,
      scene: tray(n, thing),
      choices: numbers.map((k) => ({ id: String(k), name: String(k), visual: L.dots ? dice(k) : { text: String(k) } })),
      answer: String(n),
      praise: `Il y a ${countPhrase(n, thing)} !`,
    };
  },
};

export default game;
