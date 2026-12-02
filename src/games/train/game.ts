// E6 — Le train des chiffres : une locomotive tire des wagons numérotés 1, 2, 3, ? —
// l'enfant touche le chiffre qui manque ; le wagon se remplit et le train part en sifflant.

import type { ChooseGame, Round, Visual } from '../../core/types';
import { tone } from '../../core/sound';
import { dur } from '../../core/time';
import { h } from '../../ui/tap';
import './train.css';

/** Par niveau : longueur du train, plus grand chiffre, où peut être le trou, nombre de réponses. */
export const LEVELS = [
  { lenMin: 3, lenMax: 5, top: 5, hole: 'last', answers: 2 },
  { lenMin: 3, lenMax: 5, top: 5, hole: 'middle', answers: 3 },
  { lenMin: 4, lenMax: 5, top: 10, hole: 'any', answers: 3 },
] as const;

export interface Train {
  numbers: number[];
  /** Position du wagon vide dans `numbers`. */
  hole: number;
}

/** Le sifflet : « tchou-tchou » à deux tons (un petit accord, jamais strident). */
function whistle(): void {
  for (const at of [0, 0.38]) {
    tone(880, 0.3, 'triangle', 0.08, 0, at);
    tone(1108, 0.3, 'triangle', 0.06, 0, at);
    tone(1318, 0.3, 'sine', 0.05, 0, at);
  }
}

/** La scène : le train ; quand la bonne réponse est touchée, il complète le wagon et s'en va. */
export function trainScene(t: Train): Visual {
  return {
    render(el) {
      const box = h('div', 'tr-scene');
      const train = h('div', 'tr-train');
      const loco = h('span', 'tr-loco', '🚂');
      train.append(loco);
      let holePlate: HTMLElement | undefined;
      t.numbers.forEach((n, i) => {
        const w = h('span', 'tr-wagon');
        w.style.setProperty('--tint', `var(--bubble-${(n % 6) + 1})`);
        w.style.setProperty('--i', String(i));
        const plate = h('span', 'tr-plate', i === t.hole ? '?' : String(n));
        if (i === t.hole) {
          w.classList.add('is-hole');
          holePlate = plate;
        }
        w.append(plate, h('span', 'tr-wheel'), h('span', 'tr-wheel'));
        train.append(w);
      });
      box.append(train, h('div', 'tr-rails'));
      el.append(box);

      // Le socle ne prévient pas le jeu d'une réussite : on guette la carte qui gagne.
      const leave = () => {
        if (!holePlate) return;
        holePlate.textContent = String(t.numbers[t.hole]);
        holePlate.parentElement!.classList.remove('is-hole');
        holePlate.parentElement!.classList.add('is-filled');
        holePlate = undefined;
        setTimeout(() => {
          if (!box.isConnected) return;
          whistle();
          train.classList.add('is-leaving');
        }, dur(350));
      };
      requestAnimationFrame(() => {
        const stage = box.closest('.choose-stage');
        if (!stage) return;
        const mo = new MutationObserver(() => {
          if (!box.isConnected) return mo.disconnect();
          if (stage.querySelector('.choice.is-win')) {
            mo.disconnect();
            leave();
          }
        });
        mo.observe(stage, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });
      });
    },
  };
}

/** Un train et son trou, pour un niveau. */
export function makeTrain(level: number, rng: { int(a: number, b: number): number }): Train {
  const L = LEVELS[Math.min(level, LEVELS.length) - 1];
  const len = rng.int(L.lenMin, L.lenMax);
  const start = L.top === 5 ? 1 : rng.int(1, L.top - len + 1);
  const numbers = Array.from({ length: len }, (_, i) => start + i);
  const hole = L.hole === 'last' ? len - 1 : L.hole === 'middle' ? rng.int(1, len - 2) : rng.int(1, len - 1);
  return { numbers, hole };
}

const game: ChooseGame = {
  type: 'choose',
  id: 'train',
  title: 'Le train des chiffres',
  icon: '🚂',
  kind: 'earn',
  look: 'card',
  skill: {
    id: 'suite-nombres',
    label: 'La suite des nombres',
    levels: ['Le dernier wagon manque (jusqu’à 5)', 'Un wagon du milieu manque', 'Jusqu’à 10'],
  },

  makeRound(level, rng, previous): Round {
    const L = LEVELS[Math.min(level, LEVELS.length) - 1];
    let t = makeTrain(level, rng);
    for (let k = 0; k < 10 && previous && String(t.numbers[t.hole]) === previous.answer; k++) t = makeTrain(level, rng);
    const answer = t.numbers[t.hole];
    // les autres réponses : des chiffres voisins, pour qu'il faille regarder le train
    const near = Array.from({ length: L.top }, (_, i) => i + 1).filter((n) => n !== answer && Math.abs(n - answer) <= 3);
    const others = rng.sample(near, L.answers - 1);
    const numbers = rng.shuffle([answer, ...others]);
    return {
      prompt: 'Quel chiffre manque ?',
      scene: trainScene(t),
      choices: numbers.map((n) => ({ id: String(n), name: String(n), visual: { text: String(n) } })),
      answer: String(answer),
      praise: `C'est le ${answer} ! Tchou tchou !`,
    };
  },
};

export default game;
