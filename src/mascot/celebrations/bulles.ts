// Numéro : le dragon souffle des bulles en cœur. Joues gonflées, bouche en « o », chaque
// souffle fait sortir une bulle qui va se ranger autour de lui ; les bulles dessinent un
// grand cœur qui bat deux fois, puis éclatent une à une — pop, pop, pop.

import type { Celebration } from './index';
import { screenInVb, spawn, twinkle, vbToLayer } from './fx';
import { dur } from '../../core/time';

const TINTS = ['--bubble-1', '--pig', '--c-rose', '--bubble-5'];

/** n points sur un cœur, centré en (0,0), dans [-1, 1] environ, pointe en bas. */
function heartPoints(n: number): { x: number; y: number }[] {
  // la courbe finement échantillonnée, puis n points à intervalles égaux le long du tracé
  const fine: { x: number; y: number }[] = [];
  const steps = 400;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    fine.push({ x: x / 16, y: (y - 2.5) / 14.5 });
  }
  const acc = [0];
  for (let i = 1; i < fine.length; i++) acc.push(acc[i - 1] + Math.hypot(fine[i].x - fine[i - 1].x, fine[i].y - fine[i - 1].y));
  const total = acc[acc.length - 1];
  const pts = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const target = (k / n) * total;
    while (acc[j] < target) j++;
    pts.push(fine[j]);
  }
  return pts;
}

const bulles: Celebration = {
  id: 'bulles',
  title: 'Le dragon souffle des bulles en cœur',
  async run({ dragon, layer, sound, voice, rng, wait }) {
    // le dragon se pousse à gauche (un quart d'écran) pour souffler son cœur à droite
    const e = screenInVb(dragon.el);
    const shift = (e.right - e.left) * 0.22;
    const rest = vbToLayer(dragon.el, layer, 100, 109);
    const mouth = { x: rest.x - 22, y: rest.y };
    const box = layer.getBoundingClientRect();
    const sizePx = Math.min(box.width, box.height);
    const center = { x: 72, y: 50 };
    // demi-largeur et demi-hauteur du cœur, en % du calque
    const rx = ((sizePx * 0.28) / box.width) * 100;
    const ry = ((sizePx * 0.32) / box.height) * 100;
    sound.play('whoosh');
    dragon.anim('root', [{ transform: 'translateX(0px)' }, { transform: `translateX(${-shift}px)` }], {
      duration: 350, fill: 'forwards', easing: 'ease-out',
    });
    dragon.anim('head', [{ transform: 'rotate(8deg)' }], { duration: 300, fill: 'forwards' });
    dragon.anim('armL', [{ transform: 'rotate(20deg)' }], { duration: 300, fill: 'forwards' });
    dragon.anim('armR', [{ transform: 'rotate(-20deg)' }], { duration: 300, fill: 'forwards' });
    await wait(350);
    dragon.anim('tail', [{ transform: 'rotate(-8deg)' }, { transform: 'rotate(10deg)' }], {
      duration: 400, iterations: 12, direction: 'alternate', easing: 'ease-in-out',
    });
    const pts = heartPoints(15);
    const bubbles: HTMLElement[] = [];
    const order = pts.map((_, i) => i);
    for (const i of order) {
      const p = pts[i];
      // joues gonflées… puis « pfff »
      dragon.setMouth('o');
      dragon.add('head', [
        { transform: 'scale(1, 1)' }, { transform: 'scale(1.07, 1.03)', offset: 0.5 }, { transform: 'scale(1, 1)' },
      ], { duration: 150 });
      dragon.look(0.6 + p.x * 0.4, p.y * 0.7, 120);
      const el = spawn(layer, 'fx-bubble', mouth.x, mouth.y);
      const tint = TINTS[i % TINTS.length];
      const d = 10 + rng.next() * 2;
      el.style.width = `${d}vmin`;
      el.style.height = `${d}vmin`;
      el.style.borderRadius = '50%';
      el.style.border = `0.7vmin solid var(--white)`;
      el.style.background = `radial-gradient(circle at 32% 30%, var(--white) 0 13%, transparent 15%), radial-gradient(circle at 50% 50%, var(--shine) 0%, var(${tint}) 85%)`;
      el.style.boxShadow = `0 0 1.5vmin var(${tint})`;
      el.style.opacity = '0.92';
      const dx = ((center.x + p.x * rx - mouth.x) * box.width) / 100;
      const dy = ((center.y + p.y * ry - mouth.y) * box.height) / 100;
      el.animate([
        { transform: 'translate(-50%,-50%) scale(.1)' },
        { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 - 20}px)) scale(.8)`, offset: 0.5 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1)` },
      ], { duration: dur(650), easing: 'ease-out', fill: 'forwards' });
      el.dataset.dx = String(dx);
      el.dataset.dy = String(dy);
      bubbles.push(el);
      sound.tone(300 + i * 25, 0.2, 'sine', 0.08, 700 + i * 30);
      await wait(110);
    }
    await wait(500);
    // le cœur est fait : il bat deux fois
    dragon.setMouth('grin');
    dragon.look(0, -0.5, 200);
    void voice.say('Un cœur !');
    sound.play('sparkle');
    for (const b of bubbles) {
      const at = `translate(calc(-50% + ${b.dataset.dx}px), calc(-50% + ${b.dataset.dy}px))`;
      b.animate([
        { transform: `${at} scale(1)` }, { transform: `${at} scale(1.25)`, offset: 0.2 },
        { transform: `${at} scale(1)`, offset: 0.45 }, { transform: `${at} scale(1.25)`, offset: 0.65 },
        { transform: `${at} scale(1)` },
      ], { duration: dur(900), easing: 'ease-in-out', composite: 'replace' });
    }
    dragon.add('root', [
      { transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: 0.2 }, { transform: 'scale(1)', offset: 0.45 },
      { transform: 'scale(1.06)', offset: 0.65 }, { transform: 'scale(1)' },
    ], { duration: 900 });
    await wait(950);
    // pop, pop, pop
    dragon.setMouth('open');
    for (let k = 0; k < bubbles.length; k++) {
      const b = bubbles[k];
      sound.play('pop');
      const at = `translate(calc(-50% + ${b.dataset.dx}px), calc(-50% + ${b.dataset.dy}px))`;
      b.animate([{ transform: `${at} scale(1)`, opacity: 0.9 }, { transform: `${at} scale(1.6)`, opacity: 0 }], {
        duration: dur(160), fill: 'forwards',
      }).finished.then(() => b.remove(), () => b.remove());
      const r = b.getBoundingClientRect();
      twinkle(layer, ((r.left + r.width / 2 - box.left) / box.width) * 100, ((r.top + r.height / 2 - box.top) / box.height) * 100, rng.next);
      await wait(45);
    }
    dragon.setMouth('grin');
    dragon.look(0, 0, 150);
    sound.play('bravo');
    dragon.anim('head', [{ transform: 'rotate(0)' }], { duration: 300, fill: 'forwards' });
    dragon.anim('root', [{ transform: `translateX(${-shift}px)` }, { transform: 'translateX(0px)' }], {
      duration: 500, fill: 'forwards', easing: 'ease-in-out',
    });
    await dragon.happy();
  },
};

export default bulles;
