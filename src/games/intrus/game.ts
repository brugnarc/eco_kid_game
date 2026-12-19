// E19 — L'intrus : « Lequel n'est pas pareil ? ». 3 pareils + 1 différent. D'abord très
// différent (une autre catégorie), puis plus subtil (même catégorie, puis couleur, puis taille).

import type { ChooseGame, ChoiceItem, Round } from '../../core/types';
import { ANIMALS } from '../../content/animals';
import { OBJECTS } from '../../content/objects';
import { COLORS } from '../../content/colors';
import { SHAPES } from '../../content/shapes';
import { h } from '../../ui/tap';
import './intrus.css';

interface Thing {
  id: string;
  emoji: string;
  name: string;
}

/** Les catégories : les animaux, puis chaque thème d'objets. */
export const GROUPS: Thing[][] = [
  ANIMALS.map(({ id, emoji, name }) => ({ id, emoji, name })),
  ...Object.values(OBJECTS).map((list) => list.map(({ id, emoji, name }) => ({ id, emoji, name }))),
];

export type Mode = 'categorie' | 'voisin' | 'couleur' | 'taille';
/** Un mode par niveau, du plus visible au plus subtil. */
export const LEVELS: Mode[] = ['categorie', 'voisin', 'couleur', 'taille'];

const BRIGHT = COLORS.filter((c) => ['rouge', 'bleu', 'jaune', 'vert', 'violet'].includes(c.id));
const PLAIN_SHAPES = SHAPES.filter((s) => ['rond', 'carre', 'triangle', 'coeur'].includes(s.id));

const shapeVisual = (path: string, fill: string) => ({
  render: (el: HTMLElement) => {
    el.innerHTML = `<svg class="intrus-shape" viewBox="-4 -4 108 108" width="70%" height="70%"><path d="${path}" fill="${fill}" stroke="var(--white)" stroke-width="5" stroke-linejoin="round"/></svg>`;
  },
});

const sized = (emoji: string, k: number) => ({
  render: (el: HTMLElement) => {
    const s = h('span', 'intrus-emoji', emoji);
    s.style.setProperty('--k', String(k));
    el.append(s);
  },
});

const game: ChooseGame = {
  type: 'choose',
  id: 'intrus',
  title: "L'intrus",
  icon: '🔍',
  kind: 'earn',
  look: 'card',
  skill: {
    id: 'intrus',
    label: "Trouver l'intrus",
    levels: ['Une autre catégorie', 'Un autre de la même catégorie', 'Une autre couleur', 'Une autre taille'],
  },

  makeRound(level, rng, previous): Round {
    const mode = LEVELS[Math.max(1, Math.min(level, LEVELS.length)) - 1];
    const prevName = previous?.choices.find((c) => c.id !== previous.answer)?.name;
    const same: Omit<ChoiceItem, 'id'>[] = [];
    let odd: Omit<ChoiceItem, 'id'>;
    let praise: string;

    if (mode === 'categorie' || mode === 'voisin') {
      const gi = rng.int(0, GROUPS.length - 1);
      const base = rng.pick(GROUPS[gi].filter((t) => t.id !== prevName));
      const pool = (mode === 'categorie' ? GROUPS.filter((_, i) => i !== gi).flat() : GROUPS[gi]).filter(
        (t) => t.id !== base.id && t.emoji !== base.emoji,
      );
      const other = rng.pick(pool);
      for (let i = 0; i < 3; i++) same.push({ name: base.id, visual: { emoji: base.emoji } });
      odd = { name: other.id, visual: { emoji: other.emoji } };
      praise = `C'est ${other.name} !`;
    } else if (mode === 'couleur') {
      const shape = rng.pick(PLAIN_SHAPES);
      const firstPool = BRIGHT.filter((c) => c.id !== prevName);
      const a = rng.pick(firstPool.length ? firstPool : BRIGHT);
      const b = rng.pick(BRIGHT.filter((c) => c.id !== a.id));
      for (let i = 0; i < 3; i++) same.push({ name: a.id, visual: shapeVisual(shape.path, a.css) });
      odd = { name: b.id, visual: shapeVisual(shape.path, b.css) };
      praise = `Celui-là est ${b.name} !`;
    } else {
      const t = rng.pick(GROUPS.flat().filter((x) => x.id !== prevName));
      const big = rng.next() < 0.5; // l'intrus est tantôt le petit, tantôt le grand
      for (let i = 0; i < 3; i++) same.push({ name: t.id, visual: sized(t.emoji, big ? 0.5 : 1) });
      odd = { name: `${t.id}-${big ? 'grand' : 'petit'}`, visual: sized(t.emoji, big ? 1 : 0.5) };
      praise = big ? 'Celui-là est tout grand !' : 'Celui-là est tout petit !';
    }

    const items = rng.shuffle([...same.map((s) => ({ ...s, odd: false })), { ...odd, odd: true }]);
    const choices = items.map(({ name, visual }, i) => ({ id: `c${i}`, name, visual }));
    return {
      prompt: "Lequel n'est pas pareil ?",
      choices,
      answer: `c${items.findIndex((c) => c.odd)}`,
      praise,
    };
  },
};

export default game;
