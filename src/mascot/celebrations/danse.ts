// Numéro : le dragon danse. Il se balance au rythme du tambour, lève un bras puis l'autre,
// remue la queue, fait un petit tour sur lui-même et finit bras en l'air sous les confettis.

import type { Celebration } from './index';
import { confetti } from './fx';

const danse: Celebration = {
  id: 'danse',
  title: 'Le dragon danse',
  async run({ dragon, layer, sound, voice, rng, wait }) {
    const beat = 340;
    dragon.setMouth('grin');
    void voice.say('On danse !');
    dragon.anim('tail', [{ transform: 'rotate(-18deg)' }, { transform: 'rotate(18deg)' }], {
      duration: beat / 2, iterations: 30, direction: 'alternate', easing: 'ease-in-out',
    });
    dragon.anim('wingL', [{ transform: 'rotate(0)' }, { transform: 'rotate(-22deg)' }], {
      duration: beat / 2, iterations: 30, direction: 'alternate',
    });
    dragon.anim('wingR', [{ transform: 'rotate(0)' }, { transform: 'rotate(22deg)' }], {
      duration: beat / 2, iterations: 30, direction: 'alternate',
    });
    const bass = [0, 0, 4, 3];
    for (let i = 0; i < 8; i++) {
      const left = i % 2 === 0;
      sound.play('drum');
      sound.note(bass[i % 4] + 5, 0.25, 'square', 0.04);
      dragon.anim('root', [
        { transform: `rotate(${left ? 10 : -10}deg) translateY(0)` },
        { transform: `rotate(${left ? -10 : 10}deg) translateY(-18px)`, offset: 0.5 },
        { transform: `rotate(${left ? -10 : 10}deg) translateY(0)` },
      ], { duration: beat, fill: 'forwards', easing: 'ease-in-out' });
      dragon.anim(left ? 'armL' : 'armR', [{ transform: 'rotate(0)' }, { transform: `rotate(${left ? 130 : -130}deg)` }], {
        duration: beat * 0.5, fill: 'forwards', easing: 'ease-out',
      });
      dragon.anim(left ? 'armR' : 'armL', [{ transform: 'rotate(0)' }], { duration: beat * 0.5, fill: 'forwards' });
      dragon.anim('head', [{ transform: `rotate(${left ? -8 : 8}deg)` }], { duration: beat * 0.6, fill: 'forwards' });
      dragon.anim(left ? 'legR' : 'legL', [
        { transform: 'translateY(0)' }, { transform: 'translateY(-10px)' }, { transform: 'translateY(0)' },
      ], { duration: beat });
      dragon.look(left ? -1 : 1, 0, 200);
      await wait(beat);
    }
    // le petit tour sur lui-même
    sound.play('whoosh');
    dragon.look(0, 0, 100);
    await dragon.anim('root', [
      { transform: 'rotate(0) scaleX(1) translateY(0)' },
      { transform: 'rotate(0) scaleX(-1) translateY(-30px)', offset: 0.5 },
      { transform: 'rotate(0) scaleX(1) translateY(0)' },
    ], { duration: 700, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => undefined);
    // final : bras en l'air, confettis
    sound.play('bravo');
    confetti(layer, 40, rng.next);
    dragon.anim('armL', [{ transform: 'rotate(130deg)' }], { duration: 200, fill: 'forwards' });
    dragon.anim('armR', [{ transform: 'rotate(-130deg)' }], { duration: 200, fill: 'forwards' });
    dragon.anim('head', [{ transform: 'rotate(0)' }], { duration: 200, fill: 'forwards' });
    await wait(1100);
  },
};

export default danse;
