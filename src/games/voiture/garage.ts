import type { GameContext } from '../../core/types';
import { onTap, h } from '../../ui/tap';
import { book, cars, jobs, paints, stickers, wheels, type Car } from '../../content/voiture';
import { keys, type Log } from './voyage';
import { profile } from './fleet';
import { dur, wait } from '../../core/time';

export function button(icon: string, label: string, action: () => void) {
  const b = h('button', 'vo-btn', icon);
  b.setAttribute('aria-label', label);
  onTap(b, action);
  return b;
}
export function preview(log: Log, carried = 0) {
  return profile(log, carried);
}
const pages: Car[][] = [
  ['rouge', 'tracteur', 'feu', 'bus', 'course', 'pelle'],
  ['secours', 'police', 'depanneuse', 'colis'],
  ['glace', 'monster', 'jeep', 'ovni'],
];
export function chooseCar(host: HTMLElement, ctx: GameContext, log: Log) {
  const garage = h('div', 'vo-workshop');
  host.append(garage);
  const title = 'Quel véhicule veux-tu conduire ?';
  ctx.setPrompt(title);
  void ctx.voice.say(title);
  let page = Math.max(
    0,
    pages.findIndex((row) => row.includes(log.car)),
  );
  const deck = h('div', 'vo-bays');
  const dots = h('div', 'vo-dots');
  const prev = button('◀', 'Véhicules précédents', () => turn(-1));
  const next = button('▶', 'Autres véhicules', () => turn(1));
  garage.append(prev, deck, next, dots);
  let resolve!: () => void;
  const selected = new Promise<void>((r) => (resolve = r));
  let leaving = false;
  async function pick(car: Car, b: HTMLElement) {
    if (leaving || ctx.over) return;
    leaving = true;
    if (log.car !== car) log.paint = -1;
    log.car = car;
    ctx.store.write(log);
    ctx.sound.tone(cars[car][3] * 0.28, 0.6, 'triangle', 0.1, cars[car][3] * 0.64);
    void ctx.voice.say(cars[car][1] + ' !');
    b.classList.add('is-picked', 'is-rolling');
    const box = b.getBoundingClientRect();
    const x = (innerWidth - box.width) / 2 - box.left,
      y = (innerHeight - box.height) / 2 - box.top;
    garage.classList.add('is-leaving');
    b.animate(
      [
        { transform: 'none' },
        { transform: `translate(${x}px,${y}px) scale(1.38)`, offset: 0.43 },
        { transform: `translate(${x}px,${y}px) scale(1.38)`, offset: 0.72 },
        { transform: `translate(110vw,${y}px)` },
      ],
      { duration: dur(1620), easing: 'ease-in-out', fill: 'forwards' },
    );
    await wait(1400);
    resolve();
    garage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur(450), fill: 'forwards' });
    await wait(450);
    garage.remove();
  }
  function turn(delta: number) {
    if (leaving) return;
    page = (page + delta + pages.length) % pages.length;
    if (delta) ctx.sound.play('whoosh');
    deck.replaceChildren();
    deck.classList.toggle('is-four', pages[page].length === 4);
    for (const id of pages[page]) {
      const b = button(
        profile({ ...log, car: id, paint: id === log.car ? log.paint : -1 }, 0, false),
        cars[id][1],
        () => void pick(id, b),
      );
      b.dataset.car = id;
      deck.append(b);
    }
    dots.innerHTML = pages.map((_, n) => `<i class="${n === page ? 'active' : ''}"></i>`).join('');
    deck.animate(
      [
        { transform: `translateX(${delta * 35}%) translateY(${delta ? 0 : -15}%)`, opacity: 0 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: dur(420), easing: 'ease-out' },
    );
  }
  turn(0);
  return selected;
}
export function cabinet(town: HTMLElement, ctx: GameContext, log: Log, garage: boolean, done: () => void) {
  const panel = h('div', 'vo-panel');
  town.append(panel);
  const items = garage ? keys(cars) : [...log.seen, ...keys(book).filter((id) => !log.seen.includes(id))];
  const per = 8;
  let page = garage ? Math.floor(keys(cars).indexOf(log.car) / per) : 0;
  function refresh() {
    panel.replaceChildren();
    const grid = h('div', 'vo-grid');
    const bar = h('div', 'vo-controls');
    panel.append(grid, bar);
    for (const id of items.slice(page * per, page * per + per)) {
      if (garage) {
        const car = id as Car;
        const b = button(
          `<span class="vo-mini">${preview({ ...log, car, paint: car === log.car ? log.paint : -1 })}</span>`,
          cars[car][1],
          () => {
            if (log.car !== car) log.paint = -1;
            log.car = car;
            ctx.store.write(log);
            ctx.sound.tone(cars[car][3], 0.24, 'triangle', 0.1);
            void ctx.voice.say(cars[car][1] + (jobs.some((x) => x === car) ? ' ! On part en mission !' : ' !'));
            refresh();
          },
        );
        b.dataset.car = car;
        b.classList.toggle('is-picked', car === log.car);
        grid.append(b);
      } else {
        const key = id as keyof typeof book;
        const unlocked = log.seen.includes(key);
        const [icon, name] = book[key];
        const b = button(unlocked ? icon : '❔', unlocked ? name : 'À découvrir', () => {
          void ctx.voice.say(unlocked ? name : 'On le découvrira en voyage !');
          ctx.sound.play('pop');
        });
        grid.append(b);
      }
    }
    const turn = (d: number) => {
      page = (page + d + Math.ceil(items.length / per)) % Math.ceil(items.length / per);
      refresh();
    };
    bar.append(button('◀', 'Avant', () => turn(-1)));
    if (garage) {
      for (const [key, icon, list, label] of [
        ['paint', '🎨', paints, 'Peinture'],
        ['wheel', '🛞', wheels, 'Roues'],
        ['badge', stickers[log.badge], stickers, 'Autocollant'],
      ] as const) {
        bar.append(
          button(icon, label, () => {
            log[key] = (log[key] + 1) % list.length;
            ctx.store.write(log);
            ctx.sound.play('pop');
            page = Math.floor(keys(cars).indexOf(log.car) / per);
            refresh();
          }),
        );
      }
    } else bar.append(h('strong', '', `${log.seen.length} / ${items.length}`));
    bar.append(
      button('▶', 'Après', () => turn(1)),
      button('✅', 'Retour en ville', () => {
        panel.remove();
        done();
      }),
    );
  }
  refresh();
  const ask = garage ? 'Choisis ton véhicule !' : 'Voici tes découvertes !';
  ctx.setPrompt(ask);
  void ctx.voice.say(ask);
}
