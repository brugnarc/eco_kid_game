// E9 — Qui fait ce bruit ? Le cri joue, Arthur touche le bon animal parmi 2 puis 3.
// Un gros haut-parleur au-dessus des animaux rejoue le cri ; le nom est dit après la bonne
// réponse (« C'est la vache ! »). Seuls les animaux qui ont un vrai fichier de cri jouent.

import type { ChooseGame, Round } from '../../core/types';
import { ANIMALS } from '../../content/animals';
import * as sound from '../../core/sound';
import { h, onTap } from '../../ui/tap';
import { dur } from '../../core/time';
import './cris.css';

export const LEVELS = [
  { choices: 2, farm: true, label: '2 animaux de la ferme' },
  { choices: 3, farm: true, label: '3 animaux de la ferme' },
  { choices: 3, farm: false, label: '3 animaux, ferme et monde' },
];

/** Les animaux jouables à un niveau : ceux qui ont un cri enregistré. */
export function poolOf(level: number) {
  const { farm } = LEVELS[Math.min(Math.max(level, 1), LEVELS.length) - 1];
  return ANIMALS.filter((a) => a.sound && (!farm || a.farm));
}

/** Le gros haut-parleur : rejoue le cri, ses ondes bougent pendant le cri. */
function speaker(soundId: string) {
  let won = false;
  let offTimer = 0;
  let btn: HTMLButtonElement | null = null;
  return {
    scene: {
      render(el: HTMLElement) {
        const b = h('button', 'cr-speaker', '<span class="cr-icon">🔊</span><span class="cr-wave"></span><span class="cr-wave"></span>');
        b.type = 'button';
        b.setAttribute('aria-label', 'Réécouter le cri');
        btn = b;
        const ring = () => {
          if (won || !b.isConnected) return;
          clearTimeout(offTimer);
          b.classList.remove('is-on');
          void b.offsetWidth;
          b.classList.add('is-on');
          offTimer = window.setTimeout(() => b.classList.remove('is-on'), dur(1600));
        };
        onTap(b, () => {
          if (won) return;
          sound.animal(soundId);
          ring();
        }, { cooldown: 600 });
        el.append(b);
        // le socle joue le cri au début de la manche : les ondes l'accompagnent
        window.setTimeout(() => !won && b.isConnected && ring(), dur(250));
      },
    },
    onWin() {
      won = true;
      clearTimeout(offTimer);
      btn?.classList.remove('is-on');
    },
  };
}

const game: ChooseGame = {
  type: 'choose',
  id: 'cris',
  title: 'Qui fait ce bruit ?',
  icon: '👂',
  kind: 'earn',
  look: 'card',
  skill: { id: 'animaux', label: 'Reconnaître les animaux', levels: LEVELS.map((l) => l.label) },

  makeRound(level, rng, previous): Round {
    const n = LEVELS[Math.min(Math.max(level, 1), LEVELS.length) - 1].choices;
    const pool = poolOf(level);
    const answer = rng.pick(pool.filter((a) => a.id !== previous?.answer));
    const others = rng.sample(pool.filter((a) => a.id !== answer.id), n - 1);
    const sp = speaker(answer.sound!);
    return {
      prompt: 'Qui fait ce bruit ?',
      promptAnimal: answer.sound,
      scene: sp.scene,
      onWin: sp.onWin,
      choices: rng.shuffle([answer, ...others]).map((a) => ({ id: a.id, name: a.name.replace(/^(la |le |l')/, ''), visual: { emoji: a.emoji } })),
      answer: answer.id,
      praise: `C'est ${answer.name} !`,
    };
  },
};

export default game;
