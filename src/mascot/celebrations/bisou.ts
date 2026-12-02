// Numéro : le dragon envoie un bisou. Il ferme les yeux, fait la moue, pose la main sur sa
// bouche puis la lance : un cœur vole vers l'écran, grossit, et éclate en petits cœurs.

import type { Celebration } from './index';
import { heartSvg, spawn } from './fx';
import { dur } from '../../core/time';

const bisou: Celebration = {
  id: 'bisou',
  title: 'Le dragon envoie un bisou',
  async run({ dragon, layer, sound, voice, rng, wait }) {
    // 1. il se dandine, timide
    dragon.anim('root', [{ transform: 'rotate(-4deg)' }, { transform: 'rotate(4deg)' }], {
      duration: 350, iterations: 3, direction: 'alternate', easing: 'ease-in-out',
    });
    dragon.anim('tail', [{ transform: 'rotate(-12deg)' }, { transform: 'rotate(16deg)' }], {
      duration: 250, iterations: 16, direction: 'alternate', easing: 'ease-in-out',
    });
    await wait(900);
    // 2. yeux fermés, moue, main à la bouche
    dragon.setMouth('kiss');
    dragon.anim('lidL', [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 200, fill: 'forwards' });
    dragon.anim('lidR', [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 200, fill: 'forwards' });
    dragon.anim('armR', [{ transform: 'rotate(0)' }, { transform: 'rotate(-118deg)' }], { duration: 400, fill: 'forwards', easing: 'ease-out' });
    dragon.anim('head', [{ transform: 'rotate(0)' }, { transform: 'rotate(8deg) translateY(4px)' }], { duration: 400, fill: 'forwards' });
    dragon.anim('root', [{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }], { duration: 500, fill: 'forwards' });
    await wait(700);
    // 3. « mwah ! » : le bras part, le cœur s'envole vers l'écran
    sound.play('kiss');
    void voice.say('Bisou !');
    dragon.anim('armR', [{ transform: 'rotate(-118deg)' }, { transform: 'rotate(-40deg)' }], {
      duration: 250, fill: 'forwards', easing: 'cubic-bezier(.3,1.6,.5,1)',
    });
    dragon.anim('lidL', [{ transform: 'scaleY(0)' }], { duration: 150, fill: 'forwards' });
    dragon.anim('lidR', [{ transform: 'scaleY(0)' }], { duration: 150, fill: 'forwards' });
    const heart = spawn(layer, 'fx-heart', 52, 46, heartSvg());
    await heart.animate(
      [
        { transform: 'translate(-50%,-50%) scale(.15) rotate(-10deg)', opacity: 0 },
        { transform: 'translate(-50%,-50%) scale(.5) rotate(8deg)', opacity: 1, offset: 0.25 },
        { transform: 'translate(-50%,-55%) scale(1) rotate(-6deg)', offset: 0.6 },
        { transform: 'translate(-50%,-55%) scale(1.15) rotate(0)', offset: 0.8 },
        { transform: 'translate(-50%,-55%) scale(1.05) rotate(0)' },
      ],
      { duration: dur(1300), easing: 'ease-out', fill: 'forwards' },
    ).finished.catch(() => undefined);
    dragon.setMouth('grin');
    // 4. le grand cœur éclate en petits cœurs
    sound.play('sparkle');
    heart.animate([{ transform: 'translate(-50%,-55%) scale(1.05)', opacity: 1 }, { transform: 'translate(-50%,-55%) scale(1.5)', opacity: 0 }], {
      duration: dur(300), fill: 'forwards',
    });
    for (let i = 0; i < 14; i++) {
      const small = spawn(layer, 'fx-heart-small', 52, 42, heartSvg());
      const a = (i / 14) * Math.PI * 2 + rng.next() * 0.4;
      const r = 28 + rng.next() * 18;
      small.animate(
        [
          { transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 },
          { transform: `translate(calc(-50% + ${Math.cos(a) * r}vmin), calc(-50% + ${Math.sin(a) * r}vmin)) scale(1) rotate(${(rng.next() - 0.5) * 60}deg)`, opacity: 0 },
        ],
        { duration: dur(1100), easing: 'cubic-bezier(.2,.8,.4,1)', fill: 'forwards' },
      ).finished.then(() => small.remove(), () => small.remove());
    }
    dragon.anim('armR', [{ transform: 'rotate(-40deg)' }, { transform: 'rotate(-120deg)' }], { duration: 300, fill: 'forwards' });
    dragon.anim('armL', [{ transform: 'rotate(0)' }, { transform: 'rotate(120deg)' }], { duration: 300, fill: 'forwards' });
    await wait(1200);
    heart.remove();
  },
};

export default bisou;
