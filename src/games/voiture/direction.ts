import { Dragon } from '../../mascot/dragon';
import { ease } from './trip';
import type { RoadView } from './view';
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

/** La vue de profil et la route se partagent la voiture. Le calque mobile
 * est au-dessus des deux décors. Aucune entrée ou sortie hors du cadre. */
export class StopMotion {
  constructor(
    private ctx: GameContext,
    private view: RoadView,
    private road: HTMLElement,
  ) {}

  private held?: { car: HTMLElement; el: HTMLElement; pivot: HTMLElement };
  repaint() {
    if (!this.held) return;
    const { car, el, pivot } = this.held;
    const r = car.getBoundingClientRect(),
      box = el.getBoundingClientRect();
    this.view.pivot(
      0,
      1,
      (r.left + r.width / 2 - box.left) / box.width,
      (r.bottom - box.top) / box.height,
      r.width / box.width,
      pivot,
    );
  }

  private async orbit(el: HTMLElement, car: HTMLElement, entering: boolean) {
    const { ctx, view, road } = this;
    const host = el.parentElement!;
    const box = host.getBoundingClientRect();
    const r = car.getBoundingClientRect();
    const x = (r.left + r.width / 2 - box.left) / box.width,
      y = (r.bottom - box.top) / box.height,
      width = r.width / box.width;
    const pivot = h('div', 'vo-pivot');
    pivot.style.width = r.width + 'px';
    pivot.style.height = r.height + 'px';
    pivot.style.left = -r.width / 2 + 'px';
    pivot.style.top = -r.height + 'px';
    const driver = car.querySelector<SVGElement>('.vo-driver');
    const sibling = car.nextSibling;
    car.getAnimations().forEach((a) => a.cancel());
    pivot.append(car);
    host.append(pivot);
    const duration = dur(entering ? 1900 : 1570);
    road.dataset.camera = entering ? 'to-side' : 'to-road';
    try {
      await new Promise<void>((resolve) => {
        let elapsed = 0,
          previous = performance.now();
        function frame(now: number) {
          if (ctx.over || !road.isConnected) return resolve();
          const dt = Math.max(0, Math.min(now - previous, 96));
          previous = now;
          elapsed += dt;
          const t = Math.min(1, elapsed / duration);
          const u = entering ? t : 1 - t;
          const turn = ease((u - 0.09) / 0.81);
          view.pace(now);
          view.pivot(dt / 1000 / dur(1), turn, x, y, width, pivot);
          if (driver) driver.style.opacity = String(ease((turn - 0.29) / 0.075));
          const scene = ease((u - 0.51) / 0.49);
          el.style.opacity = String(scene);
          if (el.classList.contains('vo-bay')) el.style.transform = `translateX(${(1 - scene) * 31}%)`;
          if (t < 1) requestAnimationFrame(frame);
          else resolve();
        }
        frame(previous);
      });
    } finally {
      if (driver) driver.style.opacity = '';
      el.insertBefore(car, sibling);
      pivot.remove();
      el.style.transform = '';
      if (entering) this.held = { car, el, pivot };
      delete road.dataset.camera;
    }
  }

  async launch(town: HTMLElement, car: HTMLElement) {
    this.ctx.sound.tone(70, 0.95, 'triangle', 0.065, 190);
    await this.orbit(town, car, false);
    town.remove();
  }
  async enter(el: HTMLElement, car: HTMLElement) {
    if (!el.classList.contains('vo-sea')) el.classList.add('vo-bay');
    el.dataset.beat = 'approach';
    el.style.opacity = '0';
    el.style.pointerEvents = 'none';
    this.ctx.sound.tone(138, 0.62, 'triangle', 0.05, 64);
    await this.orbit(el, car, true);
    el.style.pointerEvents = '';
    el.dataset.beat = 'waiting';
  }
  async leave(el: HTMLElement, car: HTMLElement, carried?: number) {
    if (this.ctx.over) return;
    this.held = undefined;
    el.dataset.beat = 'departure';
    el.style.pointerEvents = 'none';
    if (carried !== undefined) await this.view.updateCar(carried);
    if (this.ctx.over) return;
    this.ctx.sound.tone(80, 1.2, 'triangle', 0.08, 202);
    await this.orbit(el, car, false);
    el.remove();
  }
}

export type WalkIn = (scene: HTMLElement, actor: Dragon) => Promise<void>;

/** À l'arrivée, le passager sort réellement à côté du véhicule. Le décor
 * suivant se met en place derrière lui pendant qu'il rejoint sa marque. */
export async function disembark(
  ctx: GameContext,
  host: HTMLElement,
  road: HTMLElement,
  view: RoadView,
  cleanup: (fn: () => void) => void,
): Promise<WalkIn> {
  const child = new Dragon('vo-alight');
  cleanup(() => child.destroy());
  child.setMouth('grin');
  const car = view.car();
  const box = host.getBoundingClientRect();
  const size = Math.min(box.height * 0.212, box.width * 0.165);
  const clearance = car.w * 0.55 + size * 0.5;
  const x = Math.max(size * 0.62, car.x - clearance),
    y = box.height * 0.938;
  const person = child.el;
  person.style.width = size + 'px';
  person.style.left = x - size / 2 + 'px';
  person.style.top = y - size * 1.1 + 'px';
  host.append(person);
  view.empty = true;
  ctx.sound.play('jump');
  child.look(-1, 0);
  const dx = car.x - x,
    dy = car.y - y;
  await person
    .animate(
      [
        { transform: `translate(${dx}px,${dy}px) scale(.5)`, opacity: 0 },
        { transform: `translate(${dx * 0.88}px,${dy - size * 0.1}px) scale(.63)`, opacity: 1, offset: 0.21 },
        { transform: `translate(${dx * 0.46}px,${dy * 0.74 - size * 0.2}px) rotate(-12deg) scale(.81)`, offset: 0.5 },
        { transform: 'translateY(3%) scale(1.05,.94)', offset: 0.87 },
        { transform: 'none' },
      ],
      { duration: dur(1120), easing: 'ease-in-out' },
    )
    .finished.catch(() => {});
  child.look(1, -0.3);
  await wait(340);
  return async (scene, target) => {
    if (ctx.over) return;
    target.el.style.visibility = 'hidden';
    const a = person.getBoundingClientRect(),
      b = target.el.getBoundingClientRect();
    const dx = b.left + b.width / 2 - a.left - a.width / 2,
      dy = b.bottom - a.bottom;
    const frames = Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      return {
        transform: `translate(${dx * t}px,${dy * t - (i % 2) * size * 0.09}px) scale(${1 + (b.width / a.width - 1) * t}) rotate(${Math.sin((i * Math.PI) / 2) * 4}deg)`,
      };
    });
    road.animate([{ transform: 'none' }, { transform: 'scale(1.24)' }], { duration: dur(1340), fill: 'forwards' });
    scene.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur(1130), easing: 'ease-in-out' });
    await person.animate(frames, { duration: dur(1370), easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => {});
    target.el.style.visibility = '';
    child.destroy();
    road.remove();
  };
}
