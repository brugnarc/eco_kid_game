// Numéro : le dragon jongle avec trois pièces. Elles passent d'une main à l'autre par-dessus
// sa tête, ses yeux les suivent ; à la fin il les lance très haut et elles retombent une à
// une sur sa tête — bonk, bonk, bonk — en une petite pile.

import type { Celebration } from './index';
import { screenInVb, svgGroup, twinkle, vbToLayer } from './fx';
import { dur } from '../../core/time';

const COIN = `
<circle r="17" fill="var(--coin)" stroke="var(--coin-edge)" stroke-width="3"/>
<circle r="11" fill="none" stroke="var(--coin-edge)" stroke-width="1.6" opacity=".7"/>
<ellipse cx="-4" cy="-5" rx="5.5" ry="3.4" fill="var(--coin-light)" transform="rotate(-35 -4 -5)"/>`;

const L = { x: 54, y: 158 };
const R = { x: 146, y: 158 };

/** Les positions d'un arc de lancer, de a vers b, sommet à `top`. */
function arc(a: { x: number; y: number }, b: { x: number; y: number }, top: number, n = 8): { x: number; y: number }[] {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const h = Math.min(a.y, b.y) - top;
    pts.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - 4 * h * t * (1 - t) });
  }
  return pts;
}

const at = (p: { x: number; y: number }, extra = ''): Keyframe => ({ transform: `translate(${p.x}px, ${p.y}px)${extra}` });

const jongle: Celebration = {
  id: 'jongle',
  title: 'Le dragon jongle avec des pièces',
  async run({ dragon, layer, sound, voice, rng, wait }) {
    const cycle = 1100; // une pièce : gauche → droite → gauche
    const loops = 2;
    dragon.setMouth('grin');
    void voice.say('Hop !');
    const coins = [0, 1, 2].map(() => {
      const outer = svgGroup(dragon.el);
      const inner = svgGroup(outer, COIN);
      inner.style.transformBox = 'fill-box';
      inner.style.transformOrigin = 'center';
      inner.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(.15)' }, { transform: 'scaleX(1)' }], {
        duration: dur(360), iterations: Infinity,
      });
      outer.animate([at(L)], { duration: 1, fill: 'forwards' });
      return { outer, inner };
    });
    // la cascade : chaque pièce part de la main gauche, haut vers la droite, plus bas vers la gauche
    const apex = Math.max(-90, screenInVb(dragon.el).top + 24);
    const path = [...arc(L, R, apex), ...arc(R, L, apex + 50).slice(1)].map((p) => at(p));
    coins.forEach((c, i) => {
      c.outer.animate(path, { duration: dur(cycle), delay: dur((i * cycle) / 3), iterations: loops, fill: 'both' });
    });
    // les bras lancent en rythme, la tête et les yeux suivent
    const throwEvery = cycle / 3;
    const nThrows = loops * 3;
    dragon.anim('armL', [{ transform: 'rotate(0)' }, { transform: 'rotate(45deg)' }, { transform: 'rotate(0)' }], {
      duration: throwEvery, iterations: nThrows, easing: 'ease-out',
    });
    dragon.anim('armR', [{ transform: 'rotate(0)' }, { transform: 'rotate(-45deg)' }, { transform: 'rotate(0)' }], {
      duration: throwEvery, iterations: nThrows, delay: cycle / 2, easing: 'ease-out',
    });
    dragon.anim('head', [{ transform: 'rotate(-6deg)' }, { transform: 'rotate(6deg)' }], {
      duration: cycle / 2, iterations: loops * 2 + 1, direction: 'alternate', easing: 'ease-in-out',
    });
    dragon.anim('tail', [{ transform: 'rotate(-10deg)' }, { transform: 'rotate(12deg)' }], {
      duration: cycle / 2, iterations: loops * 3, direction: 'alternate', easing: 'ease-in-out',
    });
    const t0 = performance.now();
    for (let i = 0; i < nThrows; i++) {
      sound.tone(700 + (i % 3) * 120, 0.08, 'triangle', 0.06);
      dragon.look(i % 2 ? 0.8 : -0.8, -0.8, 200);
      await wait(throwEvery);
    }
    // attendre que la dernière pièce soit revenue dans la main gauche
    const left = dur(cycle * loops + (2 * cycle) / 3) - (performance.now() - t0);
    if (left > 0) await new Promise((r) => setTimeout(r, left));
    // le grand lancer : toutes très haut, puis elles tombent sur sa tête
    dragon.setMouth('o');
    sound.play('whoosh');
    dragon.anim('armL', [{ transform: 'rotate(0)' }, { transform: 'rotate(80deg)' }, { transform: 'rotate(40deg)' }], {
      duration: 400, fill: 'forwards', easing: 'ease-out',
    });
    dragon.look(0, -1, 300);
    const done = coins.map((c, i) => {
      const top = { x: 100, y: 2 - i * 8 };
      const high = { x: 96 + i * 4, y: -150 - i * 25 };
      const kf: Keyframe[] = [
        { ...at(L), offset: 0, easing: 'ease-out' },
        { ...at(high), offset: 0.55, easing: 'ease-in' },
        { ...at({ x: top.x, y: top.y + 3 }, ' scale(1.15, .3)'), offset: 0.85 },
        { ...at(top, ' scale(1, .38)'), offset: 1 },
      ];
      return c.outer.animate(kf, { duration: dur(1000 + i * 200), delay: dur(i * 120), fill: 'forwards' }).finished
        .then(() => {
          c.inner.getAnimations().forEach((a) => a.cancel());
          sound.play('coin');
          dragon.anim('head', [{ transform: 'translateY(0)' }, { transform: 'translateY(6px)' }, { transform: 'translateY(0)' }], {
            duration: 180,
          });
          dragon.anim('lidL', [{ transform: 'scaleY(0)' }, { transform: 'scaleY(.8)' }, { transform: 'scaleY(0)' }], { duration: 200 });
          dragon.anim('lidR', [{ transform: 'scaleY(0)' }, { transform: 'scaleY(.8)' }, { transform: 'scaleY(0)' }], { duration: 200 });
          const p = vbToLayer(dragon.el, layer, 100 + (rng.next() - 0.5) * 30, 0 - i * 6);
          twinkle(layer, p.x, p.y, rng.next, '⭐');
        }, () => undefined);
    });
    await Promise.all(done);
    // fier de sa pile
    dragon.setMouth('grin');
    sound.play('bravo');
    dragon.anim('armL', [{ transform: 'rotate(40deg)' }, { transform: 'rotate(120deg)' }], { duration: 250, fill: 'forwards' });
    dragon.anim('armR', [{ transform: 'rotate(0)' }, { transform: 'rotate(-120deg)' }], { duration: 250, fill: 'forwards' });
    dragon.anim('tail', [{ transform: 'rotate(-12deg)' }, { transform: 'rotate(14deg)' }], {
      duration: 180, iterations: 4, direction: 'alternate',
    });
    await wait(700);
    coins.forEach((c) => c.outer.remove());
  },
};

export default jongle;
