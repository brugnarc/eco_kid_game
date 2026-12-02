// E12 — Qui est content ? Des visages dessinés (SVG, grands et expressifs) : toucher celui
// qui montre l'émotion demandée. Niveaux : content/triste → + colère, surpris → toutes.

import type { ChooseGame, Round } from '../../core/types';
import { EMOTIONS } from '../../content/emotions';
import { faceSvg } from './faces';
import './emotions.css';

export const LEVELS = [
  { choices: 2, ids: ['content', 'triste'], label: 'Content ou triste' },
  { choices: 3, ids: ['content', 'triste', 'colere', 'surpris'], label: '+ en colère, surpris' },
  { choices: 3, ids: EMOTIONS.map((e) => e.id), label: 'Toutes les émotions' },
];

/** « Il est content » → « Qui est content ? ». */
export function question(phrase: string): string {
  return `${phrase.replace(/^Il /, 'Qui ')} ?`;
}

const game: ChooseGame = {
  type: 'choose',
  id: 'emotions',
  title: 'Qui est content ?',
  icon: '😀',
  kind: 'earn',
  look: 'card',
  skill: { id: 'emotions', label: 'Reconnaître les émotions', levels: LEVELS.map((l) => l.label) },

  makeRound(level, rng, previous): Round {
    const { choices: n, ids } = LEVELS[Math.min(Math.max(level, 1), LEVELS.length) - 1];
    const pool = EMOTIONS.filter((e) => ids.includes(e.id));
    const answer = rng.pick(pool.filter((e) => e.id !== previous?.answer));
    const others = rng.sample(pool.filter((e) => e.id !== answer.id), n - 1);
    return {
      prompt: question(answer.phrase),
      choices: rng.shuffle([answer, ...others]).map((e) => ({
        id: e.id,
        name: e.name,
        visual: { render: (el: HTMLElement) => el.insertAdjacentHTML('beforeend', faceSvg(e.id)) },
      })),
      answer: answer.id,
      praise: `${answer.phrase} !`,
    };
  },
};

export default game;
