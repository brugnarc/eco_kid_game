// E18 — Les motifs : « rouge, bleu, rouge, bleu… Qu'est-ce qui vient après ? ».
// Une rangée qui se répète, une case « ? » au bout ; il touche ce qui vient après.
// AB → AAB → ABC, couleurs puis animaux. À la réussite la case « ? » se remplit.

import type { ChooseGame, Round, Visual } from '../../core/types';
import { COLORS } from '../../content/colors';
import { ANIMALS } from '../../content/animals';
import { h } from '../../ui/tap';
import './motifs.css';

export interface Item {
  id: string;
  /** Ce que dit la voix dans la rangée : « rouge », « chat ». */
  word: string;
  /** Avec l'article, pour la félicitation : « le chat ». */
  full: string;
  visual: Visual;
}

/** Par niveau : le motif (indices dans les éléments tirés), la matière et le nombre de choix. */
export const LEVELS: { pattern: number[]; kind: 'couleurs' | 'animaux' | 'mêlé'; choices: number }[] = [
  { pattern: [0, 1], kind: 'couleurs', choices: 2 },
  { pattern: [0, 1], kind: 'animaux', choices: 3 },
  { pattern: [0, 0, 1], kind: 'mêlé', choices: 3 },
  { pattern: [0, 1, 2], kind: 'mêlé', choices: 3 },
];

/** Couleurs bien distinctes (pas de rose à côté du rouge pour un petit). */
const COLOR_ITEMS: Item[] = COLORS.filter((c) => ['rouge', 'bleu', 'jaune', 'vert', 'violet', 'orange'].includes(c.id)).map((c) => ({
  id: c.id,
  word: c.name,
  full: c.name,
  visual: { color: c.css },
}));

const ANIMAL_ITEMS: Item[] = ANIMALS.map((a) => ({ id: a.id, word: a.name.replace(/^(le |la |l')/, ''), full: a.name, visual: { emoji: a.emoji } }));

/** Combien d'éléments montrer avant le « ? » pour un motif de période p. */
export function shownLength(p: number, r: number): number {
  return p === 2 ? 4 + r : 5 + r; // r ∈ {0,1,2}
}

function token(item: Item | null, cls = ''): HTMLElement {
  const t = h('span', `motif-tok ${cls}`.trim());
  if (!item) return t;
  const v = item.visual;
  if ('color' in v) {
    const s = h('span', 'motif-dot');
    s.style.background = v.color;
    t.append(s);
  } else if ('emoji' in v) t.append(h('span', 'motif-emoji', v.emoji));
  return t;
}

const game: ChooseGame = {
  type: 'choose',
  id: 'motifs',
  title: 'Les motifs',
  icon: '🔁',
  kind: 'earn',
  look: 'card',
  skill: {
    id: 'motifs',
    label: 'Continuer un motif',
    levels: ['AB en couleurs, 2 choix', 'AB en animaux, 3 choix', 'AAB, 3 choix', 'ABC, 3 choix'],
  },

  makeRound(level, rng, previous): Round {
    const { pattern, kind, choices } = LEVELS[Math.min(level, LEVELS.length) - 1];
    const useColors = kind === 'couleurs' || (kind === 'mêlé' && rng.next() < 0.5);
    const source = useColors ? COLOR_ITEMS : ANIMAL_ITEMS;
    const period = pattern.length;
    const distinct = Math.max(...pattern) + 1;
    // les éléments du motif + de quoi compléter les choix (un intrus si besoin)
    const picked = rng.sample(source, Math.max(distinct, choices));
    const len = shownLength(period, rng.int(0, 2));
    const seq = Array.from({ length: len }, (_, i) => picked[pattern[i % period]]);
    let next = picked[pattern[len % period]];
    // éviter la même réponse deux fois de suite quand c'est possible
    if (previous && next.id === previous.answer) {
      // un cran plus loin dans le motif, la réponse change (sauf AA… : on garde)
      const len2 = len + 1 <= shownLength(period, 2) ? len + 1 : len - 1;
      const n2 = picked[pattern[len2 % period]];
      if (n2.id !== previous.answer) {
        seq.length = 0;
        for (let i = 0; i < len2; i++) seq.push(picked[pattern[i % period]]);
        next = n2;
      }
    }
    // picked contient tous les éléments du motif (distinct ≤ choices) : la réponse y est
    const said = seq.map((s) => s.word).join(', ');
    let rowEl: HTMLElement | null = null;
    return {
      prompt: `${said}… Qu'est-ce qui vient après ?`,
      scene: {
        render: (el) => {
          const row = h('span', 'motif-row');
          rowEl = row;
          row.style.setProperty('--n', String(seq.length + 1));
          seq.forEach((s, i) => {
            const t = token(s);
            t.style.setProperty('--i', String(i));
            row.append(t);
          });
          const q = token(null, 'motif-q');
          q.style.setProperty('--i', String(seq.length));
          q.append(h('span', 'motif-mark', '?'));
          const ans = token(next, 'motif-ans');
          q.append(ans);
          row.append(q);
          el.append(row);
        },
      },
      onWin() {
        rowEl?.classList.add('is-won');
      },
      choices: rng.shuffle(picked).map((o) => ({ id: o.id, name: o.word, visual: o.visual })),
      answer: next.id,
      praise: `Après, c'est ${next.full} !`,
    };
  },
};

export default game;
