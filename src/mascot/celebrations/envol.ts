// Numéro : le dragon s'envole en tournoyant. Il s'accroupit, bat des ailes à toute vitesse,
// décolle et monte en tournant sur lui-même (traînée d'étincelles) jusqu'à sortir par le haut
// de l'écran… puis redescend tout doucement en se balançant, et atterrit : « Hop ! »

import type { Celebration } from './index';
import { screenInVb, spinAt, twinkle, vbToLayer } from './fx';
import { dur } from '../../core/time';

const envol: Celebration = {
  id: 'envol',
  title: "Le dragon s'envole en tournoyant",
  async run({ dragon, layer, sound, voice, rng, wait, signal }) {
    const e = screenInVb(dragon.el);
    const out = e.top - 260; // tout le dragon au-dessus du haut de l'écran
    // 1. accroupi, les ailes s'agitent
    dragon.setMouth('grin');
    dragon.anim('root', [{ transform: spinAt(0) }, { transform: 'scale(1.12, .84)' }], { duration: 400, fill: 'forwards', easing: 'ease-out' });
    const flap = (ms: number, n: number) => {
      dragon.anim('wingL', [{ transform: 'rotate(10deg)' }, { transform: 'rotate(-40deg)' }], { duration: ms, iterations: n, direction: 'alternate' });
      dragon.anim('wingR', [{ transform: 'rotate(-10deg)' }, { transform: 'rotate(40deg)' }], { duration: ms, iterations: n, direction: 'alternate' });
    };
    flap(90, 34);
    dragon.anim('armL', [{ transform: 'rotate(60deg)' }], { duration: 300, fill: 'forwards' });
    dragon.anim('armR', [{ transform: 'rotate(-60deg)' }], { duration: 300, fill: 'forwards' });
    dragon.anim('legL', [{ transform: 'translateY(0)' }, { transform: 'translateY(-4px)' }], { duration: 90, iterations: 10, direction: 'alternate' });
    dragon.anim('legR', [{ transform: 'translateY(-4px)' }, { transform: 'translateY(0)' }], { duration: 90, iterations: 10, direction: 'alternate' });
    sound.tone(200, 0.5, 'sawtooth', 0.03, 500);
    await wait(500);

    // 2. il monte en tournoyant et sort par le haut
    void voice.say('Youpi !');
    sound.play('whoosh');
    sound.tone(300, 1.4, 'sine', 0.09, 1500);
    const up = dragon.anim('root', [
      { transform: spinAt(0, 0, 0, 1) },
      { transform: spinAt(-200, -40, out * 0.18, 0.95), offset: 0.3 },
      { transform: spinAt(-400, 35, out * 0.45, 0.85), offset: 0.6 },
      { transform: spinAt(-720, 0, out, 0.7) },
    ], { duration: 1500, fill: 'forwards', easing: 'ease-in' });
    dragon.anim('tail', [{ transform: 'rotate(-25deg)' }, { transform: 'rotate(25deg)' }], { duration: 120, iterations: 14, direction: 'alternate' });
    // la traînée d'étincelles suit son ventre
    const trail = window.setInterval(() => {
      if (signal.aborted) return;
      const b = dragon.parts.body.getBoundingClientRect();
      const l = layer.getBoundingClientRect();
      if (b.bottom < 0 || !l.width || !l.height) return;
      twinkle(layer, ((b.left + b.width / 2 - l.left) / l.width) * 100 + (rng.next() - 0.5) * 6,
        ((b.top + b.height * 0.8 - l.top) / l.height) * 100, rng.next, rng.next() < 0.5 ? '✨' : '⭐');
    }, Math.max(16, dur(90)));
    const stopTrail = () => window.clearInterval(trail);
    signal.addEventListener('abort', stopTrail, { once: true });
    try {
      await up.finished.catch(() => undefined);
    } finally {
      stopTrail();
    }
    if (signal.aborted) return;
    await wait(350);

    // 3. il redescend doucement en se balançant, ailes grandes ouvertes
    sound.tone(1200, 1.2, 'sine', 0.06, 500);
    dragon.setMouth('o');
    dragon.look(0, 1, 200);
    flap(260, 8);
    dragon.anim('armL', [{ transform: 'rotate(100deg)' }], { duration: 300, fill: 'forwards' });
    dragon.anim('armR', [{ transform: 'rotate(-100deg)' }], { duration: 300, fill: 'forwards' });
    await dragon.anim('root', [
      { transform: `translate(0px, ${out}px) rotate(0)` },
      { transform: `translate(0px, ${out * 0.6}px) rotate(14deg)`, offset: 0.3 },
      { transform: `translate(0px, ${out * 0.25}px) rotate(-12deg)`, offset: 0.65 },
      { transform: 'translate(0px, 0px) rotate(0)' },
    ], { duration: 1300, fill: 'forwards', easing: 'ease-out' }).finished.catch(() => undefined);

    // 4. atterrissage
    sound.play('drum');
    void voice.say('Hop !');
    dragon.setMouth('grin');
    dragon.look(0, 0, 150);
    dragon.anim('root', [
      { transform: 'scale(1.14, .82)' }, { transform: 'scale(.96, 1.05)', offset: 0.5 }, { transform: 'scale(1, 1)' },
    ], { duration: 450, fill: 'forwards', easing: 'ease-out' });
    dragon.anim('armL', [{ transform: 'rotate(125deg)' }], { duration: 250, fill: 'forwards' });
    dragon.anim('armR', [{ transform: 'rotate(-125deg)' }], { duration: 250, fill: 'forwards' });
    for (const x of [40, 160]) {
      const p = vbToLayer(dragon.el, layer, x, 205);
      twinkle(layer, p.x, p.y, rng.next, '💨');
    }
    sound.play('bravo');
    await wait(800);
  },
};

export default envol;
