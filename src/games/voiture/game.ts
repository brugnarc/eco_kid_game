// La voiture du dragon : l'enfant choisit où emmener le petit dragon, conduit (vue de derrière,
// toucher à gauche ou à droite de la voiture), puis joue à l'arrivée.
//   trip.ts   le trajet tiré au hasard          drive.ts   la conduite, sans dessin
//   art.ts    tous les dessins                  view.ts    la route (canvas)
//   town.ts   la ville où l'on choisit          scenes.ts  les trois arrivées historiques
//   voyage.ts itinéraire et carnet             activities.ts arrêts, métiers et visites

import type { CustomGame, GameContext } from '../../core/types';
import { dur, wait } from '../../core/time';
import { numberWord } from '../../core/voice';
import { h, onTap } from '../../ui/tap';
import { Drive, type Event } from './drive';
import { PLACES, headFront, inline } from './art';
import { playScene } from './scenes';
import { showTown, type Choice } from './town';
import {
  installParking,
  addBay,
  DOCK,
  SECOND_DOCK,
  installJunction,
  RED_TIME,
  JUNCTION,
  makeTrip,
  type Side,
  type SlowKind,
} from './trip';
import { RoadView } from './view';
import { book, cars, visits, type Visit } from '../../content/voiture';
import { branch, collect, configure } from './voyage';
import { ask, crossing, finale, mission } from './activities';
import { disembark, StopMotion, type WalkIn } from './direction';
import { encounters } from './encounters';
import './voiture.css';
import './voyages.css';
import './workshop.css';
import './direction.css';
import { populate } from './wildlife';

const STEP = 1 / 60;
const SLOW_LINES: Record<SlowKind, string> = {
  tracteur: 'Oh, un tracteur ! On le double ?',
  poubelle: 'Le camion-poubelle ! On le double ?',
  bus: 'Un bus ! On le double ?',
};
const TURN_LINES: Record<Side, string> = { left: 'Tourne à gauche !', right: 'Tourne à droite !' };
const HOW = 'Touche à côté de la voiture, et elle change de voie !';
const SHINE = 'Touche la route qui brille !';

const ARROW = '<svg viewBox="0 0 100 100"><path d="M8 50 L52 8 V32 H92 V68 H52 V92 Z"/></svg>';

const game: CustomGame = {
  type: 'custom',
  id: 'voiture',
  title: 'La voiture du dragon',
  icon: '🚗',
  kind: 'fun',
  price: 1,

  start(ctx: GameContext) {
    const wrap = h('div', 'vo-wrap');
    ctx.stage.append(wrap);
    ctx.hideDragon(); // il est dans la voiture
    const stops: (() => void)[] = [];

    void (async () => {
      wrap.dataset.phase = 'town';
      const town = await showTown(wrap, ctx);
      if (!town || ctx.over) return;
      const trip = makeTrip(ctx.rng);
      const voyage = configure(ctx, town.place, town.log);
      populate(trip, voyage);
      if (voyage.fork[0] !== 'lavage' && (voyage.stop === 'feuVert' || voyage.stop === 'train' || voyage.stop === 'chantier'))
        installJunction(trip.legs[2], voyage.stop);
      installParking(trip.legs[3], voyage.stop === 'parking' && voyage.fork[0] !== 'lavage' ? voyage.variant % 3 : 1);
      const service = voyage.fork[0] === 'lavage' || ['plein', 'lavage', 'roue', 'bac', 'pont'].includes(voyage.stop);
      if (service) addBay(trip.legs[2], DOCK);
      if (voyage.job) {
        for (let i = 0; i < 3; i++)
          addBay(
            trip.legs[i],
            i === 2 && (service || voyage.stop === 'essuie' || trip.legs[i].junction || trip.legs[i].works !== undefined) ? SECOND_DOCK : DOCK,
          );
      }
      const walkIn = await ride(town, wrap, ctx, stops, voyage, trip);
      if (ctx.over || !walkIn) return;
      wrap.dataset.phase = 'scene';
      ctx.setPrompt('');
      collect(ctx, town.log, town.place);
      if (town.place in visits) await finale(ctx, wrap, town.place as Visit, voyage, walkIn);
      else await playScene(town.place, wrap, ctx, (stop) => stops.push(stop), walkIn);
      if (!ctx.over) ctx.finish();
    })();

    return () => stops.forEach((stop) => stop());
  },
};

/** La route, du départ au parking de la destination. */
async function ride(
  town: Choice,
  wrap: HTMLElement,
  ctx: GameContext,
  stops: (() => void)[],
  voyage: ReturnType<typeof configure>,
  trip: ReturnType<typeof makeTrip>,
): Promise<WalkIn | undefined> {
  const { place } = town;
  const { voice, sound } = ctx;
  const road = h('div', 'vo-road');
  const canvas = h('canvas', 'vo-canvas');
  const strip = h(
    'div',
    'vo-trip',
    `<span class="vo-trip-line"><i></i></span>${inline(headFront(), 'vo-trip-head')}${inline(PLACES[place].art, 'vo-trip-goal')}`,
  );
  const number = h('div', 'vo-number');
  const arrows = {} as Record<Side, HTMLElement>;
  const line = strip.querySelector<HTMLElement>('.vo-trip-line')!;
  const head = strip.querySelector<SVGSVGElement>('.vo-trip-head')!;
  road.append(canvas, strip, number);
  for (const side of ['left', 'right'] as const) {
    arrows[side] = h('div', `vo-arrow is-${side}`, `${ARROW}<span class="vo-hand">👆</span>`);
    arrows[side].dataset.side = side;
    road.append(arrows[side]);
  }
  wrap.append(road);

  let slows = 0;
  let over!: () => void;
  const arrived = new Promise<void>((r) => (over = r));
  const drive = new Drive(trip, ctx.rng, (e) => happen(e));
  const view = new RoadView(canvas, drive, place, ctx.rng, voyage, (id) => collect(ctx, town.log, id));
  const camera = new StopMotion(ctx, view, road);
  const fun = encounters(ctx, road, voyage, view, drive);

  await Promise.all([view.load(), town.gone]);
  if (ctx.over) return;
  view.frame(0);
  await camera.launch(town.town, town.car);
  if (ctx.over) return;
  wrap.dataset.phase = 'drive';

  const later = (ms: number, fn: () => void) => setTimeout(() => !ctx.over && drive.state !== 'done' && fn(), dur(ms));
  let paused = false;
  let last = performance.now();
  function pause(task: () => Promise<void>) {
    paused = true;
    void task().then(() => {
      if (ctx.over) return;
      ctx.setPrompt(HOW);
      paused = false;
      last = performance.now();
      requestAnimationFrame(tick);
    });
  }
  async function fork() {
    const pair = voyage.fork;
    const i = await ask(
      ctx,
      wrap,
      `Tu préfères ? ${book[pair[0]][1]}, ou ${book[pair[1]][1]} ?`,
      pair.map((id) => book[id][0]),
    );
    if (ctx.over) return;
    const choice = branch(voyage, i);
    const side = i ? 'right' : 'left';
    drive.leg.turn = side;
    await view.changeBranch();
    if (ctx.over) return;
    if (choice === 'tunnel' || choice === 'viaduc') {
      collect(ctx, town.log, choice);
      fun.passage(choice === 'tunnel');
    }
    drive.tap(side);
  }
  let eventLeg = -1,
    jobLeg = -1,
    visited = false;
  let waiting = false;
  const hand = h('div', 'vo-go-hand', '👆');
  function proceed() {
    if (!waiting || !drive.green) return;
    hand.remove();
    waiting = false;
    visited = true;
    delete road.dataset.activity;
    delete road.dataset.signal;
    nextHalt();
    ctx.setPrompt(HOW);
    sound.play('bravo');
  }
  function needsStop() {
    return !visited && drive.i === (voyage.stop === 'parking' ? 3 : 2);
  }
  function nextHalt() {
    const { leg, i } = drive;
    if (needsStop()) {
      const onRoad = leg.junction || leg.works !== undefined || voyage.stop === 'essuie';
      drive.halt = i === 3 ? leg.length - 32 : onRoad ? JUNCTION - 16 : DOCK;
    } else if (voyage.job && i < 3 && jobLeg !== i && leg.bays) {
      drive.halt = leg.bays[leg.bays.length - 1];
    } else drive.halt = Infinity;
  }
  const enter = () => {
    nextHalt();
    const world = voyage.route[drive.i];
    collect(ctx, town.log, world);
    road.dataset.world = world;
    road.classList.toggle('is-snow', world === 'neige');
  };
  enter();
  let maneuver = false;
  async function steer() {
    maneuver = true;
    const { works, parking, lanes } = drive.leg;
    road.dataset.activity = voyage.stop;
    collect(ctx, town.log, voyage.stop);
    // La caméra termine son mouvement avant de placer la cible sur la chaussée.
    await wait(480);
    if (ctx.over) return;
    if (parking !== undefined) {
      await ask(ctx, road, 'Touche la place libre pour te garer !', [''], undefined, () =>
        view.laneTarget(parking, drive.leg.length - 15),
      );
      if (ctx.over) return;
      drive.parkedLane = parking;
    } else {
      const open = works === 0 ? 1 : works === lanes - 1 ? lanes - 2 : 0;
      await ask(ctx, road, 'Contourne les travaux par la voie libre !', [''], undefined, () => view.laneTarget(open, JUNCTION));
      if (ctx.over) return;
      drive.lane = open;
    }
    sound.play('whoosh');
    visited = true;
    nextHalt();
    maneuver = false;
    delete road.dataset.activity;
    ctx.setPrompt(HOW);
  }
  function schedule() {
    const { i, s } = drive;
    if (drive.state !== 'drive') return;
    if (i === 3 && voyage.stop !== 'parking' && s >= drive.leg.length - 34) drive.parkedLane = drive.leg.parking;
    if (i !== eventLeg && s > 15) {
      eventLeg = i;
      const id = voyage.events[i];
      if (id && !drive.ducks.some((k) => k.herd === id)) void fun.visit(id);
    }
    if (i === 2 && !visited && voyage.stop === 'essuie' && s > 46) {
      visited = true;
      nextHalt();
      collect(ctx, town.log, 'essuie');
      road.dataset.activity = 'essuie';
      void fun.rain().then(() => {
        delete road.dataset.activity;
      });
    }
    if (!visited && drive.leg.junction && s >= drive.halt) {
      if (!waiting) {
        waiting = true;
        const id = drive.leg.junction;
        collect(ctx, town.log, id);
        road.dataset.activity = id;
        road.dataset.signal = 'red';
        const line = id === 'train' ? 'Attention, le train !' : 'Feu rouge ! On laisse passer les voitures.';
        ctx.setPrompt(line);
        void voice.say(line);
        if (id === 'train') for (let j = 0; j < 7; j++) sound.tone(830, 0.25, 'sine', 0.09, 0, j * 0.63);
      }
      if (drive.green && road.dataset.signal !== 'green') {
        road.dataset.signal = 'green';
        sound.tone(660, 0.25, 'triangle', 0.09, 990);
        const line = 'C’est vert ! Touche la voiture pour repartir !';
        ctx.setPrompt(line);
        void voice.say(line);
      }
      if (drive.junctionTime > RED_TIME + 5 && !hand.isConnected) road.append(hand);
      if (drive.junctionTime > RED_TIME + 15) proceed();
      return;
    }
    if (s < drive.halt || maneuver) return;
    if (!visited && (drive.leg.works !== undefined || drive.leg.parking !== undefined)) {
      void steer();
      return;
    }
    const stop = needsStop();
    if (stop) visited = true;
    else jobLeg = i;
    pause(async () => {
      if (stop) await crossing(ctx, wrap, voyage, camera);
      else await mission(ctx, wrap, voyage, i, camera);
      if (ctx.over) return;
      nextHalt();
      view.smile(0.75);
      sound.tone(cars[town.log.car][3] * 0.22, 0.85, 'triangle', 0.08, 173);
    });
  }

  function happen(e: Event): void {
    switch (e.type) {
      case 'lane':
        sound.play('whoosh');
        return;
      case 'refuse':
        view.wobble();
        sound.play('wobble');
        return;
      case 'slow':
        voice.sayNext(slows++ < 2 ? `${SLOW_LINES[e.kind]} ${SHINE}` : SLOW_LINES[e.kind]);
        return;
      case 'passed':
        view.smile();
        sound.play('sparkle');
        void voice.say('Bravo, doublé !');
        return;
      case 'star':
        view.sparkle();
        view.bounce();
        sound.play('coin');
        void voice.say(numberWord(e.count));
        number.textContent = String(e.count);
        number.animate(
          [
            { transform: 'scale(.2)', opacity: 0 },
            { transform: 'scale(1.2)', opacity: 1, offset: 0.3 },
            { transform: 'scale(1)', opacity: 1, offset: 0.75 },
            { transform: 'scale(.8)', opacity: 0 },
          ],
          { duration: dur(1000), fill: 'both' },
        );
        return;
      case 'rainbow':
        view.smile(2.6);
        view.sparkle(['road-car', 'road-yellow', 'road-green', 'road-blue']);
        sound.tone(220, 1.4, 'sawtooth', 0.05, 880);
        sound.play('sparkle');
        void voice.say('Turbo ! Youhou !');
        return;
      case 'ducks':
        if (e.herd) {
          collect(ctx, town.log, e.herd);
          if (e.herd === 'vache') sound.animal('vache');
          void voice.say(book[e.herd][1] + ' ! On les laisse passer.');
          return;
        }
        sound.animal('canard');
        void voice.say('Oh, des canards ! On les laisse passer.');
        return;
      case 'ducksGone':
        if (e.herd) sound.play('sparkle');
        else sound.animal('canard');
        void voice.say("C'est reparti !");
        return;
      case 'fire':
        for (let n = 0; n < 9; n++)
          sound.tone(n % 2 ? 580 : 435, 0.36, 'triangle', 0.05 + 0.09 * Math.sin(((n + 1) / 10) * Math.PI), 0, n * 0.38);
        void voice.say('Pin-pon ! Les pompiers !');
        return;
      case 'cross':
        if (drive.i === 1) {
          pause(fork);
          return;
        }
        road.dataset.answer = e.turn;
        ctx.setPrompt(TURN_LINES[e.turn]);
        void voice.say(TURN_LINES[e.turn]);
        return;
      case 'wrong':
        road.dataset.wrong = String(Number(road.dataset.wrong ?? 0) + 1);
        arrows[e.side].animate(
          [
            { transform: 'rotate(0)' },
            { transform: 'rotate(-9deg)' },
            { transform: 'rotate(8deg)' },
            { transform: 'rotate(-5deg)' },
            { transform: 'rotate(0)' },
          ],
          { duration: dur(450) },
        );
        sound.play('wobble');
        later(600, () => drive.state === 'cross' && void voice.say(TURN_LINES[drive.leg.turn!]));
        return;
      case 'turn':
        delete road.dataset.answer;
        ctx.setPrompt(HOW);
        view.smile(1.2);
        sound.play('bravo');
        void voice.say(e.alone ? "Hop, c'est par là !" : 'Bravo !');
        return;
      case 'leg':
        enter();
        return;
      case 'arrive':
        view.smile(9);
        sound.play('bravo');
        void voice.say('On est arrivés !');
        if (town.log.car === 'bus') {
          fun.unload();
          void wait(3000).then(over);
        } else void wait(1030).then(over);
    }
  }

  stops.push(
    onTap(road, (ev) => {
      if (ctx.over || drive.state === 'done') return;
      if (paused || maneuver || drive.steering) return;
      if (waiting) {
        proceed();
        return;
      }
      const box = road.getBoundingClientRect();
      const x = (ev as PointerEvent).clientX - box.left;
      const lane = view.laneAt(x, (ev as PointerEvent).clientY - box.top);
      const car = view.car();
      if (lane) drive.tap(lane);
      else if (x < car.x - car.w / 2) drive.tap('left');
      else if (x > car.x + car.w / 2) drive.tap('right');
      else fun.horn();
    }),
  );
  let distance = 0;
  let previous = -1;
  const resizeProgress = () => {
    distance = strip.clientWidth * 0.95 - strip.querySelector('.vo-trip-goal')!.getBoundingClientRect().width * 1.1;
    previous = -1;
  };
  resizeProgress();
  const resize = () => {
    view.resize();
    camera.repaint();
    resizeProgress();
  };
  addEventListener('resize', resize);
  stops.push(
    () => removeEventListener('resize', resize),
    () => view.destroy(),
    over,
  );

  last = performance.now();
  let shown = '';
  const tick = (now: number) => {
    if (ctx.over || !road.isConnected) return;
    // en test, le temps du jeu va plus vite ; un onglet endormi ne fait pas de bond
    const dt = Math.min(100, Math.max(0, now - last)) / 1000 / dur(1);
    last = now;
    for (let left = dt; left > 0 && !paused; left -= STEP) {
      drive.step(Math.min(STEP, left));
      if (!paused) schedule();
    }
    view.pace(now);
    view.frame(dt);
    // Éviter de propager une variable héritée à tous les détails des deux SVG.
    const progress = drive.progress;
    const x = Math.round(progress * distance * 2) / 2;
    if (x !== previous) {
      previous = x;
      line.firstElementChild!.setAttribute('style', `transform:scaleX(${progress})`);
      head.style.transform = `translateX(${x}px)`;
      strip.classList.toggle('is-there', progress > 0.975);
    }
    const cross = drive.state === 'cross' && drive.i !== 1;
    const key = `${drive.state} ${drive.help}`;
    if (key !== shown) {
      shown = key;
      for (const side of ['left', 'right'] as const) {
        // les flèches sont pour les carrefours ; sur la route, la main montre la voie qui brille
        arrows[side].classList.toggle('is-lane', !cross);
        arrows[side].classList.toggle('is-on', cross || drive.help === side);
        arrows[side].classList.toggle('is-help', drive.help === side);
      }
      road.dataset.state = drive.state;
      if (drive.help) road.dataset.help = drive.help;
      else delete road.dataset.help;
    }
    if (!paused) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  ctx.setPrompt(HOW);
  sound.tone(cars[town.log.car][3] * 0.17, 0.9, 'sawtooth', 0.07, 170);
  void voice.say('En route !');
  later(1800, () => voice.sayNext(HOW));

  await arrived;
  if (ctx.over) return;
  road.style.pointerEvents = 'none';
  return disembark(ctx, wrap, road, view, (fn) => stops.push(fn));
}

export default game;
