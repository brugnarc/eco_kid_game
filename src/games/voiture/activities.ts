import type { GameContext } from '../../core/types';
import { dur, wait } from '../../core/time';
import { Dragon } from '../../mascot/dragon';
import { scenery } from './drawings';
import { details } from './landscape';
import { h, onTap } from '../../ui/tap';
import { boats, flavours, parcels, riders, trains, visits, type Visit } from '../../content/voiture';
import { button, preview } from './garage';
import { PLACES, SCENERY, VEHICLES, inline, c, rect, path, circle, THIN } from './art';
import { collect, type Voyage } from './voyage';

export function move(el: Element, transforms: string[], ms = 850, repeat = 1) {
  return el.animate(
    transforms.map((transform) => ({ transform })),
    { duration: dur(ms), easing: 'ease-in-out', iterations: repeat, fill: 'forwards' },
  );
}

// Une poignée de grandes cibles. Le même geste peut être rejoué par l'aide automatique.
export async function ask(ctx: GameContext, host: HTMLElement, line: string, choices: readonly string[], valid?: number) {
  if (ctx.over) return valid ?? 0;
  ctx.setPrompt(line);
  void ctx.voice.say(line);
  const bar = h('div', 'vo-ask');
  host.append(bar);
  return new Promise<number>((resolve) => {
    let errors = 0;
    const direct: Array<() => void> = [];
    if (choices.length === 1) {
      for (const node of host.querySelectorAll<HTMLElement>('.vo-player, .vo-prop, .vo-extra')) {
        direct.push(onTap(node, () => pick(0)));
      }
    }
    const hint = () => bar.children[valid ?? 0]?.classList.add('is-hint');
    const timer = setTimeout(hint, dur(5000));
    const auto = setTimeout(() => pick(valid ?? 0), dur(15000));
    function pick(i: number) {
      if (!ctx.over && valid !== undefined && i !== valid) {
        if (++errors >= 2) hint();
        move(bar.children[i], ['none', 'scale(.92)', 'none'], 300);
        void ctx.voice.say(line);
        return;
      }
      direct.forEach((fn) => fn());
      clearTimeout(timer);
      clearTimeout(auto);
      bar.remove();
      if (!ctx.over) ctx.sound.play('pop');
      resolve(i);
    }
    choices.forEach((icon, i) => {
      const b = button(icon, line + ' ' + (i + 1), () => pick(i));
      b.dataset.option = String(i);
      bar.append(b);
    });
  });
}

function stage(host: HTMLElement, v: Voyage, id: string, back = '') {
  const el = h('div', 'vo-stop');
  el.dataset.activity = id;
  const background = h('div', 'vo-backdrop', back || inline(SCENERY.arbre) + inline(SCENERY.maison1) + inline(SCENERY.sapin));
  const car = h('div', 'vo-player', preview(v.log));
  const prop = h('div', 'vo-prop');
  const extra = h('div', 'vo-extra');
  el.append(background, car, prop, extra);
  host.append(el);
  return { el, car, prop, extra };
}
const bounce = ['none', 'translateY(-22%) rotate(6deg)', 'none'];
const lift = ['none', 'translateY(-38%)'];
const fly = ['none', 'translate(30%,-30%)', 'translate(145%,-220%)'];
const across = ['translateX(190%)', 'translateX(-430%)'];

export async function crossing(ctx: GameContext, host: HTMLElement, v: Voyage, kind = v.stop) {
  const { el, car, prop, extra } = stage(host, v, kind);
  collect(ctx, v.log, kind);
  const askOne = (line: string, ...icons: string[]) => ask(ctx, el, line, icons);
  const sound = ctx.sound;
  const show = (a: string, b = '') => {
    prop.innerHTML = a;
    extra.innerHTML = b;
  };
  const pass = () => move(car, ['none', 'translateX(350%)'], 1500);
  switch (kind) {
    case 'feuVert':
      show('🚦', '🔴');
      void ctx.voice.say('Rouge, on attend !');
      await wait(2300);
      if (ctx.over) return;
      show('🚦', '🟢');
      await askOne('Vert ! Touche la voiture !', '🚗');
      pass();
      break;
    case 'train': {
      show('🚧', '🚧');
      extra.classList.add('vo-barrier');
      for (let i = 0; i < 5; i++) sound.tone(830, 0.25, 'sine', 0.09, 0, i * 0.53);
      void ctx.voice.say('Attention, le train !');
      const engine = v.variant === 2 ? '💨🚂' : '🚂';
      const train = h('div', 'vo-train', engine + `<span>${trains[v.variant].repeat(4)}</span>`);
      el.append(train);
      move(train, ['translateX(110%)', 'translateX(-125%)'], 4200);
      await wait(4200);
      if (ctx.over) return;
      move(extra, ['none', 'rotate(-80deg)']);
      move(prop, lift);
      await askOne('Le train est passé, on repart !', '🚗');
      pass();
      break;
    }
    case 'plein': {
      show('⛽', '⛽');
      const hose = h(
        'div',
        'vo-hose',
        '<svg viewBox="0 0 400 130"><path d="M383 22 C418 169 56 121 34 60" fill="none" stroke="var(--road-tyre)" stroke-width="12"/><path d="M10 55 L55 74" stroke="var(--road-car)" stroke-width="25"/></svg>',
      );
      const tank = h('div', 'vo-tank', '<i></i>');
      el.append(tank);
      await askOne('Touche la pompe pour faire le plein !', '⛽');
      if (ctx.over) return;
      el.append(hose);
      extra.textContent = '💧';
      move(extra, ['none', 'translate(-150%,80%) scale(.55)', 'none'], 2500);
      move(tank.firstElementChild!, ['scaleX(0)', 'scaleX(1)'], 2300);
      sound.tone(160, 2, 'triangle', 0.1, 600);
      await wait(1400);
      break;
    }
    case 'lavage': {
      car.insertAdjacentHTML('beforeend', '<b>🟤🟤🟤</b>');
      show('🚿', '🧽');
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
      show(bridge ? boat : '⛴️', '🐬');
      const ramp = h('div', 'vo-ramp');
      el.append(ramp);
      if (bridge) {
        move(prop, across, 3000);
        void ctx.voice.say('Le bateau passe sous le pont !');
        await wait(3000);
        await askOne('Appuie pour baisser le pont !', '🔴');
        move(ramp, ['rotate(-52deg)', 'none'], 1000);
        await wait(1050);
        pass();
      } else {
        await askOne('Monte sur le bateau !', '⛴️');
        move(ramp, ['rotate(-52deg)', 'none']);
        move(car, ['none', 'translate(119%,-33%) scale(.65)'], 1200);
        await wait(1200);
        ramp.remove();
        move(extra, ['translate(-190%,160%)', 'translate(-90%,30%)', 'translate(15%,160%)'], 1200, 2);
        move(prop, ['none', 'translateX(95%)'], 2400);
        move(car, ['translate(119%,-33%) scale(.65)', 'translate(220%,-33%) scale(.65)'], 2400);
        await wait(1200);
      }
      break;
    }
    case 'roue': {
      show('👩‍🔧', '🛞');
      move(car, ['rotate(-9deg)', ...lift], 1200);
      const n = await askOne('Choisis une roue !', '🛞', '🌈', '🚜');
      v.log.wheel = [0, 2, 1][n];
      if (!ctx.over) ctx.store.write(v.log);
      extra.textContent = ['🛞', '🌈', '🚜'][n];
      move(extra, ['none', 'translate(-180%,100%) rotate(360deg) scale(.5)']);
      await wait(850);
      car.innerHTML = preview(v.log);
      move(car, lift.slice().reverse());
      break;
    }
    case 'chantier': {
      show('🚧', '👷');
      el.insertAdjacentHTML('beforeend', '<div class="vo-cones">' + '<i></i>'.repeat(3) + '</div>');
      const side = await askOne('Contourne les travaux !', '↖️', '↗️');
      move(car, ['none', `translate(82%,${side ? 56 : -60}%)`, 'translateX(245%)'], 1600);
      break;
    }
    case 'essuie': {
      show('🌧️', '💧');
      const drops = h('div', 'vo-drops', '💧　💧　'.repeat(16));
      el.append(drops);
      await askOne('Il pleut ! Mets les essuie-glaces !', '💦');
      const wiper = h('div', 'vo-wiper');
      el.append(wiper);
      move(wiper, ['rotate(-64deg)', 'rotate(64deg)', 'rotate(-64deg)'], 1050, 2);
      drops.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur(1450), fill: 'forwards' });
      break;
    }
    case 'parking': {
      show('🅿️');
      prop.style.top = '30%';
      const occupied = v.variant % 3;
      const slots = ['⬜', '⬜', '⬜'];
      slots[occupied] = '🚙';
      const free = (occupied + 1) % 3;
      slots[(occupied + 2) % 3] = '🚕';
      const spaces = h('div', 'vo-spaces', slots.map((icon, j) => `<span>${j === free ? '' : icon}</span>`).join(''));
      el.append(spaces);
      const n = await ask(ctx, el, 'Trouve la place libre !', slots, free);
      move(car, ['none', `translate(${n * 120}%, -17vh) scale(.8)`], 1400);
      break;
    }
  }
  if (!ctx.over) sound.play('bravo');
  await wait(1600);
  el.remove();
}

export async function mission(ctx: GameContext, host: HTMLElement, v: Voyage, n: number) {
  const id = v.log.car;
  const { el, car, prop, extra } = stage(host, v, id);
  const [friend, name] = riders[n];
  const act = (line: string, icon: string) => ask(ctx, el, line, [icon]);
  car.innerHTML = preview(v.log, n);
  prop.textContent = friend;
  switch (id) {
    case 'bus':
      extra.textContent = '🚏';
      await act('Ouvre la porte pour ' + name + ' !', '🚪');
      car.insertAdjacentHTML('beforeend', '<b>🚪</b>');
      move(car.lastElementChild!, ['none', 'scaleX(.1)']);
      move(prop, ['none', 'translate(-143%,10%) scale(.22)']);
      await wait(880);
      car.innerHTML = preview(v.log, n + 1);
      prop.replaceChildren();
      break;
    case 'feu':
      prop.textContent = '🌳';
      extra.textContent = ['🐱', '🥀', '⚽'][n];
      await act(['Aide le chat à descendre', 'Arrose l’arbre', 'Récupère le ballon'][n], n === 1 ? '💦' : '🪜');
      prop.textContent = n === 1 ? '🌳' : '🪜';
      move(prop, lift);
      if (n === 1) extra.textContent = '🌻';
      move(extra, ['none', 'translate(-100%,110%)']);
      break;
    case 'colis':
    case 'glace': {
      const delivery = id === 'colis';
      const list = delivery ? parcels : flavours;
      const target = (n + v.variant) % 3;
      el.classList.add('vo-delivery');
      extra.textContent = list[target][0];
      if (delivery) prop.innerHTML = inline([SCENERY.maison1, SCENERY.tour2, SCENERY.maison2][target]);
      await ask(
        ctx,
        el,
        delivery ? 'Trouve le colis ' + list[target][1] : 'Une glace au parfum ' + list[target][1],
        list.map((x) => x[0] + (delivery ? '📦' : '🍦')),
        target,
      );
      extra.textContent = delivery ? '🎁' : '🍦';
      prop.textContent = friend;
      move(extra, bounce);
      break;
    }
    case 'depanneuse':
      prop.innerHTML = inline(VEHICLES.auto1);
      await act(['Accroche la voiture', 'Emmène-la au garage', 'Répare la voiture'][n], ['🪝', '🏠', '🔧'][n]);
      extra.textContent = ['🪝', '🏠', '✨'][n];
      move(prop, n === 0 ? ['none', 'translateX(-80%)'] : bounce);
      break;
    case 'tracteur':
      prop.innerHTML = `<svg viewBox="0 0 200 184">${details[n === 2 ? '🐄' : '🌾']}</svg>`;
      await act(n === 2 ? 'Donne le foin à la vache' : 'Ramasse le foin', '🌾');
      extra.textContent = '🌾';
      move(extra, n === 2 ? bounce : ['none', 'translate(-190%,110%)']);
      break;
    case 'secours':
      extra.textContent = '🤒';
      await act('Soigne ' + name, '🩺');
      extra.textContent = '💗';
      move(prop, bounce);
      break;
    case 'police':
      extra.textContent = '🚦';
      await act('Aide ' + name + ' à traverser', '🟢');
      move(prop, across, 1600);
      break;
    case 'pelle':
      prop.textContent = '🪨';
      await act('Enlève le rocher !', '🚜');
      move(prop, fly);
      break;
  }
  if (!ctx.over) ctx.sound.play('bravo');
  await wait(1500);
  el.remove();
}

export async function finale(ctx: GameContext, host: HTMLElement, id: Visit, v: Voyage) {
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
  const toppings: string[] = [];
  try {
    const initial: Partial<Record<Visit, string>> = {
      jurassique: art(details['🥚']),
      plage: '🪣',
      ferme: art(details['🐄']),
      camping: '🪵',
      noel: '🧸',
      maison: '',
      chateau: '🙂',
      anniversaire: '🎂',
      pizza: dough,
    };
    prop.innerHTML = initial[id] ?? result;
    if (id === 'maison') {
      prop.classList.add('vo-parents');
      for (let i = 0; i < 2; i++) {
        const adult = new Dragon('vo-parent');
        adult.setMouth('grin');
        family.push(adult);
        prop.append(adult.el);
      }
    }
    if (id === 'anniversaire') extra.textContent = '🕯️🕯️🕯️';
    const rounds = id === 'pizza' ? 3 : id === 'plage' ? 2 : 1;
    for (let i = 0; i < rounds; i++) {
      const n = await ask(ctx, el, line + ' !', choices);
      if (ctx.over) return;
      const item = choices[n];
      ctx.sound.play('jump');
      switch (id) {
        case 'espace':
        case 'aeroport':
          move(prop, fly, 2300);
          break;
        case 'gare':
          ctx.sound.tone(750, 0.7, 'sine', 0.1);
          move(prop, ['none', 'translateX(-380%)'], 2200);
          break;
        case 'fete':
          move(prop, ['none', 'rotate(360deg)'], 3000);
          break;
        case 'caserne':
          extra.textContent = item;
          move(extra, ['translateY(100%) scale(.5)', 'translateY(-15%) scale(1.45)']);
          break;
        case 'maison':
          move(car, ['none', 'translateX(109%)']);
          extra.textContent = result;
          move(extra, bounce);
          break;
        case 'anniversaire':
          extra.textContent = '💨';
          move(extra, fly);
          prop.textContent = '🍰';
          break;
        case 'stade':
          extra.textContent = item;
          move(extra, ['translate(-205%,125%)', 'translate(-75%,-18%)', 'translate(0,100%) scale(.6)'], 1300);
          break;
        case 'chateau':
          extra.textContent = item;
          move(extra, ['translate(-130%,60%)', 'translateY(13%)']);
          break;
        case 'zoo':
        case 'ferme':
        case 'aquarium':
          extra.textContent = item;
          move(extra, ['translate(-180%,95%)', 'translateY(80%) scale(.1)']);
          move(prop, bounce, 1200);
          break;
        case 'pizza': {
          toppings.push(item);
          prop.innerHTML = dough + `<span>${toppings.join('')}</span>`;
          move(prop, bounce);
          break;
        }
        case 'plage':
          prop.innerHTML = sand;
          prop.style.scale = i === 0 ? '.6' : '1';
          extra.textContent = item;
          move(prop, ['scale(.3)', ...bounce]);
          break;
        case 'jurassique':
          prop.innerHTML = [art(details['🦕']), '🦖', '🐣'][n];
          move(prop, ['scale(.2)', ...bounce]);
          break;
        default:
          prop.textContent = i === rounds - 1 ? result : item;
          move(prop, ['scale(.35)', ...bounce]);
          break;
      }
      await wait(1000);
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
