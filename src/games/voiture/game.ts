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
import { makeTrip, type Side, type SlowKind } from './trip';
import { RoadView } from './view';
import { book, cars, visits, type Visit } from '../../content/voiture';
import { branch, collect, configure } from './voyage';
import { ask, crossing, finale, mission } from './activities';
import { encounters } from './encounters';
import './voiture.css';
import './voyages.css';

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
    ctx.dragon.el.style.visibility = 'hidden'; // il est dans la voiture
    const stops: (() => void)[] = [];

    void (async () => {
      wrap.dataset.phase = 'town';
      const town = await showTown(wrap, ctx);
      if (ctx.over) return;
      const trip = makeTrip(ctx.rng);
      const voyage = configure(ctx, town.place, town.log);
      await ride(town, wrap, ctx, stops, voyage, trip);
      if (ctx.over) return;
      wrap.dataset.phase = 'scene';
      ctx.setPrompt('');
      collect(ctx, town.log, town.place);
      if (town.place in visits) await finale(ctx, wrap, town.place as Visit, voyage);
      else await playScene(town.place, wrap, ctx, (stop) => stops.push(stop));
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
): Promise<void> {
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
  const fun = encounters(ctx, road, voyage, view, drive);

  await Promise.all([view.load(), town.gone]);
  if (ctx.over) return;
  view.frame(0);
  town.close();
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
  const enter = () => {
    const world = voyage.route[drive.i];
    collect(ctx, town.log, world);
    road.dataset.world = world;
    road.classList.toggle('is-snow', world === 'neige');
  };
  enter();
  function schedule() {
    const { i, s } = drive;
    if (drive.state !== 'drive') return;
    if (i !== eventLeg && s > 15) {
      eventLeg = i;
      const id = voyage.events[i];
      if (id) {
        if (['vache', 'herisson', 'moutons', 'tortue'].includes(id)) pause(() => fun.visit(id));
        else void fun.visit(id);
      }
    } else if (voyage.job && i < 3 && jobLeg !== i && s > 97 && !drive.help) {
      jobLeg = i;
      pause(async () => {
        await mission(ctx, wrap, voyage, i);
        if (!ctx.over && ['bus', 'depanneuse', 'tracteur'].includes(town.log.car)) await view.updateCar(i + 1);
      });
    } else if (!visited && i === (voyage.stop === 'parking' ? 3 : 2) && s > (voyage.stop === 'parking' ? 138 : 68)) {
      visited = true;
      pause(async () => {
        await crossing(ctx, wrap, voyage);
        if (voyage.stop === 'roue') await view.updateCar(jobLeg + 1);
      });
    }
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
        sound.animal('canard');
        void voice.say('Oh, des canards ! On les laisse passer.');
        return;
      case 'ducksGone':
        sound.animal('canard');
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
        view.bounce();
        sound.play('bravo');
        void voice.say('On est arrivés !');
        if (town.log.car === 'bus') {
          fun.unload();
          void wait(3000).then(over);
        } else void wait(1900).then(over);
    }
  }

  stops.push(
    onTap(road, (ev) => {
      if (ctx.over || drive.state === 'done') return;
      if (paused) {
        if (road.querySelector('.vo-float')) fun.horn();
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
    resizeProgress();
  };
  addEventListener('resize', resize);
  stops.push(() => removeEventListener('resize', resize), over);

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
  road.remove();
}

export default game;
