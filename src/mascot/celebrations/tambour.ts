// Numéro : le dragon tape du tambour. Un tambour devant le ventre, une baguette dans chaque
// main : boum… boum… en rythme, puis un roulement de plus en plus vite, et un grand BOUM
// des deux mains qui fait sauter les confettis.

import type { Celebration } from './index';
import { confetti, spawn, svgGroup, vbToLayer } from './fx';
import { dur } from '../../core/time';

const DRUM = `
<g>
  <path d="M64 164 V194 Q100 208 136 194 V164 Z" fill="var(--c-rouge)" stroke="var(--coral-edge)" stroke-width="3" stroke-linejoin="round"/>
  <path d="M66 172 L78 190 L90 174 L102 192 L114 174 L126 190 L134 176" fill="none" stroke="var(--sun)" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M64 194 Q100 208 136 194" fill="none" stroke="var(--sun)" stroke-width="5" stroke-linecap="round"/>
  <ellipse cx="100" cy="164" rx="36" ry="10" fill="var(--cream)" stroke="var(--sun-edge)" stroke-width="3.5"/>
</g>`;

/** Une baguette tenue dans la main (52,162) ou (148,162), pointée vers la peau du tambour. */
function stick(side: 'L' | 'R'): string {
  const [hx, tx] = side === 'L' ? [52, 86] : [148, 114];
  return `<path d="M${hx} 162 L${tx} 160" stroke="var(--c-marron)" stroke-width="5" stroke-linecap="round"/>
<circle cx="${tx}" cy="160" r="5.5" fill="var(--cream)" stroke="var(--c-marron)" stroke-width="2.5"/>`;
}

/** Baguette levée (poignet cassé, bras un peu monté) ou posée sur la peau. */
const POSE = {
  armL: { up: 'rotate(18deg)', down: 'rotate(-4deg)' },
  armR: { up: 'rotate(-18deg)', down: 'rotate(4deg)' },
  stickL: { up: 'rotate(-60deg)', down: 'rotate(0deg)' },
  stickR: { up: 'rotate(60deg)', down: 'rotate(0deg)' },
};

const tambour: Celebration = {
  id: 'tambour',
  title: 'Le dragon tape du tambour',
  async run({ dragon, layer, sound, voice, rng, wait, signal }) {
    const timers: number[] = [];
    const clearTimers = () => timers.splice(0).forEach(clearTimeout);
    signal.addEventListener('abort', clearTimers, { once: true });
    const drum = dragon.setProp(DRUM);
    const skin = drum.querySelector('g') as SVGGElement;
    skin.style.transformBox = 'fill-box';
    skin.style.transformOrigin = '50% 100%';
    const sticks = { L: svgGroup(dragon.parts.armL, stick('L')), R: svgGroup(dragon.parts.armR, stick('R')) };
    sticks.L.style.transformBox = 'view-box';
    sticks.L.style.transformOrigin = '52px 162px';
    sticks.R.style.transformBox = 'view-box';
    sticks.R.style.transformOrigin = '148px 162px';
    const swing = (side: 'L' | 'R', kf: ('up' | 'down')[], ms: number, offsets?: number[]) => {
      const arm = side === 'L' ? POSE.armL : POSE.armR;
      const st = side === 'L' ? POSE.stickL : POSE.stickR;
      const o = { duration: dur(ms), fill: 'forwards' as const, easing: 'ease-in-out' };
      dragon.parts[side === 'L' ? 'armL' : 'armR'].animate(kf.map((k, i) => ({ transform: arm[k], offset: offsets?.[i] })), o);
      sticks[side].animate(kf.map((k, i) => ({ transform: st[k], offset: offsets?.[i] })), o);
    };
    const top = vbToLayer(dragon.el, layer, 100, 162);
    // baguettes en l'air
    swing('L', ['down', 'up'], 250);
    swing('R', ['down', 'up'], 250);
    dragon.setMouth('grin');
    await wait(300);

    const hit = (side: 'L' | 'R' | 'both', beat: number, big = false) => {
      if (signal.aborted) return;
      const sides = side === 'both' ? (['L', 'R'] as const) : [side];
      for (const s of sides) swing(s, ['up', 'down', 'up'], Math.max(beat, 90), [0, 0.35, 1]);
      timers.push(window.setTimeout(() => {
        if (signal.aborted) return;
        sound.play('drum');
        if (big) sound.play('sparkle');
        skin.animate([{ transform: 'scale(1, 1)' }, { transform: 'scale(1.04, .93)' }, { transform: 'scale(1, 1)' }], { duration: dur(160) });
        const x = top.x + (side === 'L' ? -5 : side === 'R' ? 5 : 0);
        const ring = spawn(layer, 'fx-ring', x, top.y);
        ring.style.width = big ? '30vmin' : '14vmin';
        ring.style.height = big ? '12vmin' : '6vmin';
        ring.style.borderRadius = '50%';
        ring.style.border = `${big ? 1.4 : 0.9}vmin solid var(${big ? '--glow' : '--white'})`;
        ring.animate([
          { transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 },
          { transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0 },
        ], { duration: dur(big ? 700 : 400), easing: 'ease-out', fill: 'forwards' }).finished.then(() => ring.remove(), () => ring.remove());
      }, dur(Math.max(beat, 90) * 0.35)));
    };

    // 1. boum… boum… en rythme, la tête suit
    const beat = 300;
    dragon.anim('tail', [{ transform: 'rotate(-10deg)' }, { transform: 'rotate(12deg)' }], {
      duration: beat, iterations: 14, direction: 'alternate', easing: 'ease-in-out',
    });
    for (let i = 0; i < 4; i++) {
      const left = i % 2 === 0;
      hit(left ? 'L' : 'R', beat);
      dragon.setMouth(i % 2 ? 'open' : 'grin');
      dragon.look(left ? -0.6 : 0.6, 0.6, 120);
      dragon.anim('head', [{ transform: 'translateY(0) rotate(0)' }, { transform: `translateY(5px) rotate(${left ? -4 : 4}deg)` }, { transform: 'translateY(0) rotate(0)' }], {
        duration: beat,
      });
      await wait(beat);
    }
    // 2. le roulement, de plus en plus vite
    dragon.setMouth('o');
    dragon.look(0, 0.8, 120);
    for (let i = 0, b = 160; i < 12; i++, b = Math.max(80, b - 8)) {
      hit(i % 2 === 0 ? 'L' : 'R', b);
      dragon.anim('root', [{ transform: 'translateY(0)' }, { transform: 'translateY(2px)' }, { transform: 'translateY(0)' }], { duration: b });
      await wait(b);
    }
    // 3. le grand BOUM des deux mains
    dragon.anim('armL', [{ transform: 'rotate(70deg)' }], { duration: 250, fill: 'forwards' });
    dragon.anim('armR', [{ transform: 'rotate(-70deg)' }], { duration: 250, fill: 'forwards' });
    sticks.L.animate([{ transform: 'rotate(-90deg)' }], { duration: dur(250), fill: 'forwards' });
    sticks.R.animate([{ transform: 'rotate(90deg)' }], { duration: dur(250), fill: 'forwards' });
    dragon.anim('root', [{ transform: 'translateY(0)' }, { transform: 'translateY(-14px)' }], { duration: 250, fill: 'forwards', easing: 'ease-out' });
    await wait(280);
    void voice.say('Boum !');
    dragon.setMouth('grin');
    dragon.look(0, 0, 100);
    hit('both', 260, true);
    dragon.anim('root', [{ transform: 'translateY(-14px)' }, { transform: 'translateY(3px) scale(1.05, .95)', offset: 0.35 }, { transform: 'translateY(0)' }], {
      duration: 400, fill: 'forwards', easing: 'ease-out',
    });
    await wait(120);
    confetti(layer, 40, rng.next);
    await wait(500);
    dragon.anim('armL', [{ transform: 'rotate(120deg)' }], { duration: 250, fill: 'forwards', easing: 'cubic-bezier(.3,1.6,.5,1)' });
    dragon.anim('armR', [{ transform: 'rotate(-120deg)' }], { duration: 250, fill: 'forwards', easing: 'cubic-bezier(.3,1.6,.5,1)' });
    sound.play('bravo');
    await wait(800);
    sticks.L.remove();
    sticks.R.remove();
  },
};

export default tambour;
