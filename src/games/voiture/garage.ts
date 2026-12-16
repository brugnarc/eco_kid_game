import type { GameContext } from '../../core/types';
import { onTap, h } from '../../ui/tap';
import { book, cars, jobs, paints, stickers, wheels, type Car } from '../../content/voiture';
import { keys, type Log } from './voyage';
import { body } from './drawings';
import { carBack, headFront, inline } from './art';

export function button(icon: string, label: string, action: () => void) {
  const b = h('button', 'vo-btn', icon);
  b.setAttribute('aria-label', label);
  onTap(b, action);
  return b;
}
export function preview(log: Log, carried = 0) {
  return inline(carBack, 'vo-ride-back') + inline(headFront(), 'vo-ride-head') + inline(body(log, carried), 'vo-ride-front');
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
          `<span class="vo-mini">${preview({ ...log, car, paint: car === log.car ? log.paint : -1 })}</span><small>${cars[car][0]}</small>`,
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
