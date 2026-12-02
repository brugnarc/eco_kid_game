// Numéro : le dragon fait une roulade. Il s'accroupit, bondit et roule en boule vers la
// droite, puis revient en roulant vers la gauche ; il se relève, la tête qui tourne (des
// étoiles autour de la tête), et finit bras en l'air.

import type { Celebration } from './index';
import { confetti, spawn, spinAt, vbToLayer } from './fx';
import { dur } from '../../core/time';

const roulade: Celebration = {
  id: 'roulade',
  title: 'Le dragon fait une roulade',
  async run({ dragon, layer, sound, voice, rng, wait }) {
    const tuck = (on: boolean, ms: number) => {
      const o = { duration: ms, fill: 'forwards' as const, easing: 'ease-out' };
      dragon.anim('armL', [{ transform: on ? 'rotate(-35deg) translate(10px, -6px)' : 'rotate(0)' }], o);
      dragon.anim('armR', [{ transform: on ? 'rotate(35deg) translate(-10px, -6px)' : 'rotate(0)' }], o);
      dragon.anim('legL', [{ transform: on ? 'translate(8px, -14px)' : 'translate(0, 0)' }], o);
      dragon.anim('legR', [{ transform: on ? 'translate(-8px, -14px)' : 'translate(0, 0)' }], o);
      dragon.anim('tail', [{ transform: on ? 'rotate(-40deg) translate(-12px, -8px)' : 'rotate(0)' }], o);
      dragon.anim('wingL', [{ transform: on ? 'rotate(30deg)' : 'rotate(0)' }], o);
      dragon.anim('wingR', [{ transform: on ? 'rotate(-30deg)' : 'rotate(0)' }], o);
      dragon.anim('head', [{ transform: on ? 'translateY(16px)' : 'translateY(0)' }], o);
      dragon.anim('lidL', [{ transform: on ? 'scaleY(1)' : 'scaleY(0)' }], { duration: 120, fill: 'forwards' });
      dragon.anim('lidR', [{ transform: on ? 'scaleY(1)' : 'scaleY(0)' }], { duration: 120, fill: 'forwards' });
      dragon.setMouth(on ? 'grin' : 'open');
    };
    // 1. on s'accroupit
    dragon.setMouth('grin');
    void voice.say('Et hop !');
    dragon.anim('root', [{ transform: 'scale(1, 1)' }, { transform: 'scale(1.12, .82)' }], { duration: 350, fill: 'forwards', easing: 'ease-out' });
    await wait(400);
    // 2. roulade vers la droite
    tuck(true, 150);
    sound.play('jump');
    const dist = 100;
    const roll = (from: number, to: number, dir: 1 | -1) => dragon.anim('root', [
      { transform: spinAt(0, from, 0, 0.9) },
      { transform: spinAt(dir * 120, from + (to - from) * 0.33, -40, 0.85), offset: 0.3 },
      { transform: spinAt(dir * 250, from + (to - from) * 0.7, -10, 0.85), offset: 0.65 },
      { transform: spinAt(dir * 360, to, 0, 0.9) },
    ], { duration: 800, fill: 'forwards', easing: 'ease-in-out' }).finished.catch(() => undefined);
    await roll(0, dist, 1);
    sound.play('drum');
    sound.play('whoosh');
    // 3. et retour vers la gauche
    sound.play('jump');
    await roll(dist, 0, -1);
    sound.play('drum');
    // 4. relevé, la tête qui tourne
    tuck(false, 200);
    dragon.anim('root', [
      { transform: spinAt(0, 0, 0, 0.9) },
      { transform: 'scale(1.1, .88)', offset: 0.4 },
      { transform: 'rotate(-6deg)', offset: 0.7 },
      { transform: 'rotate(5deg)' },
    ], { duration: 500, fill: 'forwards', easing: 'ease-out' });
    dragon.anim('root', [{ transform: 'rotate(5deg)' }, { transform: 'rotate(-5deg)' }], {
      duration: 300, delay: 500, iterations: 4, direction: 'alternate', easing: 'ease-in-out',
    });
    dragon.setMouth('o');
    dragon.anim('pupils', [
      { transform: 'translate(4px, 0)' }, { transform: 'translate(0, 4px)' }, { transform: 'translate(-4px, 0)' },
      { transform: 'translate(0, -4px)' }, { transform: 'translate(4px, 0)' },
    ], { duration: 400, iterations: 3 });
    const head = vbToLayer(dragon.el, layer, 100, 30);
    const stars: HTMLElement[] = [];
    for (let i = 0; i < 3; i++) {
      const el = spawn(layer, 'fx-note', head.x, head.y, '⭐');
      stars.push(el);
      el.animate(
        Array.from({ length: 13 }, (_, k) => {
          const a = (k / 12) * Math.PI * 2 + (i * Math.PI * 2) / 3;
          return { transform: `translate(calc(-50% + ${Math.cos(a) * 13}vmin), calc(-50% + ${Math.sin(a) * 4}vmin)) scale(${0.8 + Math.sin(a) * 0.25})` };
        }),
        { duration: dur(900), iterations: 2 },
      );
    }
    sound.play('sparkle');
    await wait(1300);
    stars.forEach((s) => s.remove());
    // 5. tadaa
    dragon.setMouth('grin');
    dragon.look(0, 0, 150);
    sound.play('bravo');
    confetti(layer, 30, rng.next);
    dragon.anim('root', [{ transform: 'rotate(0)' }], { duration: 200, fill: 'forwards' });
    dragon.anim('armL', [{ transform: 'rotate(125deg)' }], { duration: 250, fill: 'forwards', easing: 'cubic-bezier(.3,1.6,.5,1)' });
    dragon.anim('armR', [{ transform: 'rotate(-125deg)' }], { duration: 250, fill: 'forwards', easing: 'cubic-bezier(.3,1.6,.5,1)' });
    await wait(900);
  },
};

export default roulade;
