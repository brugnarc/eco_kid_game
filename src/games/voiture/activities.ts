import type { GameContext } from '../../core/types';
import { dur, wait } from '../../core/time';
import { Dragon } from '../../mascot/dragon';
import { scenery } from './drawings';
import { details } from './landscape';
import { h, onTap } from '../../ui/tap';
import { boats, flavours, parcels, riders, visits, type Visit } from '../../content/voiture';
import { button, preview } from './garage';
import { PLACES, SCENERY, line, inline, c, rect, path, circle, THIN } from './art';
import { collect, type Voyage } from './voyage';

import { move, center, transfer, reveal, type WalkIn, type StopMotion, part, delight } from './direction';
import * as P from './props';
import { profile } from './fleet';
export { move } from './direction';

// Une poignée de grandes cibles. Le même geste peut être rejoué par l'aide automatique.
export async function ask(
  ctx: GameContext,
  host: HTMLElement,
  line: string,
  choices: readonly string[],
  valid?: number,
  target?: HTMLElement | (() => { x: number; y: number; size: number }),
  labels?: readonly string[],
) {
  if (ctx.over) return valid ?? 0;
  ctx.setPrompt(line);
  void ctx.voice.say(line);
  const bar = h('div', 'vo-ask');
  host.append(bar);
  const position = () => {
    if (!target) return;
    bar.classList.add('vo-target');
    if (typeof target === 'function') {
      const { x, y, size } = target();
      bar.style.left = x + 'px';
      bar.style.top = y + 'px';
      bar.style.width = bar.style.height = size + 'px';
      return;
    }
    const rect = target.getBoundingClientRect();
    const box = host.getBoundingClientRect();
    bar.style.left = rect.left + rect.width / 2 - box.left + 'px';
    bar.style.top = rect.top + rect.height / 2 - box.top + 'px';
    bar.style.width = rect.width + 'px';
    bar.style.height = rect.height + 'px';
  };
  if (target) {
    position();
    addEventListener('resize', position);
  } else
    bar.animate(
      [
        { opacity: 0, transform: 'translateY(12%)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: dur(430), easing: 'ease-out' },
    );
  host.classList.add('vo-choosing');
  return new Promise<number>((resolve) => {
    let errors = 0;
    const direct: Array<() => void> = [];
    if (choices.length === 1 && !target) {
      for (const node of host.querySelectorAll<HTMLElement>('.vo-player, .vo-prop, .vo-extra')) {
        direct.push(onTap(node, () => pick(0)));
      }
    }
    let resolved = false;
    const hint = () => bar.children[valid ?? 0]?.classList.add('is-hint');
    const timer = setTimeout(hint, dur(5000));
    const auto = setTimeout(() => pick(valid ?? 0), dur(15000));
    const cleanup = () => {
      direct.forEach((fn) => fn());
      clearTimeout(timer);
      clearTimeout(auto);
      if (target) removeEventListener('resize', position);
      ctx.signal.removeEventListener('abort', onAbort);
      bar.remove();
      host.classList.remove('vo-choosing');
    };
    const onAbort = () => {
      if (resolved) return;
      resolved = true;
      cleanup();
      resolve(valid ?? 0);
    };
    ctx.signal.addEventListener('abort', onAbort, { once: true });
    function pick(i: number) {
      if (resolved) return;
      if (!ctx.over && valid !== undefined && i !== valid) {
        if (++errors >= 2) hint();
        move(bar.children[i], ['none', 'scale(.92)', 'none'], 300);
        void ctx.voice.say(line);
        return;
      }
      resolved = true;
      cleanup();
      if (!ctx.over) ctx.sound.play('pop');
      host.dataset.beat = 'action';
      resolve(i);
    }
    choices.forEach((icon, i) => {
      const b = button(target ? '' : icon, labels?.[i] ?? (choices.length === 1 ? line : line + ' ' + (i + 1)), () => pick(i));
      b.dataset.option = String(i);
      bar.append(b);
    });
  });
}

function stage(host: HTMLElement, v: Voyage, id: string, back = '') {
  const el = h('div', 'vo-stop');
  el.dataset.activity = id;
  if (back) el.append(h('div', 'vo-backdrop', back));
  const car = h('div', 'vo-player', preview(v.log));
  const prop = h('div', 'vo-prop');
  const extra = h('div', 'vo-extra');
  el.append(car, prop, extra);
  host.append(el);
  return { el, car, prop, extra };
}
const bounce = ['none', 'translateY(-22%) rotate(6deg)', 'none'];
const lift = ['none', 'translateY(-38%)'];
const across = ['translateX(190%)', 'translateX(-430%)'];

export async function crossing(ctx: GameContext, host: HTMLElement, v: Voyage, camera: StopMotion) {
  const kind = v.stop;
  const sailing = kind === 'pont' || kind === 'bac';
  const shore = sailing ? inline(scenery('mer', 0)) + inline(scenery('mer', 2)) : '';
  const { el, car, prop, extra } = stage(host, v, kind, shore);
  collect(ctx, v.log, kind);
  const askOne = (line: string, ...icons: string[]) =>
    ask(ctx, el, line, icons, undefined, icons.length === 1 ? (kind === 'pont' ? extra : prop) : undefined);
  const approach = () => camera.enter(el, car);
  const sound = ctx.sound;
  const show = (a: string, b = '') => {
    prop.innerHTML = a;
    extra.innerHTML = b;
  };
  switch (kind) {
    case 'plein': {
      show(P.pump);
      const hose = h(
        'div',
        'vo-hose',
        '<svg viewBox="0 0 400 130"><path d="M383 22 C418 169 56 121 34 60" fill="none" stroke="var(--road-tyre)" stroke-width="12"/><path d="M10 55 L55 74" stroke="var(--road-car)" stroke-width="25"/></svg>',
      );
      const tank = h('div', 'vo-tank', '<i></i>');
      el.append(tank);
      await approach();
      if (ctx.over) return;
      await askOne('Touche la pompe pour faire le plein !', '⛽');
      if (ctx.over) return;
      el.append(hose);
      extra.textContent = '💧';
      move(extra, ['none', 'translate(-150%,80%) scale(.55)', 'none'], 2500);
      move(tank.firstElementChild!, ['scaleX(0)', 'scaleX(1)'], 2300);
      sound.tone(160, 2, 'triangle', 0.1, 600);
      await wait(2500);
      if (ctx.over) return;
      hose.animate(
        [
          { opacity: 1, transform: 'scale(1)' },
          { opacity: 0, transform: 'scale(.15)' },
        ],
        { duration: dur(510), fill: 'forwards' },
      );
      extra.textContent = '';
      await wait(530);
      hose.remove();
      break;
    }
    case 'lavage': {
      car.insertAdjacentHTML('beforeend', '<b>🟤🟤🟤</b>');
      show('🚿', '🧽');
      await approach();
      if (ctx.over) return;
      await askOne('La voiture est toute sale ! Lance le lavage !', '🫧');
      if (ctx.over) return;
      const brushes = h('div', 'vo-brushes', '<i></i><i></i>');
      car.append(brushes);
      move(brushes, ['translateX(-40%)', 'translateX(40%)', 'none'], 1500);
      show('🫧', '🫧');
      sound.play('pop');
      await wait(1400);
      brushes.remove();
      car.querySelector('b')?.remove();
      show('🚿', '💦');
      move(extra, ['none', 'translate(-125%,90%)'], 800);
      await wait(950);
      if (ctx.over) return;
      show('💨', '✨');
      sound.play('whoosh');
      move(car, ['none', 'skewX(-12deg)', 'skewX(8deg)', 'none'], 480, 3);
      break;
    }
    case 'pont':
    case 'bac': {
      el.classList.add('vo-sea');
      const bridge = kind === 'pont';
      const boat = boats[v.variant % boats.length];
      show(
        bridge
          ? boat
          : `<svg viewBox="0 0 300 94">
        ${path('M6 4 H294 L263 74 Q150 103 37 74 Z', c('blue'))}
        ${rect(4, 4, 292, 16, 6, c('cream'))}
        ${[74, 150, 226].map((x) => circle(x, 47, 14, c('glass'), THIN)).join('')}
      </svg>`,
        '🐬',
      );
      const ramp = h('div', 'vo-ramp');
      const pier = part(el, 'vo-pier', '');
      el.append(ramp);
      await approach();
      if (ctx.over) return;
      if (bridge) {
        move(prop, across, 3000);
        void ctx.voice.say('Le bateau passe sous le pont !');
        await wait(3000);
        extra.innerHTML = trafficLight(false);
        extra.classList.add('vo-control');
        await askOne('Appuie pour baisser le pont !', '🔴');
        extra.innerHTML = trafficLight(true);
        move(ramp, ['rotate(-40deg)', 'none'], 1000);
        await wait(1050);
        car.classList.add('is-rolling');
        move(car, ['none', 'translateX(28vw)', 'translateX(58vw)'], 2450);
        await wait(2450);
        car.classList.remove('is-rolling');
      } else {
        await askOne('Monte sur le bateau !', '⛴️');
        move(ramp, ['rotate(-40deg)', 'none']);
        await wait(850);
        const aboard = 'translateX(39vw) scale(.74)';
        car.classList.add('is-rolling');
        move(car, ['none', aboard], 1200);
        await wait(1200);
        if (ctx.over) return;
        car.classList.remove('is-rolling');
        // La caméra accompagne le bac. Les deux quais défilent et le train
        // de roues ne quitte le pont du bateau qu'une fois à quai.
        move(ramp, ['none', 'rotate(-40deg)'], 680);
        await wait(700);
        ramp.remove();
        const dock = part(el, 'vo-dock', '');
        const sail = 3200;
        move(pier, ['none', 'translateX(-44vw)', 'translateX(-64vw)'], sail);
        move(el.querySelector('.vo-backdrop')!, ['none', 'translateX(-20vw)'], sail);
        move(extra, ['translate(-190%,160%)', 'translate(-90%,30%)', 'translate(15%,160%)'], sail / 2, 2);
        move(dock, ['translateX(65vw)', 'translateX(42vw)', 'none'], sail);
        move(prop, ['none', 'translateX(-19vw)'], sail);
        const landed = 'translateX(20vw) scale(.74)';
        move(car, [aboard, landed], sail);
        await wait(sail + 40);
        if (ctx.over) return;
        car.classList.add('is-rolling');
        move(car, [landed, 'translateX(54vw)'], 1400);
        await wait(1430);
        car.classList.remove('is-rolling');
      }
      break;
    }
    case 'roue': {
      show('👩‍🔧', '🛞');
      await approach();
      if (ctx.over) return;
      const jack = part(el, 'vo-jack', '');
      move(jack, ['scaleY(0)', 'scaleY(1)'], 1090);
      move(car, ['rotate(-9deg)', ...lift], 1200);
      await wait(1220);
      const n = await askOne('Choisis une roue !', '🛞', '🌈', '🚜');
      v.log.wheel = [0, 2, 1][n];
      if (!ctx.over) ctx.store.write(v.log);
      extra.textContent = ['🛞', '🌈', '🚜'][n];
      move(extra, ['none', 'translate(-180%,100%) rotate(360deg) scale(.5)']);
      await wait(850);
      car.innerHTML = preview(v.log);
      move(car, lift.slice().reverse());
      move(jack, ['scaleY(1)', 'scaleY(0)']);
      break;
    }
  }
  if (ctx.over) return;
  el.dataset.beat = 'reward';
  sound.play('bravo');
  if (!sailing) delight(el, car, false);
  await wait(sailing ? 720 : 1900);
  await camera.leave(el, car, kind === 'roue' ? 0 : undefined);
}

const trafficLight = (green: boolean) =>
  P.svg(
    rect(70, 4, 60, 172, 18, c('tyre')) +
      circle(100, 47, 19, c(green ? 'tyre-light' : 'car')) +
      circle(100, 127, 19, c(green ? 'grass' : 'tyre-light')),
  );

export async function mission(ctx: GameContext, host: HTMLElement, v: Voyage, n: number, camera: StopMotion) {
  const id = v.log.car;
  const { el, car, prop, extra } = stage(host, v, id);
  el.dataset.world = v.route[n];
  el.dataset.step = String(n);
  const [, name] = riders[n];
  const act = (line: string, at: HTMLElement = prop) => ask(ctx, el, line, [''], undefined, at);
  const joy = (actor = prop) => delight(el, actor);
  const sound = ctx.sound;
  car.innerHTML = preview(v.log, n);
  prop.innerHTML = P.friend(n);
  const tree = inline(SCENERY.arbre);
  const rescue = [P.friend(1), P.flower, P.ball][n];
  const delivery = id === 'colis';
  const list = delivery ? parcels : flavours;
  const target = (n + v.variant) % 3;
  const gifts = list.map((_, i) => (delivery ? P.parcel(i) : P.cone(i)));
  const carried = () => {
    car.innerHTML = preview(v.log, n + 1);
  };
  let trailer: HTMLElement | undefined;
  switch (id) {
    case 'tracteur': {
      prop.innerHTML = n === 2 ? P.cow : P.hay;
      trailer = part(
        car,
        'vo-trailer',
        P.svg(
          rect(2, 94, 186, 60, 8, c('trunk')) +
            line('M16 111h159 M16 135h159', c('fur-bear'), 10) +
            circle(60, 163, 27, c('tyre'), THIN) +
            circle(60, 163, 13, c('yellow')) +
            rect(184, 130, 44, 12, 4, c('metal'), THIN),
          230,
          200,
        ),
      );
      for (let j = 0; j < n; j++) part(trailer, 'vo-bale', P.hay);
      break;
    }
    case 'bus':
      extra.innerHTML = P.busStop;
      break;
    case 'feu':
      prop.innerHTML = tree;
      extra.innerHTML = rescue;
      if (n === 1) extra.classList.add('is-thirsty');
      break;
    case 'colis':
    case 'glace':
      el.classList.add('vo-delivery');
      extra.innerHTML = list[target][0];
      extra.setAttribute('aria-label', list[target][1]);
      if (delivery) prop.innerHTML = inline([SCENERY.maison1, SCENERY.tour2, SCENERY.maison2][target]);
      break;
    case 'depanneuse':
      prop.innerHTML = profile({ ...v.log, car: 'jeep', paint: 1 }, 0, false);
      break;
    case 'secours':
      extra.innerHTML = P.svg(rect(25, 70, 150, 62, 20, c('line')) + line('M100 78v46 M77 101h46', c('car'), 16));
      break;
    case 'police':
      el.classList.add('vo-zebra');
      extra.innerHTML = trafficLight(false);
      break;
    case 'pelle':
      prop.innerHTML = P.rock;
      break;
  }
  await camera.enter(el, car);
  if (ctx.over) return;
  switch (id) {
    case 'tracteur': {
      if (n < 2) {
        await act(n === 0 ? 'La vache a faim ! Charge une botte de foin pour elle.' : 'Encore une botte de foin pour la vache !');
        if (ctx.over) return;
        sound.play('jump');
        prop.style.opacity = '0';
        await transfer(el, P.hay, prop, trailer!, { tx: 0.24 + 0.38 * n, ty: 0.34, scale: 0.84, arc: 0.32, ms: 1380, spin: 360 });
        const bale = part(trailer!, 'vo-bale', P.hay);
        move(trailer!, ['none', 'translateY(9%)', 'translateY(-3%)', 'none'], 580);
        joy(bale);
        void ctx.voice.say(n === 0 ? 'Une botte de foin !' : 'Deux bottes ! En route pour la ferme !');
      } else {
        sound.animal('vache');
        await act('La vache a faim. Touche le foin dans la remorque !', trailer);
        for (const bale of trailer!.querySelectorAll('.vo-bale')) {
          if (ctx.over) return;
          bale.classList.add('is-empty');
          sound.play('jump');
          await transfer(el, P.hay, bale, prop, { tx: 0.28, ty: 0.59, scale: 0.33, arc: 0.31, ms: 1140 });
          prop.classList.add('is-eating');
          sound.play('pop');
          await wait(920);
          prop.classList.remove('is-eating');
        }
        if (ctx.over) return;
        joy();
        sound.animal('vache');
        void ctx.voice.say('Merci, petit dragon !');
      }
      break;
    }
    case 'bus': {
      move(prop, bounce, 630);
      await act('Voilà ' + name + ' ! Touche la porte du bus pour ouvrir.', car);
      if (ctx.over) return;
      sound.play('whoosh');
      const door = part(car, 'vo-open-door', '');
      move(door, ['scaleX(.05)', 'scaleX(1)'], 490);
      await wait(530);
      const start = center(prop),
        end = center(door);
      const dx = end.x - start.x,
        dy = end.y - start.y;
      move(
        prop,
        Array.from(
          { length: 11 },
          (_, i) => `translate(${(dx * i) / 10}px,${(dy * i) / 10 - (i % 2 ? 18 : 0)}px) scale(${1 - i * 0.065})`,
        ),
        1680,
      );
      await wait(1650);
      prop.style.opacity = '0';
      carried();
      joy(car);
      void ctx.voice.say('Bienvenue dans le bus !');
      break;
    }
    case 'feu': {
      await act(
        [
          'Le chat est coincé ! Déplie la grande échelle.',
          'L’arbre a soif ! Touche le camion pour l’arroser.',
          'Peux-tu récupérer le ballon dans l’arbre ?',
        ][n],
        n === 1 ? car : extra,
      );
      if (ctx.over) return;
      if (n === 1) {
        const stream = part(
          el,
          'vo-water-jet',
          P.svg(line('M5 138 Q140 -92 312 153', c('water'), 14) + line('M7 134 Q140 -96 310 149', c('glass'), 5), 322, 166),
        );
        move(stream, ['scaleX(.04)', 'scaleX(1)', 'scaleX(1) scaleY(.85)', 'scaleX(1)', 'scaleX(.01)'], 2300);
        sound.play('whoosh');
        await wait(1650);
        extra.classList.remove('is-thirsty');
        reveal(extra);
        joy(extra);
      } else {
        const rail = part(el, 'vo-rescue-ladder', P.ladder);
        move(rail, ['rotate(68deg) scaleY(.08)', 'rotate(39deg) scaleY(1)'], 1280);
        await wait(1300);
        extra.style.visibility = 'hidden';
        await transfer(el, rescue, extra, car, { tx: 0.88, ty: 0.7, scale: 0.9, arc: n === 0 ? 0 : 0.18, ms: 1360 });
        extra.style.visibility = 'visible';
        extra.classList.add('is-safe');
        joy(extra);
        move(rail, ['rotate(39deg)', 'rotate(68deg) scaleY(.01)']);
      }
      break;
    }
    case 'colis':
    case 'glace': {
      await ask(
        ctx,
        el,
        delivery ? 'Trouve le colis ' + list[target][1] : 'Une glace au parfum ' + list[target][1],
        gifts,
        target,
        undefined,
        list.map((x) => x[1]),
      );
      if (ctx.over) return;
      sound.play('whoosh');
      await transfer(el, gifts[target], car, prop, { tx: 0.55, ty: 0.7, arc: 0.22 });
      if (delivery) {
        const guest = part(el, 'vo-guest', P.friend(n));
        reveal(guest);
        joy(guest);
      } else {
        move(prop, bounce);
        joy();
      }
      extra.innerHTML = gifts[target];
      reveal(extra);
      break;
    }
    case 'depanneuse': {
      const cable = part(el, 'vo-cable', '');
      if (!n) cable.style.opacity = '0';
      await act(['Accroche la voiture en panne.', 'Conduis la voiture au garage.', 'Répare la roue !'][n]);
      if (ctx.over) return;
      if (n === 0) {
        cable.style.opacity = '1';
        move(cable, ['scaleX(.03)', 'scaleX(1)'], 850);
        await wait(850);
        sound.play('pop');
        move(prop, ['none', 'rotate(6deg) translateY(-7%)']);
      } else if (n === 1) {
        move(car, ['none', 'translateX(-22%)'], 1500);
        move(prop, ['none', 'translateX(-22%)'], 1500);
        move(cable, ['none', 'translateX(-6vw)'], 1500);
      } else {
        cable.remove();
        extra.textContent = '🔧';
        move(
          extra,
          ['translateY(160%) rotate(-36deg)', 'translateY(160%) rotate(35deg)', 'translateY(160%) rotate(-36deg)'],
          520,
          3,
        );
        await wait(1590);
        extra.replaceChildren();
        joy();
        move(prop, ['none', 'translateX(190%)'], 1850);
      }
      break;
    }
    case 'secours':
      await act('Soigne ' + name + ' !');
      extra.style.opacity = '0';
      await transfer(el, '🩺', car, prop, { scale: 0.64, ms: 1280 });
      move(prop, bounce, 870, 2);
      joy();
      break;
    case 'police':
      await act('Aide ' + name + ' à traverser. Passe au vert !', extra);
      extra.innerHTML = trafficLight(true);
      move(prop, ['none', 'translate(-50%,15%)', 'translate(-95%,31%)', 'translate(-133%,53%) scale(1.12)'], 2300);
      await wait(2050);
      joy();
      break;
    case 'pelle':
      await act('Actionne la pelle pour dégager le rocher !', car);
      car.classList.add('is-rolling');
      move(car, ['none', 'translateX(62%)', 'translateX(62%)', 'none'], 2930);
      await wait(900);
      sound.play('whoosh');
      move(prop, ['none', 'translate(40%,-55%) rotate(80deg)', 'translate(160%,25%) rotate(210deg)'], 1430);
      await wait(1800);
      car.classList.remove('is-rolling');
      joy(car);
      break;
  }
  if (ctx.over) return;
  el.dataset.beat = 'reward';
  sound.play('bravo');
  await wait(1870);
  await camera.leave(el, car, ['tracteur', 'depanneuse', 'bus'].includes(id) ? n + 1 : undefined);
}

export async function finale(ctx: GameContext, host: HTMLElement, id: Visit, v: Voyage, walkIn: WalkIn) {
  const [, , world, line, choices, result] = visits[id];
  const side = (n: number) =>
    world === 'ville'
      ? [SCENERY.arbre, SCENERY.tour2][n]
      : scenery(world, id === 'plage' ? [2, 0][n] : id === 'aquarium' ? [0, 1][n] : [0, 2][n]);
  const { el, prop, car, extra } = stage(host, v, id, inline(side(0)) + inline(PLACES[id].art) + inline(side(1)));
  el.dataset.world = world;
  el.classList.add('vo-scene');
  const dragon = new Dragon('vo-child');
  dragon.setMouth('grin');
  car.replaceChildren(dragon.el);
  car.classList.add('vo-family');
  const family = [dragon];
  const art = (svg: string) => `<svg viewBox="0 0 200 184">${svg}</svg>`;
  const sand = art(
    rect(12, 75, 176, 93, 6, c('yellow')) +
      [16, 76, 136].map((x) => rect(x, 42, 48, 54, 4, c('yellow'))).join('') +
      path('M76 168 V136 Q100 91 124 136 V168Z', c('trunk')) +
      path('M100 42 V6 L142 21 L100 32Z', c('car')),
  );
  const dough = art(circle(100, 92, 86, c('yellow'), THIN) + circle(100, 92, 73, c('cream'), THIN));
  try {
    const initial: Partial<Record<Visit, string>> = {
      jurassique: art(details['🥚']),
      plage: '🪣',
      ferme: P.cow,
      camping: P.tent,
      noel: '🧸',
      maison: '',
      chateau: P.friend(0),
      anniversaire: P.cake,
      pizza: dough,
      espace: P.rocket,
      aeroport: P.plane,
      gare: P.locomotive,
      stade: P.goal,
      zoo: P.giraffe,
      aquarium: P.fish,
      fete: P.wheelRide,
      caserne: profile({ ...v.log, car: 'feu', paint: -1 }, 0, false),
    };
    prop.innerHTML = initial[id] ?? result;
    if (id === 'camping') prop.style.transform = 'scaleY(.21)';
    if (id === 'caserne') part(prop, 'vo-extension', P.ladder);
    if (id === 'stade') {
      extra.innerHTML = P.ball;
      extra.classList.add('vo-at-foot');
    }
    if (id === 'maison') {
      prop.classList.add('vo-parents');
      for (let i = 0; i < 2; i++) {
        const adult = new Dragon('vo-parent');
        adult.setMouth('grin');
        family.push(adult);
        prop.append(adult.el);
      }
    }
    el.dataset.beat = 'approach';
    await walkIn(el, dragon);
    if (ctx.over) return;
    el.dataset.beat = 'waiting';
    const rounds = id === 'pizza' ? 3 : id === 'plage' ? 2 : 1;
    const icons = id === 'jurassique' ? choices.map(() => art(details['🥚'])) : choices;
    for (let i = 0; i < rounds; i++) {
      const n = await ask(
        ctx,
        el,
        line + ' !',
        icons,
        undefined,
        choices.length === 1 ? (id === 'stade' ? extra : prop) : undefined,
      );
      if (ctx.over) return;
      const item = choices[n];
      ctx.sound.play('jump');
      move(car, ['none', 'rotate(8deg)', 'none'], 740);
      const give = (drawing: string, tx = 0.5, ty = 0.5) =>
        transfer(el, drawing, car, prop, { fx: 0.84, fy: 0.48, tx, ty, scale: 0.64 });
      switch (id) {
        case 'espace':
        case 'aeroport': {
          const rocket = id === 'espace';
          if (rocket) part(prop, 'vo-exhaust', '🔥');
          ctx.sound.tone(80, 2, 'triangle', 0.08, 490);
          move(
            prop,
            rocket
              ? ['none', 'translateY(-3%) rotate(2deg)', 'translateY(-30%)', 'translateY(-240%) scale(.48)']
              : [
                  'none',
                  'translateX(26%) rotate(-12deg)',
                  'translate(80%,-52%) rotate(-26deg)',
                  'translate(245%,-198%) scale(.45)',
                ],
            2600,
          );
          await wait(1600);
          break;
        }
        case 'gare':
          ctx.sound.tone(750, 0.7, 'sine', 0.1);
          for (let k = 0; k < 4; k++) {
            const puff = part(prop, 'vo-puff', '');
            move(puff, ['scale(.2)', 'translate(70%,-180%) scale(1.3)', 'translate(150%,-300%) scale(0)'], 1250);
            await wait(190);
            if (ctx.over) return;
          }
          move(prop, ['none', 'translateX(-22%)', 'translateX(-390%)'], 2300);
          await wait(1400);
          break;
        case 'fete':
          move(prop.querySelector('.vo-spokes')!, ['rotate(0deg)', 'rotate(360deg)'], 3900);
          await wait(2250);
          break;
        case 'caserne':
          move(
            prop.querySelector('.vo-extension')!,
            ['rotate(90deg) scaleY(.5)', 'rotate(35deg) scaleY(.64)', 'rotate(34deg)'],
            1850,
          );
          await wait(1650);
          delight(el, prop);
          break;
        case 'maison':
          move(car, ['none', 'translate(102%,-16%)', 'translateX(201%)'], 1350);
          await wait(1280);
          move(prop, ['none', 'scale(.89)', 'none'], 1100);
          extra.innerHTML = P.heart;
          reveal(extra);
          delight(el, car);
          break;
        case 'anniversaire':
          await give('💨', 0.27, 0.14);
          prop.classList.add('is-blown');
          delight(el, prop, false);
          break;
        case 'stade':
          extra.style.visibility = 'hidden';
          await transfer(el, P.ball, extra, prop, { fx: 0.5, fy: 0.5, ty: 0.65, spin: 450, scale: 0.5 });
          part(prop, 'vo-goal-ball', P.ball);
          move(prop, ['none', 'scaleX(1.13)', 'none'], 500);
          delight(el, prop, false);
          break;
        case 'chateau':
          await give(item, 0.5, 0.08);
          extra.textContent = item;
          extra.style.top = '37%';
          move(prop, bounce);
          break;
        case 'zoo':
        case 'ferme':
        case 'aquarium': {
          const farm = id === 'ferme';
          await give(farm ? P.hay : item, 0.2, farm ? 0.57 : 0.59);
          if (ctx.over) return;
          if (farm) {
            ctx.sound.animal('vache');
            prop.classList.add('is-eating');
          } else
            move(
              prop,
              id === 'zoo'
                ? ['none', 'rotate(-14deg)', 'none']
                : ['none', 'translate(-22%,8%) rotate(-8deg)', 'translate(13%,-10%)', 'none'],
              1560,
            );
          await wait(650);
          delight(el, prop);
          break;
        }
        case 'pizza': {
          const [x, y] = [
            [35, 38],
            [65, 38],
            [50, 66],
          ][i];
          await give(item, x / 100, y / 100);
          const topping = h('span', '', item);
          topping.style.left = x + '%';
          topping.style.top = y + '%';
          prop.append(topping);
          reveal(topping);
          break;
        }
        case 'plage':
          await give(item);
          prop.innerHTML = sand;
          prop.style.scale = i === 0 ? '.6' : '1';
          move(prop, ['scale(.3)', ...bounce]);
          break;
        case 'jurassique':
          move(prop, ['none', 'rotate(11deg)', 'rotate(-11deg)', 'none'], 440, 2);
          await wait(890);
          prop.innerHTML = [art(details['🦕']), '🦖', '🐣'][n];
          move(prop, ['scale(.2)', ...bounce]);
          delight(el, prop);
          break;
        case 'camping':
          move(prop, ['scaleY(.21)', 'scaleY(.6)', 'scaleY(1.12)', 'none'], 1450);
          await wait(900);
          delight(el, prop, false);
          break;
        case 'noel':
          await give(item);
          prop.innerHTML = P.parcel(n);
          reveal(prop);
          delight(el, prop, false);
          break;
      }
      await wait(1050);
    }
    if (ctx.over) return;
    ctx.sound.play('bravo');
    void ctx.voice.say('Bravo !');
    if (id !== 'maison') move(car, bounce, 550, 2);
    await wait(2100);
  } finally {
    void wait(3000).then(() => family.forEach((d) => d.destroy()));
  }
}
