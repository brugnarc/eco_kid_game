// E20 — Les ombres : « Où est l'ombre du canard ? ». L'objet en couleur en haut, 2 puis 3
// silhouettes noires (l'emoji en filtre brightness(0)). À la réussite l'ombre reprend ses couleurs.

import type { ChooseGame, Round } from '../../core/types';
import { ANIMALS } from '../../content/animals';
import { OBJECTS } from '../../content/objects';
import { h } from '../../ui/tap';
import './ombres.css';

interface Thing {
  id: string;
  emoji: string;
  name: string;
}

/** Emoji dont l'ombre est une simple tête ou un rond : trop pareilles entre elles. */
const BLOB = new Set([
  'vache', 'chat', 'chien', 'cochon', 'cheval', 'poule', 'lion', 'singe', 'grenouille', 'loup', 'lapin',
  'pomme', 'orange', 'ballon', 'soleil', 'tasse', 'nuage', 'ballon-baudruche',
]);

/** Les familles (pour rapprocher les silhouettes aux niveaux durs). */
export const GROUPS: Thing[][] = [
  ANIMALS.map(({ id, emoji, name }) => ({ id, emoji, name })),
  ...Object.values(OBJECTS).map((l) => l.map(({ id, emoji, name }) => ({ id, emoji, name }))),
]
  .map((g) => g.filter((t) => !BLOB.has(t.id)))
  .filter((g) => g.length >= 4);

/** Par niveau : nombre d'ombres, et si elles viennent de la même famille (plus dur). */
export const LEVELS = [
  { shadows: 2, sameGroup: false },
  { shadows: 3, sameGroup: false },
  { shadows: 3, sameGroup: true },
  { shadows: 4, sameGroup: true },
];

/** « du chat », « de la poule », « de l'avion ». */
export function ofName(name: string): string {
  if (name.startsWith('le ')) return `du ${name.slice(3)}`;
  return `de ${name}`;
}

const shadow = (emoji: string) => ({
  render: (el: HTMLElement) => {
    el.append(h('span', 'ombre-emoji', emoji));
  },
});

const game: ChooseGame = {
  type: 'choose',
  id: 'ombres',
  title: 'Les ombres',
  icon: '👤',
  kind: 'earn',
  look: 'card',
  skill: {
    id: 'ombres',
    label: 'Associer un objet à son ombre',
    levels: ['2 ombres très différentes', '3 ombres très différentes', '3 ombres de la même famille', '4 ombres de la même famille'],
  },

  makeRound(level, rng, previous): Round {
    const { shadows, sameGroup } = LEVELS[Math.max(1, Math.min(level, LEVELS.length)) - 1];
    const gi = rng.int(0, GROUPS.length - 1);
    const target = rng.pick(GROUPS[gi].filter((t) => t.id !== previous?.answer));
    let others: Thing[];
    if (sameGroup) {
      others = rng.sample(GROUPS[gi].filter((t) => t.id !== target.id && t.emoji !== target.emoji), shadows - 1);
    } else {
      // une ombre par autre famille : des silhouettes bien différentes, sans doublon d'id/emoji
      const groups = rng.sample(GROUPS.filter((_, i) => i !== gi), shadows - 1);
      const usedIds = new Set([target.id]);
      const usedEmojis = new Set([target.emoji]);
      others = groups.map((g) => {
        const pick = rng.pick(g.filter((t) => !usedIds.has(t.id) && !usedEmojis.has(t.emoji)));
        usedIds.add(pick.id);
        usedEmojis.add(pick.emoji);
        return pick;
      });
    }
    return {
      prompt: `Où est l'ombre ${ofName(target.name)} ?`,
      scene: { emoji: target.emoji },
      choices: rng.shuffle([target, ...others]).map((t) => ({ id: t.id, name: t.name.replace(/^(la |le |l')/, ''), visual: shadow(t.emoji) })),
      answer: target.id,
      praise: `C'est l'ombre ${ofName(target.name)} !`,
    };
  },
};

export default game;
