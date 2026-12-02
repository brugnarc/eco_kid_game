// E3 — Éclate le chiffre : « Où est le 4 ? », des bulles numérotées, toucher la bonne.
// Exemple de référence d'un jeu « choisis parmi N » : tout le jeu est dans makeRound().

import type { ChooseGame, Round } from '../../core/types';

/** Par niveau : nombre de bulles et plus grand chiffre possible. */
export const LEVELS = [
  { bubbles: 2, max: 3 },
  { bubbles: 3, max: 5 },
  { bubbles: 4, max: 9 },
];

const game: ChooseGame = {
  type: 'choose',
  id: 'eclate-chiffre',
  title: 'Éclate le chiffre',
  icon: '🫧',
  kind: 'earn',
  look: 'bubble',
  skill: {
    id: 'chiffres',
    label: 'Reconnaître les chiffres',
    levels: ['2 bulles, chiffres 1 à 3', '3 bulles, chiffres 1 à 5', '4 bulles, chiffres 1 à 9'],
  },

  makeRound(level, rng, previous): Round {
    const { bubbles, max } = LEVELS[Math.min(level, LEVELS.length) - 1];
    const all = Array.from({ length: max }, (_, i) => i + 1);
    // ne pas redemander le même chiffre deux fois de suite
    const targets = previous ? all.filter((n) => String(n) !== previous.answer) : all;
    const answer = rng.pick(targets);
    const others = rng.sample(all.filter((n) => n !== answer), bubbles - 1);
    const numbers = rng.shuffle([answer, ...others]);
    return {
      prompt: `Où est le ${answer} ?`,
      choices: numbers.map((n) => ({ id: String(n), name: String(n), visual: { text: String(n) } })),
      answer: String(answer),
      praise: `C'est le ${answer} !`,
    };
  },
};

export default game;
