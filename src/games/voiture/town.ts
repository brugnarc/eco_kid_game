// La ville vue de haut : trois grands lieux à toucher, puis le dragon saute dans sa voiture.

import type { GameContext } from '../../core/types';
import { dur, wait } from '../../core/time';
import { Dragon } from '../../mascot/dragon';
import { h, onTap } from '../../ui/tap';
import { cars, type Car } from '../../content/voiture';
import { button, cabinet, preview, chooseCar } from './garage';
import { journal, keys, testOptions, type Log } from './voyage';
import { PLACES, inline } from './art';
import { anim } from './scenes';
import type { PlaceId } from './trip';

const ASK = 'Où veux-tu emmener petit dragon ?';
const XS = [0.19, 0.5, 0.81];

/** Les rues, les toits et les arbres, dessinés à la taille de l'écran. */
function streets(w: number, hh: number): string {
  const u = Math.min(w / 8.44, hh / 3.9); // 100 sur un téléphone
  const y = hh * 0.73;
  const road = [`M${-u} ${y} H${w + u}`, ...XS.map((x) => `M${w * x} ${hh * 0.5} V${y}`), `M${w / 2} ${y} V${hh + u}`].join(' ');
  const r = u * 0.42;
  const tree = (x: number, ty: number, k = 1) =>
    `<circle cx="${x + u * 0.03}" cy="${ty + u * 0.05}" r="${u * 0.17 * k}" fill="var(--shadow)"/><circle cx="${x}" cy="${ty}" r="${u * 0.17 * k}" fill="var(--road-leaf)"/><circle cx="${x - u * 0.04}" cy="${ty - u * 0.04}" r="${u * 0.1 * k}" fill="var(--road-leaf-light)"/>`;
  const roof = (x: number, ry: number, a: string, b: string) =>
    `<g transform="translate(${x} ${ry}) scale(${u / 100})"><rect x="-27" y="-18" width="60" height="46" rx="5" fill="var(--shadow)"/><rect x="-30" y="-23" width="60" height="23" rx="4" fill="var(--road-${a})"/><rect x="-30" y="0" width="60" height="23" rx="4" fill="var(--road-${b})"/><rect x="10" y="-16" width="11" height="11" rx="2" fill="var(--road-cream)"/></g>`;
  const by = (y + r + hh) / 2; // le bas de la ville, sous la grande rue
  return `<svg class="vo-streets" viewBox="0 0 ${w} ${hh}">
<path d="${road}" fill="none" stroke="var(--road-walk-edge)" stroke-width="${r * 1.45}" stroke-linecap="round"/>
<path d="${road}" fill="none" stroke="var(--road-walk)" stroke-width="${r * 1.35}" stroke-linecap="round"/>
<path d="${road}" fill="none" stroke="var(--road-asphalt)" stroke-width="${r}" stroke-linecap="round"/>
<path d="${road}" fill="none" stroke="var(--road-line)" stroke-width="${u * 0.035}" stroke-dasharray="${u * 0.16} ${u * 0.14}"/>
${roof(w * 0.06, by, 'roof', 'roof-dark')}${roof(w * 0.29, by, 'blue', 'blue-dark')}${roof(w * 0.95, by, 'pink', 'pink-dark')}
<ellipse cx="${w * 0.79}" cy="${by}" rx="${u * 0.62}" ry="${u * 0.2}" fill="var(--road-water)" stroke="var(--road-walk)" stroke-width="${u * 0.05}"/>
${[0.015, 0.125, 0.17, 0.35, 0.68, 0.885].map((x, i) => tree(w * x, by + (i % 2 ? -u * 0.1 : u * 0.08))).join('')}
${[0.345, 0.655].flatMap((x) => [0.3, 0.42, 0.55].map((ty, i) => tree(w * x + (i % 2 ? u * 0.12 : -u * 0.06), hh * ty, 1.1))).join('')}
${[0.02, 0.98].flatMap((x) => [0.34, 0.52].map((ty) => tree(w * x, hh * ty, 1.2))).join('')}</svg>`;
}

export interface Choice {
  place: PlaceId;
  log: Log;
  /** Le dragon est parti en voiture. La ville reste affichée jusqu'à close(). */
  gone: Promise<void>;
  close(): void;
}

/** Rend le lieu dès qu'il est touché : la route se prépare pendant que le dragon monte en voiture. */
export async function showTown(wrap: HTMLElement, ctx: GameContext): Promise<Choice> {
  const log = journal(ctx);
  const forced = testOptions().get('car') as Car;
  if (keys(cars).includes(forced)) log.car = forced;
  else {
    wrap.dataset.phase = 'garage';
    await chooseCar(wrap, ctx, log);
  }
  wrap.dataset.phase = 'town';
  const town = h('div', 'vo-town');
  wrap.append(town);
  town.innerHTML = streets(town.clientWidth, town.clientHeight);
  const car = h('div', 'vo-ride', preview(log));
  const dragon = new Dragon('vo-town-dragon');

  const places = {} as Record<PlaceId, HTMLElement>;
  let choose!: (id: PlaceId) => void;
  const chosen = new Promise<PlaceId>((r) => (choose = r));
  const ids = keys(PLACES);
  const target = testOptions().get('visit') as PlaceId;
  let page = Math.max(0, Math.floor(ids.indexOf(target) / 3));
  const controls = h('div', 'vo-town-controls');
  const menu = (garage: boolean) =>
    cabinet(town, ctx, log, garage, () => {
      car.innerHTML = preview(log);
      ctx.setPrompt(ASK);
      void ctx.voice.say(ASK);
    });
  const render = () => {
    town.querySelectorAll('.vo-place').forEach((el) => el.remove());
    XS.forEach((_, i) => {
      const id = ids[(page * 3 + i) % ids.length];
      const b = h('button', 'vo-place', inline(PLACES[id].art));
      b.type = 'button';
      b.dataset.id = id;
      b.setAttribute('aria-label', PLACES[id].name);
      b.style.left = `${XS[i] * 100}%`;
      b.style.setProperty('--i', String(i));
      onTap(b, () => choose(id));
      places[id] = b;
      town.append(b);
    });
  };
  const turn = (n: number) => {
    page = (page + n + Math.ceil(ids.length / 3)) % Math.ceil(ids.length / 3);
    render();
    town.querySelectorAll('.vo-place').forEach((el) =>
      el.animate(
        [
          { transform: `translateX(${n * 70}%)`, opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: dur(420), easing: 'ease-out' },
      ),
    );
    ctx.sound.play('pop');
  };
  controls.append(
    button('🚘', 'Garage', () => menu(true)),
    button('📖', 'Album', () => menu(false)),
    button('🎲', 'Surprise', () => {
      const unvisited = ids.filter((id) => !log.seen.includes(id));
      const pick = ctx.rng.pick(unvisited.length ? unvisited : ids);
      page = Math.floor(ids.indexOf(pick) / 3);
      render();
      choose(pick);
    }),
    button('◀', 'Précédent', () => turn(-1)),
    button('▶', 'Autres destinations', () => turn(1)),
  );
  town.append(car, dragon.el, controls);
  town.animate(
    [
      { transform: 'scale(1.12)', opacity: 0 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: dur(650), easing: 'ease-out' },
  );
  render();
  ctx.setPrompt(ASK);
  setTimeout(
    () => !ctx.over && !town.querySelector('.vo-panel') && !town.classList.contains('is-chosen') && void ctx.voice.say(ASK),
    dur(300),
  );
  let hint = 0;
  const nag = () => {
    hint = window.setTimeout(() => {
      if (ctx.over) return;
      if (town.querySelector('.vo-panel')) return nag();
      void ctx.voice.say(ASK);
      Array.from(town.querySelectorAll('.vo-place')).forEach((p, i) =>
        anim(p.firstElementChild!, [{ transform: 'none' }, { transform: 'translateY(-10%)' }, { transform: 'none' }], 450, {
          delay: i * 200,
          fill: 'none',
        }),
      );
      nag();
    }, dur(8000));
  };
  nag();

  const place = await chosen;
  clearTimeout(hint);
  controls.remove();
  return {
    place,
    log,
    gone: leave(place, town, places[place], car, dragon, ctx),
    close: () => {
      town.style.pointerEvents = 'none';
      town.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur(480), fill: 'forwards' });
      void wait(500).then(() => town.remove());
    },
  };
}

async function leave(
  id: PlaceId,
  town: HTMLElement,
  place: HTMLElement,
  car: HTMLElement,
  dragon: Dragon,
  ctx: GameContext,
): Promise<void> {
  ctx.sound.play('jump');
  void ctx.voice.say(PLACES[id].go);
  town.classList.add('is-chosen');
  place.classList.add('is-on');
  anim(
    place.firstElementChild!,
    [
      { transform: 'none' },
      { transform: 'translateY(-22%) scale(1.08, 1.12)' },
      { transform: 'scale(1.1, .9)' },
      { transform: 'translateY(-10%)' },
      { transform: 'none' },
    ],
    900,
  );
  await wait(700);

  // hop, dans la voiture
  dragon.setMouth('grin');
  const a = dragon.el.getBoundingClientRect();
  const b = car.getBoundingClientRect();
  const dx = ((b.left + b.width / 2 - a.left - a.width / 2) / a.width) * 100;
  ctx.sound.play('jump');
  await anim(
    dragon.el,
    [
      { transform: 'none' },
      { transform: 'scale(1.1, .85)', offset: 0.15 },
      { transform: `translate(${dx * 0.6}%, -75%) rotate(14deg)`, offset: 0.55 },
      { transform: `translate(${dx}%, -32%) scale(.8)` },
    ],
    800,
  ).finished.catch(() => undefined);
  dragon.destroy();
  car.classList.add('is-full');
  ctx.sound.play('pop');
  anim(
    car,
    [{ transform: 'translateX(-50%)' }, { transform: 'translateX(-50%) scale(1.08, .86)' }, { transform: 'translateX(-50%)' }],
    300,
  );
  await wait(450);
  ctx.sound.tone(70, 0.8, 'sawtooth', 0.06, 190);
  ctx.sound.play('whoosh');
  await anim(
    car,
    [
      { transform: 'translateX(-50%)' },
      { transform: 'translateX(-50%) translateY(10%)', offset: 0.2 },
      { transform: 'translateX(-50%) translateY(-75%) scale(.35)', opacity: 1, offset: 0.9 },
      { transform: 'translateX(-50%) translateY(-85%) scale(.3)', opacity: 0 },
    ],
    900,
    { easing: 'ease-in' },
  ).finished.catch(() => undefined);
}
