// Numéro : le dragon éternue un feu d'artifice. « Ah… ah… » : il gonfle, renverse la tête,
// plisse les yeux… « ATCHOUM ! » : il se plie en avant et des fusées jaillissent de ses
// narines pour éclater en gerbes de couleurs. Il ouvre les yeux, étonné, puis rit.

import type { Celebration } from './index';
import { burst, spawn, SPARK, twinkle, vbToLayer } from './fx';
import { dur } from '../../core/time';

const eternue: Celebration = {
  id: 'eternue',
  title: "Le dragon éternue un feu d'artifice",
  async run({ dragon, layer, sound, voice, rng, wait, signal }) {
    const timers: number[] = [];
    const clearTimers = () => timers.splice(0).forEach(clearTimeout);
    signal.addEventListener('abort', clearTimers, { once: true });
    void voice.say('Ah… ah…');
    dragon.look(0, -0.6, 300);
    // 1. trois inspirations de plus en plus grandes
    for (let i = 1; i <= 3; i++) {
      dragon.setMouth(i < 3 ? 'o' : 'open');
      sound.tone(260 + i * 90, 0.35, 'sine', 0.08, 360 + i * 110);
      dragon.anim('root', [{ transform: `scale(${1 + i * 0.035}, ${1 + i * 0.05})` }], { duration: 380, fill: 'forwards', easing: 'ease-out' });
      dragon.anim('head', [{ transform: `rotate(${-i * 5}deg) translateY(${-i * 4}px)` }], { duration: 380, fill: 'forwards', easing: 'ease-out' });
      dragon.anim('lidL', [{ transform: `scaleY(${i * 0.25})` }], { duration: 300, fill: 'forwards' });
      dragon.anim('lidR', [{ transform: `scaleY(${i * 0.25})` }], { duration: 300, fill: 'forwards' });
      dragon.anim('armL', [{ transform: `rotate(${i * 18}deg)` }], { duration: 380, fill: 'forwards' });
      dragon.anim('armR', [{ transform: `rotate(${-i * 18}deg)` }], { duration: 380, fill: 'forwards' });
      dragon.anim('wingL', [{ transform: `rotate(${-i * 7}deg)` }], { duration: 380, fill: 'forwards' });
      dragon.anim('wingR', [{ transform: `rotate(${i * 7}deg)` }], { duration: 380, fill: 'forwards' });
      await wait(i < 3 ? 480 : 650);
    }
    // 2. ATCHOUM : plié en avant, fusées depuis le nez
    void voice.say('Atchoum !');
    sound.play('pop');
    sound.play('whoosh');
    dragon.setMouth('grin');
    dragon.anim('lidL', [{ transform: 'scaleY(1)' }], { duration: 60, fill: 'forwards' });
    dragon.anim('lidR', [{ transform: 'scaleY(1)' }], { duration: 60, fill: 'forwards' });
    dragon.anim('root', [
      { transform: 'scale(1.1, 1.15)' },
      { transform: 'scale(1.12, .86) translateY(4px)', offset: 0.3 },
      { transform: 'scale(.97, 1.03)', offset: 0.7 },
      { transform: 'scale(1, 1)' },
    ], { duration: 600, fill: 'forwards', easing: 'ease-out' });
    dragon.anim('head', [{ transform: 'rotate(-15deg) translateY(-12px)' }, { transform: 'rotate(4deg) translateY(10px)', offset: 0.3 }, { transform: 'rotate(0) translateY(0)' }], {
      duration: 600, fill: 'forwards', easing: 'ease-out',
    });
    dragon.anim('armL', [{ transform: 'rotate(0)' }], { duration: 200, fill: 'forwards' });
    dragon.anim('armR', [{ transform: 'rotate(0)' }], { duration: 200, fill: 'forwards' });
    dragon.anim('wingL', [{ transform: 'rotate(-40deg)' }, { transform: 'rotate(0)' }], { duration: 400, fill: 'forwards' });
    dragon.anim('wingR', [{ transform: 'rotate(40deg)' }, { transform: 'rotate(0)' }], { duration: 400, fill: 'forwards' });
    const nose = vbToLayer(dragon.el, layer, 100, 92);
    // un petit nuage d'éternuement
    for (let i = 0; i < 6; i++) twinkle(layer, nose.x + (rng.next() - 0.5) * 8, nose.y + (rng.next() - 0.5) * 6, rng.next);
    const targets = [
      { x: 20, y: 24 }, { x: 80, y: 22 }, { x: 36, y: 14 }, { x: 64, y: 16 }, { x: 50, y: 10 }, { x: 14, y: 40 }, { x: 86, y: 38 }, { x: 28, y: 30 }, { x: 72, y: 30 },
    ];
    const lr = layer.getBoundingClientRect();
    const lw = lr.width || window.innerWidth;
    const lh = lr.height || window.innerHeight;
    const rockets = targets.map((t, i) => new Promise<void>((resolve) => {
      const tid = window.setTimeout(() => {
        if (signal.aborted) return resolve();
        const el = spawn(layer, 'fx-rocket', nose.x, nose.y);
        const c = SPARK[i % SPARK.length];
        el.style.width = '4.5vmin';
        el.style.height = '4.5vmin';
        el.style.borderRadius = '50%';
        el.style.background = `var(${c})`;
        el.style.border = '0.6vmin solid var(--white)';
        const dx = ((t.x - nose.x) * lw) / 100;
        const dy = ((t.y - nose.y) * lh) / 100;
        sound.tone(500, 0.35, 'sine', 0.05, 1400);
        el.animate([
          { transform: 'translate(-50%,-50%) scale(.5)' },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1)` },
        ], { duration: dur(450), easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }).finished.then(() => {
          el.remove();
          if (signal.aborted) return resolve();
          sound.play('sparkle');
          sound.tone(180, 0.2, 'sine', 0.12, 70);
          burst(layer, t.x, t.y, rng.next, 12, 20 + rng.next() * 10);
          resolve();
        }, () => resolve());
      }, dur(i * 180));
      timers.push(tid);
      signal.addEventListener('abort', () => resolve(), { once: true });
    }));
    // 3. étonné : grands yeux vers le ciel… puis il rit
    await wait(350);
    dragon.setMouth('o');
    dragon.look(0, -1, 200);
    dragon.anim('lidL', [{ transform: 'scaleY(0)' }], { duration: 120, fill: 'forwards' });
    dragon.anim('lidR', [{ transform: 'scaleY(0)' }], { duration: 120, fill: 'forwards' });
    await Promise.all(rockets);
    await wait(250);
    dragon.setMouth('grin');
    sound.play('bravo');
    dragon.look(0, 0, 200);
    await dragon.happy();
    await wait(400);
  },
};

export default eternue;
