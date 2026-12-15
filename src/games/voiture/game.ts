// La voiture du dragon : l'enfant choisit où emmener le petit dragon, conduit (vue de derrière,
// toucher à gauche ou à droite de la voiture), puis regarde ce qui se passe à l'arrivée.
//   trip.ts   le trajet tiré au hasard          drive.ts   la conduite, sans dessin
//   art.ts    tous les dessins                  view.ts    la route (canvas)
//   town.ts   la ville où l'on choisit          scenes.ts  les trois arrivées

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
import './voiture.css';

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
      await ride(town, wrap, ctx, stops);
      if (ctx.over) return;
      wrap.dataset.phase = 'scene';
      ctx.setPrompt('');
      await playScene(town.place, wrap, ctx, (stop) => stops.push(stop));
      if (!ctx.over) ctx.finish();
    })();

    return () => stops.forEach((stop) => stop());
  },
};

/** La route, du départ au parking de la destination. */
async function ride(town: Choice, wrap: HTMLElement, ctx: GameContext, stops: (() => void)[]): Promise<void> {
  const { place } = town;
  const { voice, sound } = ctx;
  const road = h('div', 'vo-road');
  const canvas = h('canvas', 'vo-canvas');
  const strip = h('div', 'vo-trip', `<span class="vo-trip-line"></span>${inline(headFront(), 'vo-trip-head')}${inline(PLACES[place].art, 'vo-trip-goal')}`);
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
  const drive = new Drive(makeTrip(ctx.rng), ctx.rng, (e) => happen(e));
  const view = new RoadView(canvas, drive, place, ctx.rng);
  await Promise.all([view.load(), town.gone]);
  if (ctx.over) return;
  view.frame(0);
  town.close();
  wrap.dataset.phase = 'drive';

  const later = (ms: number, fn: () => void) => setTimeout(() => !ctx.over && drive.state !== 'done' && fn(), dur(ms));
  const horn = () => {
    view.bounce();
    for (const t of [0, 0.2]) {
      sound.tone(415, 0.15, 'square', 0.05, 0, t);
      sound.tone(523, 0.15, 'square', 0.05, 0, t);
    }
  };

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
          [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.2)', opacity: 1, offset: 0.3 }, { transform: 'scale(1)', opacity: 1, offset: 0.75 }, { transform: 'scale(.8)', opacity: 0 }],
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
        for (let n = 0; n < 9; n++) sound.tone(n % 2 ? 580 : 435, 0.36, 'triangle', 0.05 + 0.09 * Math.sin(((n + 1) / 10) * Math.PI), 0, n * 0.38);
        void voice.say('Pin-pon ! Les pompiers !');
        return;
      case 'cross':
        road.dataset.answer = e.turn;
        ctx.setPrompt(TURN_LINES[e.turn]);
        void voice.say(TURN_LINES[e.turn]);
        return;
      case 'wrong':
        road.dataset.wrong = String(Number(road.dataset.wrong ?? 0) + 1);
        arrows[e.side].animate(
          [{ transform: 'rotate(0)' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(0)' }],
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
        return;
      case 'arrive':
        view.smile(9);
        view.bounce();
        sound.play('bravo');
        void voice.say('On est arrivés !');
        void wait(1900).then(over);
    }
  }

  stops.push(
    onTap(road, (ev) => {
      if (ctx.over || drive.state === 'done') return;
      const box = road.getBoundingClientRect();
      const x = (ev as PointerEvent).clientX - box.left;
      const lane = view.laneAt(x, (ev as PointerEvent).clientY - box.top);
      const car = view.car();
      if (lane) drive.tap(lane);
      else if (x < car.x - car.w / 2) drive.tap('left');
      else if (x > car.x + car.w / 2) drive.tap('right');
      else horn();
    }),
  );
  const resize = () => view.resize();
  addEventListener('resize', resize);
  stops.push(() => removeEventListener('resize', resize), over);

  let last = performance.now();
  let shown = '';
  const tick = (now: number) => {
    if (ctx.over || !road.isConnected) return;
    // en test, le temps du jeu va plus vite ; un onglet endormi ne fait pas de bond
    const dt = Math.min(100, Math.max(0, now - last)) / 1000 / dur(1);
    last = now;
    for (let left = dt; left > 0; left -= STEP) drive.step(Math.min(STEP, left));
    view.pace(now);
    view.frame(dt);
    // Éviter de propager une variable héritée à tous les détails des deux SVG.
    const progress = drive.progress;
    const go = progress.toFixed(4);
    line.style.setProperty('--go', go);
    head.style.left = `calc(5% + (95% - var(--goal) * 1.1) * ${go})`;
    strip.classList.toggle('is-there', progress > 0.975);
    const cross = drive.state === 'cross';
    const key = `${cross} ${drive.help}`;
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
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  ctx.setPrompt(HOW);
  sound.tone(70, 0.9, 'sawtooth', 0.07, 170);
  void voice.say('En route !');
  later(1800, () => voice.sayNext(HOW));

  await arrived;
  road.remove();
}

export default game;
