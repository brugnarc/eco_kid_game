// Le piano des animaux, jeu pour s'amuser (1 pièce, 2 minutes).
// 8 grosses touches colorées, chacune un animal : la toucher l'enfonce, l'animal saute et
// pousse son cri. Le bouton du haut bascule en notes de musique (WebAudio) et retour.
// Pas de but : on joue librement jusqu'à la fin du concert.

import type { CustomGame, GameContext } from '../../core/types';
import { animalById, type Animal } from '../../content/animals';
import { onTap, h } from '../../ui/tap';
import { dur } from '../../core/time';
import './piano.css';

/** Durée d'un concert (ms, à l'échelle du mode test). */
export const DURATION = 120000;

/** Les touches, de gauche à droite : un animal qui a un vrai cri, une couleur. */
export const KEYS: { animal: string; color: string }[] = [
  { animal: 'vache', color: 'var(--c-rouge)' },
  { animal: 'chat', color: 'var(--c-orange)' },
  { animal: 'canard', color: 'var(--c-jaune)' },
  { animal: 'grenouille', color: 'var(--c-vert)' },
  { animal: 'chien', color: 'var(--bubble-2)' },
  { animal: 'mouton', color: 'var(--c-bleu)' },
  { animal: 'lion', color: 'var(--c-violet)' },
  { animal: 'cochon', color: 'var(--c-rose)' },
];

export function keyAnimals(): Animal[] {
  return KEYS.map((k) => animalById(k.animal)!);
}

const game: CustomGame = {
  type: 'custom',
  id: 'piano',
  title: 'Le piano des animaux',
  icon: '🎹',
  kind: 'fun',
  price: 1,

  start(ctx: GameContext) {
    const animals = keyAnimals();
    const wrap = h('div', 'pia-wrap');
    const board = h('div', 'pia-keys');
    const toggle = h('button', 'pia-toggle', '<span class="pia-toggle-face">🎵</span>');
    toggle.type = 'button';
    toggle.setAttribute('aria-label', 'Notes de musique');
    const timer = h('div', 'pia-timer');
    wrap.append(board, toggle, timer);
    ctx.stage.append(wrap);

    let mode: 'animals' | 'notes' = 'animals';
    wrap.dataset.mode = mode;
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, dur(ms)));

    const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    /** Petit symbole qui s'envole de la touche (une pièce animée par transform). */
    const fly = (key: HTMLElement, symbol: string) => {
      if (reducedMotion) return;
      const f = h('span', 'pia-fly', symbol);
      f.style.setProperty('--dx', String(ctx.rng.int(-30, 30)));
      key.append(f);
      f.addEventListener('animationend', () => f.remove(), { once: true });
      later(() => f.remove(), 1200);
    };

    const keys = KEYS.map((k, i) => {
      const a = animals[i];
      const el = h('button', 'pia-key', `<span class="pia-face"><span class="pia-animal">${a.emoji}</span><span class="pia-note">♪</span></span>`);
      el.type = 'button';
      el.dataset.i = String(i);
      el.dataset.animal = a.id;
      el.setAttribute('aria-label', a.name);
      el.style.setProperty('--key', k.color);
      el.style.setProperty('--i', String(i));
      board.append(el);
      onTap(el, () => press(i), { cooldown: 120 });
      return el;
    });

    let lastAnimal = -1;
    let lastAnimalT = 0;
    const press = (i: number) => {
      if (ctx.over) return;
      const el = keys[i];
      el.classList.remove('is-down');
      void el.offsetWidth;
      el.classList.add('is-down');
      wrap.dataset.last = String(i);
      if (mode === 'animals') {
        const a = animals[i];
        // le même animal touché en rafale : on laisse finir son cri au lieu de le hacher
        const now = performance.now();
        if (i !== lastAnimal || now - lastAnimalT > dur(450)) {
          ctx.sound.animal(a.sound ?? a.id);
          lastAnimal = i;
          lastAnimalT = now;
        }
        fly(el, a.emoji);
      } else {
        ctx.sound.note(i, 0.6, 'triangle', 0.16);
        fly(el, i % 2 ? '♫' : '♪');
      }
    };

    onTap(toggle, () => {
      if (ctx.over) return;
      mode = mode === 'animals' ? 'notes' : 'animals';
      wrap.dataset.mode = mode;
      toggle.querySelector('.pia-toggle-face')!.textContent = mode === 'animals' ? '🎵' : '🐮';
      toggle.setAttribute('aria-label', mode === 'animals' ? 'Notes de musique' : 'Les animaux');
      ctx.sound.play('flip');
      void ctx.voice.say(mode === 'notes' ? 'La musique !' : 'Les animaux !');
      // petite gamme qui monte, pour entendre le changement
      if (mode === 'notes') [0, 2, 4].forEach((n, j) => ctx.sound.note(n, 0.25, 'triangle', 0.1, j * 0.1));
    });

    // le temps qui passe : une barre douce en bas, pas de compte à rebours
    timer.style.setProperty('--d', `${dur(DURATION) / 1000}s`);
    ctx.setPrompt('Joue du piano !');
    later(() => void ctx.voice.say('Joue du piano !'), 300);
    later(() => {
      if (ctx.over) return;
      wrap.classList.add('is-end');
      void ctx.voice.say('Bravo, quel beau concert !');
      [0, 1, 2, 3, 4, 5].forEach((n) => ctx.sound.note(n, 0.3, 'triangle', 0.12, n * 0.12));
    }, DURATION);
    later(() => ctx.finish(), DURATION + 2200);

    return () => timers.forEach(clearTimeout);
  },
};

export default game;
