import type { GameContext } from '../../core/types';
import { dur, wait } from '../../core/time';
import { h } from '../../ui/tap';
import { heart, sparkle } from './props';

export function move(el: Element, transforms: string[], ms = 850, repeat = 1) {
  return el.animate(
    transforms.map((transform) => ({ transform })),
    { duration: dur(ms), easing: 'ease-in-out', iterations: repeat, fill: 'forwards' },
  );
}
export function reveal(el: Element, ms = 580) {
  el.animate(
    [
      { opacity: 0, transform: 'translateY(12%) scale(.8)' },
      { opacity: 1, transform: 'translateY(-5%) scale(1.05)', offset: 0.72 },
      { opacity: 1, transform: 'none' },
    ],
    { duration: dur(ms), easing: 'ease-out' },
  );
}
export function part(parent: HTMLElement, cls: string, drawing: string) {
  const el = h('div', 'vo-piece ' + cls, drawing);
  parent.append(el);
  return el;
}
export function center(node: Element, fx = 0.5, fy = 0.5) {
  const r = node.getBoundingClientRect();
  return { x: r.left + r.width * fx, y: r.top + r.height * fy };
}
// Le point d'arrivée est celui de la bouche, de la portière, du coffre…
// Lecture de géométrie uniquement au départ du geste, jamais à chaque image.
export async function transfer(
  host: HTMLElement,
  drawing: string,
  from: Element,
  to: Element,
  options: { fx?: number; fy?: number; tx?: number; ty?: number; scale?: number; arc?: number; spin?: number; ms?: number } = {},
) {
  const { fx, fy, tx, ty, scale = 0.35, arc = 0.16, spin = 12, ms = 980 } = options;
  const a = center(from, fx, fy),
    b = center(to, tx, ty),
    box = host.getBoundingClientRect();
  const obj = part(host, 'vo-transfer', drawing);
  obj.style.left = a.x - box.left + 'px';
  obj.style.top = a.y - box.top + 'px';
  const dx = b.x - a.x,
    dy = b.y - a.y;
  obj.animate(
    Array.from({ length: 15 }, (_, i) => {
      const t = i / 14;
      return {
        transform: `translate(${dx * t}px,${dy * t - 4 * box.height * arc * t * (1 - t)}px) rotate(${spin * t}deg) scale(${1 + (scale - 1) * t + Math.sin(Math.PI * t) * 0.28})`,
      };
    }),
    { duration: dur(ms), fill: 'forwards', easing: 'ease-in-out' },
  );
  await wait(ms);
  obj.remove();
}
export function delight(parent: HTMLElement, at: Element, love = true) {
  const p = center(at, 0.5, 0.18),
    box = parent.getBoundingClientRect();
  for (let i = 0; i < 3; i++) {
    const el = part(parent, 'vo-joy', love && i === 1 ? heart : sparkle);
    el.style.left = p.x - box.left + 'px';
    el.style.top = p.y - box.top + 'px';
    el.animate(
      [
        { opacity: 0, transform: 'scale(.1)' },
        { opacity: 1, transform: `translate(${(i - 1) * 115}%,-80%) scale(${i === 1 ? 1.12 : 0.72})`, offset: 0.42 },
        { opacity: 0, transform: `translate(${(i - 1) * 200}%,-185%) scale(.5)` },
      ],
      { duration: dur(1430), delay: dur(i * 110), fill: 'both' },
    );
    void wait(1800).then(() => el.remove());
  }
}

export async function enterStop(ctx: GameContext, el: HTMLElement, car: HTMLElement, arrival = false) {
  el.dataset.beat = 'approach';
  el.animate(
    [
      { opacity: 0, transform: 'scale(1.08)' },
      { opacity: 1, transform: 'none' },
    ],
    { duration: dur(720), easing: 'ease-in-out' },
  );
  const hills = el.querySelector('.vo-backdrop')!;
  hills.animate([{ transform: 'translateX(19%)' }, { transform: 'none' }], { duration: dur(1740), easing: 'ease-out' });
  const prop = el.querySelector('.vo-prop')!;
  if (arrival) {
    move(
      car,
      ['translateX(-150%)', 'translateX(-96%) translateY(-11%)', 'translateX(-43%)', 'translateX(-18%) translateY(-9%)', 'none'],
      1560,
    );
    reveal(prop, 1250);
  } else {
    car.classList.add('is-rolling');
    car.animate(
      [
        { transform: 'translateX(-169%)' },
        { transform: 'translateX(-20%)', offset: 0.65 },
        { transform: 'translateX(3%) rotate(2deg)', offset: 0.89 },
        { transform: 'none' },
      ],
      { duration: dur(1720), easing: 'ease-out' },
    );
    ctx.sound.tone(138, 1.15, 'triangle', 0.05, 64);
  }
  await wait(1760);
  car.classList.remove('is-rolling');
  el.dataset.beat = 'waiting';
}
export async function depart(ctx: GameContext, el: HTMLElement, car: HTMLElement, alreadyMoving = false) {
  if (ctx.over) {
    el.remove();
    return;
  }
  el.dataset.beat = 'departure';
  if (!alreadyMoving) {
    car.classList.add('is-rolling');
    const start = getComputedStyle(car).transform;
    move(car, [start, 'translateX(-3%) rotate(-2deg)', 'translateX(89%)', 'translateX(360%)'], 1720);
    ctx.sound.tone(80, 1.2, 'triangle', 0.08, 202);
    await wait(900);
  }
  el.animate(
    [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'scale(.94)' },
    ],
    { duration: dur(720), easing: 'ease-in-out', fill: 'forwards' },
  );
  await wait(730);
  el.remove();
}
