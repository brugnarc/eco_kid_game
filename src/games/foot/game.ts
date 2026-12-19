// Les tirs au but du dragon : l'enfant touche un endroit du but, le dragon tire exactement là,
// l'ours gardien plonge. 5 tirs, 3 buts pour la coupe ; sinon on se tape dans la main.
//   logic.ts  géométrie, balancement de l'ours, chance d'arrêt (réglages de Rudy en tête)
//   art.ts    ballon, terrain, but, public, coupe, podium
//   bear.ts   l'ours gardien, en pièces

import type { CustomGame, GameContext } from '../../core/types';
import { childName } from '../../core/child';
import { dur, wait } from '../../core/time';
import { Dragon } from '../../mascot/dragon';
import { burst, confetti, flyNote } from '../../mascot/celebrations/fx';
import { h, onTap } from '../../ui/tap';
import { ballIcon, crowdMarkup, ballMarkup, cupMarkup, fieldMarkup, frameMarkup, netMarkup, podiumMarkup, u } from './art';
import { Bear } from './bear';
import { GOAL, GOALS_TO_WIN, SHOTS, SWAY_MS, VIEW, aimAt, bearAt, farCorner, isSaved, type Point } from './logic';
import './foot.css';

const PROMPT = 'Touche le but pour tirer !';
const SAVED_FIRST = "L'ours l'a attrapé ! Vise loin de l'ours !";
const SAVED_AGAIN = 'Arrêté ! Encore !';
const LOST = 'Bien joué ! La prochaine fois, vise loin de l\'ours !';
/** Sans toucher pendant tant de ms, la main montre un coin du but. */
const HINT_IDLE = 5000;

// ---- Placements (unités du dessin, voir logic.ts) ----
const BEAR_S = 0.78;
/** Le pivot de l'ours (100 150 de son dessin) quand il est debout sur sa ligne. */
const BEAR_Y = GOAL.bottom - 62 * BEAR_S;
const DRAGON_S = 0.66;
const DRAGON_HOME = { x: 420, y: 447 };
const DRAGON_KICK = { x: 452, y: 447 };
const BALL_HOME = { x: 500, y: 401, r: 24 };
const GROUND_FAR = GOAL.bottom - 16;
const NET_BACK = GOAL.bottom - 24;

interface Pose {
  x: number;
  y: number;
  a: number;
  s: number;
}

const NS = 'http://www.w3.org/2000/svg';
const bearTf = (p: Pose) => `translate(${u(p.x)}, ${u(p.y)}) rotate(${p.a}deg) scale(${p.s}) translate(${u(-100)}, ${u(-150)})`;
const dragonTf = (p: { x: number; y: number }) => `translate(${u(p.x)}, ${u(p.y)}) scale(${DRAGON_S}) translate(${u(-100)}, ${u(-212)})`;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const game: CustomGame = {
  type: 'custom',
  id: 'foot',
  title: 'Les tirs au but',
  icon: '⚽',
  kind: 'fun',
  price: 1,

  start(ctx: GameContext) {
    const { voice, sound, rng } = ctx;
    ctx.hideDragon(); // le dragon est sur le terrain
    const wrap = h('div', 'fo-wrap');
    // trois calques empilés, même cadre : le terrain (fixe), le public (deux blocs qui
    // bougent sans rien redessiner), puis la scène où tout se passe
    const layer = (cls: string, markup: string) => {
      const el = document.createElementNS(NS, 'svg');
      el.setAttribute('viewBox', `0 0 ${VIEW.w} ${VIEW.h}`);
      el.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      el.setAttribute('class', cls);
      el.innerHTML = markup;
      return el;
    };
    const back = layer('fo-layer', `<g class="fo-field">${fieldMarkup()}</g>`);
    const fans = [layer('fo-layer fo-crowd', crowdMarkup(0)), layer('fo-layer fo-crowd is-b', crowdMarkup(1))];
    const svg = layer('fo-scene', `
      <g class="fo-net">${netMarkup()}</g>
      <g class="fo-ripples"></g>
      <g class="fo-frame">${frameMarkup()}</g>
      <rect class="fo-goal-zone" x="${GOAL.left}" y="${GOAL.top}" width="${GOAL.right - GOAL.left}" height="${GOAL.bottom - GOAL.top}" fill="none"/>
      <g class="fo-bear-at"></g>
      <g class="fo-aim"><circle r="26" class="fo-aim-ring"/><circle r="9" class="fo-aim-dot"/></g>
      <g class="fo-podium-at">${podiumMarkup()}</g>
      <g class="fo-shadow"><ellipse rx="50" ry="15"/></g>
      <g class="fo-dragon-at"><ellipse cx="100" cy="212" rx="58" ry="10" class="fo-dragon-shadow"/></g>
      <g class="fo-ball">${ballMarkup()}</g>
      <g class="fo-cup-at">${cupMarkup()}</g>`);
    const $ = <T extends Element>(sel: string) => svg.querySelector<T & SVGGElement>(sel)!;
    const net = $('.fo-net');
    const ripples = $('.fo-ripples');
    const bearAtEl = $('.fo-bear-at');
    const aim = $('.fo-aim');
    const ballEl = $('.fo-ball');
    const shadowEl = $('.fo-shadow');
    const dragonAt = $('.fo-dragon-at');
    const podium = $('.fo-podium-at');
    const cup = $('.fo-cup-at');
    for (const g of [net, bearAtEl, aim, ballEl, shadowEl, dragonAt, podium, cup]) {
      g.style.transformBox = 'view-box';
      g.style.transformOrigin = '0 0';
    }

    const score = h('div', 'fo-score', `<span class="fo-dot">${ballIcon()}</span>`.repeat(SHOTS));
    const hand = h('span', 'fo-hand', '<span>👆</span>');
    wrap.append(back, ...fans, svg, score, hand);
    ctx.stage.append(wrap);

    const bear = new Bear('fo-bear', () => rng.next());
    sizeNested(bear.el);
    bearAtEl.append(bear.el);
    const dragon = new Dragon('fo-dragon');
    sizeNested(dragon.el);
    dragonAt.append(dragon.el);

    // en partant, le dragon reste dessiné (immobile) jusqu'à l'écran de fin du socle
    const stops: (() => void)[] = [() => bear.destroy(), () => {
      dragon.el.replaceWith(dragon.el.cloneNode(true));
      dragon.destroy();
    }];
    const alive = () => !ctx.over && wrap.isConnected;

    /** Une animation pilotée image par image (le ballon), à l'échelle du temps du jeu. */
    const tween = (ms: number, fn: (t: number) => void) =>
      new Promise<void>((done) => {
        const t0 = performance.now();
        const total = Math.max(1, dur(ms));
        const step = (now: number) => {
          if (!alive()) return done();
          const t = Math.min(1, (now - t0) / total);
          fn(t);
          if (t < 1) requestAnimationFrame(step);
          else done();
        };
        requestAnimationFrame(step);
      });

    // ---------- l'ours : où il est, comment il bouge ----------
    let bearPose: Pose = { x: bearAt(0).x, y: BEAR_Y, a: 0, s: BEAR_S };
    const setBear = (p: Pose) => {
      bearPose = p;
      bearAtEl.style.transform = bearTf(p);
    };
    async function moveBear(to: Pose, ms: number, easing = 'ease-in-out'): Promise<void> {
      const a = bearAtEl.animate([{ transform: bearTf(bearPose) }, { transform: bearTf(to) }], { duration: dur(ms), easing, fill: 'forwards' });
      await a.finished.catch(() => undefined);
      setBear(to);
      a.cancel();
    }
    /** La pose de plongeon qui met son ventre (100 178 de son dessin, où il serre le ballon) sur le point visé. */
    function divePose(target: Point, from: Pose): Pose {
      const dx = target.x - from.x;
      const low = clamp((target.y - 175) / 70, 0, 1);
      const side = dx < 0 ? -1 : 1;
      const a = side * Math.min(82, Math.max(Math.abs(dx) * 0.3, low * 80));
      const r = (a * Math.PI) / 180;
      const len = 28 * BEAR_S;
      return { x: target.x + len * Math.sin(r), y: target.y - len * Math.cos(r), a, s: BEAR_S };
    }
    const standAt = (x: number): Pose => ({ x: clamp(x, GOAL.left + 70, GOAL.right - 70), y: BEAR_Y, a: 0, s: BEAR_S });

    // ---------- le dragon et le ballon ----------
    let dragonPos = { ...DRAGON_HOME };
    const setDragon = (p: { x: number; y: number }) => {
      dragonPos = p;
      dragonAt.style.transform = dragonTf(p);
    };
    async function moveDragon(to: { x: number; y: number }, ms: number, easing = 'ease-in-out', steps = true): Promise<void> {
      if (steps) walkDragon(ms);
      const a = dragonAt.animate([{ transform: dragonTf(dragonPos) }, { transform: dragonTf(to) }], { duration: dur(ms), easing, fill: 'forwards' });
      await a.finished.catch(() => undefined);
      setDragon(to);
      a.cancel();
    }
    function walkDragon(ms: number): void {
      const n = Math.max(1, Math.round(ms / 240));
      const up = { transform: `translateY(${u(-12)})` };
      const flat = { transform: 'translateY(0)' };
      dragon.add('legL', [flat, up, flat, flat, flat], { duration: 240, iterations: n });
      dragon.add('legR', [flat, flat, flat, up, flat], { duration: 240, iterations: n });
      dragon.add('root', [{ transform: 'rotate(0)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(0)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(0)' }], { duration: 480, iterations: Math.ceil(n / 2) });
    }

    let ball = { ...BALL_HOME };
    let spin = 0;
    const setBall = (x: number, y: number, r: number, gx = x, gy = y + r, gk = r / BALL_HOME.r) => {
      ball = { x, y, r };
      ballEl.style.transform = `translate(${u(x)}, ${u(y)}) rotate(${spin}deg) scale(${r / 50})`;
      shadowEl.style.transform = `translate(${u(gx)}, ${u(gy)}) scale(${(gk * BALL_HOME.r) / 50})`;
    };
    const showBall = (on: boolean) => {
      ballEl.style.opacity = on ? '1' : '0';
      shadowEl.style.opacity = on ? '1' : '0';
    };

    setBear(bearPose);
    setDragon(DRAGON_HOME);
    setBall(BALL_HOME.x, BALL_HOME.y, BALL_HOME.r);
    podium.style.opacity = '0';
    cup.style.opacity = '0';
    aim.style.opacity = '0';

    // Le navigateur interpole le balancement. On ne consulte sa position que
    // pour l'indice et le tir, sur la même horloge que le dessin.
    const swayPose = (t: number): Pose => {
      const phase = t * Math.PI * 2;
      return { x: bearAt(t * SWAY_MS).x, y: BEAR_Y - Math.abs(Math.sin(phase * 4)) * 4, a: Math.cos(phase) * 4, s: BEAR_S };
    };
    const cycle = dur(SWAY_MS);
    const steps = 48; // multiple de 8 pour conserver chaque appui, léger pour vieilles tablettes
    const sway = bearAtEl.animate(
      Array.from({ length: steps + 1 }, (_, i) => ({ transform: bearTf(swayPose(i / steps)) })),
      { duration: cycle, iterations: Infinity },
    );
    stops.push(() => sway.cancel());
    let swayTime = 0;
    const swayNow = () => Number(sway.currentTime ?? swayTime) % cycle;

    // ---------- l'aide : une main montre un coin loin de l'ours ----------
    let idle = 0;
    const toScreen = (p: Point) => {
      const m = svg.getScreenCTM();
      const w = wrap.getBoundingClientRect();
      if (!m) return { x: 0, y: 0 };
      return { x: m.a * p.x + m.c * p.y + m.e - w.left, y: m.b * p.x + m.d * p.y + m.f - w.top };
    };
    const hideHint = () => {
      clearTimeout(idle);
      hand.classList.remove('is-on');
    };
    const showHand = () => {
      const c = farCorner(sway.currentTime == null ? bearPose : swayPose(swayNow() / cycle));
      const s = toScreen(c);
      hand.style.left = `${s.x}px`;
      hand.style.top = `${s.y}px`;
      hand.classList.add('is-on');
    };
    const armIdle = (ms = HINT_IDLE) => {
      clearTimeout(idle);
      idle = window.setTimeout(() => {
        if (!alive() || state !== 'aim') return;
        showHand();
        void voice.say(PROMPT);
        armIdle(8000);
      }, dur(ms));
    };

    // ---------- les effets ----------
    const cheer = () => {
      sound.play('crowd');
      for (let i = 0; i < 8; i++) {
        const f = 300 + rng.next() * 380;
        sound.tone(f, 0.5 + rng.next() * 0.5, 'triangle', 0.025, f * 1.35, i * 0.035);
      }
      sound.play('bravo');
      wrap.classList.add('is-cheer');
      setTimeout(() => wrap.classList.remove('is-cheer'), dur(2600));
    };
    const kickSound = () => {
      sound.tone(130, 0.14, 'sine', 0.35, 55);
      sound.play('whoosh');
    };
    /** Un point du dessin, en % de l'écran du jeu (pour les effets de fx.ts). */
    const pct = (p: Point) => {
      const s = toScreen(p);
      const w = wrap.getBoundingClientRect();
      return { x: (s.x / (w.width || 1)) * 100, y: (s.y / (w.height || 1)) * 100 };
    };

    // ---------- un tir ----------
    type State = 'aim' | 'shot' | 'end';
    let state: State = 'aim';
    const results: ('goal' | 'save')[] = [];
    let savedOnce = false;
    const dots = [...score.children] as HTMLElement[];
    const markNow = () => dots.forEach((d, i) => d.classList.toggle('is-now', i === results.length && state !== 'end'));

    async function runUpAndKick(): Promise<void> {
      dragon.look(0.2, -1);
      await moveDragon({ x: DRAGON_HOME.x - 34, y: DRAGON_HOME.y - 6 }, 380, 'ease-out');
      if (!alive()) return;
      dragon.setMouth('open');
      await moveDragon(DRAGON_KICK, 360, 'ease-in');
      if (!alive()) return;
      dragon.add('legR', [{ transform: 'none' }, { transform: `translate(${u(24)}, ${u(-28)}) rotate(-42deg)`, offset: 0.35 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
      dragon.add('root', [{ transform: 'rotate(0)' }, { transform: 'rotate(-7deg)', offset: 0.35 }, { transform: 'rotate(0)' }], { duration: 520 });
      dragon.add('armL', [{ transform: 'rotate(0)' }, { transform: 'rotate(60deg)', offset: 0.35 }, { transform: 'rotate(0)' }], { duration: 520 });
      kickSound();
      await wait(90);
    }

    /** Le ballon vole jusqu'au point visé : il rapetisse, fait une petite courbe, son ombre suit. */
    function fly(target: Point, rEnd: number, ms: number): Promise<void> {
      const x0 = ball.x;
      const y0 = ball.y;
      const r0 = ball.r;
      const cx = (x0 + target.x) / 2 - (target.x - x0) * 0.28;
      const cy = Math.min(y0, target.y) + (y0 - target.y) * 0.2 - 40;
      return tween(ms, (t) => {
        const e = 1 - (1 - t) ** 1.5;
        const x = (1 - e) ** 2 * x0 + 2 * (1 - e) * e * cx + e ** 2 * target.x;
        const y = (1 - e) ** 2 * y0 + 2 * (1 - e) * e * cy + e ** 2 * target.y;
        const r = 1 / (1 / r0 + e * (1 / rEnd - 1 / r0));
        spin = e * 900;
        setBall(x, y, r, x, lerp(y0 + r0, GROUND_FAR, e), r / r0);
      });
    }

    async function shoot(target: Point): Promise<void> {
      state = 'shot';
      hideHint();
      sound.play('tap');
      swayTime = swayNow();
      sway.cancel();
      setBear(swayPose(swayTime / cycle));
      const from = { ...bearPose, y: BEAR_Y, a: 0 };
      const saved = isSaved(target, { x: from.x, y: 198 }, rng);
      wrap.dataset.state = 'shot';
      aim.style.transform = `translate(${u(target.x)}, ${u(target.y)})`;
      aim.style.opacity = '1';
      aim.classList.add('is-on');
      bear.crouch();
      void moveBear(from, 200);
      await runUpAndKick();
      if (!alive()) return;
      dragon.setMouth('grin');

      const FLIGHT = 720;
      const flight = fly(target, saved ? 22 : 14, FLIGHT);
      if (saved) {
        await wait(FLIGHT * 0.3);
        bear.reach(250);
        await moveBear(divePose(target, from), FLIGHT * 0.7, 'cubic-bezier(.2,.7,.4,1)');
        await flight;
        if (!alive()) return;
        aim.style.opacity = '0';
        aim.classList.remove('is-on');
        await caught(from);
      } else {
        await wait(FLIGHT * 0.78);
        bear.reach(200);
        const late = { x: lerp(from.x, target.x, 0.42), y: lerp(198, target.y, 0.42) };
        void moveBear(divePose(late, from), 380, 'ease-out');
        await flight;
        if (!alive()) return;
        aim.style.opacity = '0';
        aim.classList.remove('is-on');
        await scored(target, from);
      }
    }

    async function caught(from: Pose): Promise<void> {
      showBall(false);
      bear.holding(true);
      sound.play('pop');
      sound.tone(500, 0.35, 'sine', 0.06, 820, 0.05);
      results.push('save');
      dots[results.length - 1].classList.add('is-save');
      markNow();
      await moveBear(standAt(bearPose.x), 380, 'cubic-bezier(.3,1.4,.5,1)');
      if (!alive()) return;
      void voice.say(savedOnce ? SAVED_AGAIN : SAVED_FIRST);
      savedOnce = true;
      dragon.setMouth('o');
      await bear.hug();
      if (!alive()) return;
      await bear.rollBack();
      if (!alive()) return;
      dragon.setMouth('smile');
      if (results.length >= SHOTS) return;
      // il renvoie gentiment le ballon au dragon, qui rebondit jusqu'à son point
      const start = { x: bearPose.x, y: GOAL.bottom - 20 };
      void bear.toss();
      void moveDragon(DRAGON_HOME, 700);
      showBall(true);
      sound.play('bubble');
      const x0 = start.x;
      await tween(1100, (t) => {
        const hop = Math.abs(Math.sin(t * Math.PI * 3)) * (1 - t) * 50;
        const r = lerp(16, BALL_HOME.r, t);
        const y = lerp(start.y, BALL_HOME.y, t) - hop;
        spin = -t * 700;
        setBall(lerp(x0, BALL_HOME.x, t), y, r, lerp(x0, BALL_HOME.x, t), lerp(start.y, BALL_HOME.y, t) + r, r / BALL_HOME.r);
      });
      if (!alive()) return;
      void dragon.happy();
      bear.walk(900);
      await moveBear({ ...from, a: 0 }, 900);
    }

    async function scored(target: Point, from: Pose): Promise<void> {
      // le ballon gonfle le filet, retombe au fond
      const bulge = net.animate(
        [
          { transform: 'none' },
          { transform: `translate(${u(target.x)}, ${u(target.y)}) scale(1.035, 1.05) translate(${u(-target.x)}, ${u(-target.y)})`, offset: 0.25 },
          { transform: `translate(${u(target.x)}, ${u(target.y)}) scale(.985) translate(${u(-target.x)}, ${u(-target.y)})`, offset: 0.55 },
          { transform: `translate(${u(target.x)}, ${u(target.y)}) scale(1.012) translate(${u(-target.x)}, ${u(-target.y)})`, offset: 0.8 },
          { transform: 'none' },
        ],
        { duration: dur(900), easing: 'ease-out' },
      );
      void bulge;
      for (let i = 0; i < 3; i++) {
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('class', 'fo-ripple');
        c.setAttribute('cx', String(target.x));
        c.setAttribute('cy', String(target.y));
        c.setAttribute('r', '10');
        ripples.append(c);
        c.animate([{ transform: 'scale(1)', opacity: 0.9 }, { transform: 'scale(7)', opacity: 0 }], { duration: dur(800), delay: dur(i * 160), easing: 'ease-out', fill: 'both' }).finished.then(() => c.remove(), () => c.remove());
      }
      results.push('goal');
      dots[results.length - 1].classList.add('is-goal');
      markNow();
      cheer();
      void voice.say('But !');
      const p = pct(target);
      burst(wrap, p.x, p.y, () => rng.next(), 14, 14);
      confetti(wrap, 36, () => rng.next());
      void tween(700, (t) => {
        const bounce = Math.abs(Math.cos(t * Math.PI * 1.5)) * (1 - t);
        const y = lerp(target.y, NET_BACK - 12, 1 - bounce);
        setBall(target.x, Math.min(y, NET_BACK - 12), 13, target.x, NET_BACK, 13 / BALL_HOME.r);
      });

      // l'ours, trop tard, tombe sur les fesses ; le dragon fait une glissade à genoux, bras en l'air
      void (async () => {
        await wait(260);
        await moveBear(standAt(bearPose.x), 320, 'cubic-bezier(.5,1.6,.6,1)');
        if (alive()) await bear.plop();
      })();
      await kneeSlide();
      if (!alive() || results.length >= SHOTS) return;
      await wait(400);
      // tout le monde reprend sa place, le ballon revient sur le point
      bear.ready();
      bear.walk(1000);
      void moveBear({ ...from, a: 0 }, 1000);
      showBall(false);
      spin = 0;
      setBall(BALL_HOME.x, BALL_HOME.y, BALL_HOME.r);
      await moveDragon(DRAGON_HOME, 800);
      if (!alive()) return;
      showBall(true);
      sound.play('pop');
      ballEl.animate([{ transform: `${ballEl.style.transform} scale(.2)` }, { transform: ballEl.style.transform }], { duration: dur(300), easing: 'cubic-bezier(.3,1.6,.5,1)' });
      await wait(250);
    }

    async function kneeSlide(): Promise<void> {
      const to = { x: DRAGON_KICK.x + 150, y: DRAGON_KICK.y };
      const d = 1300;
      dragon.setMouth('grin');
      dragon.add('root', [
        { transform: 'none' },
        { transform: `translateY(${u(8)}) scale(1.08, .84) rotate(-5deg)`, offset: 0.15 },
        { transform: `translateY(${u(8)}) scale(1.08, .84) rotate(-3deg)`, offset: 0.8 },
        { transform: 'none' },
      ], { duration: d, easing: 'ease-out' });
      const up = (deg: number) => [{ transform: 'rotate(0)' }, { transform: `rotate(${deg}deg)`, offset: 0.2 }, { transform: `rotate(${deg * 0.8}deg)`, offset: 0.5 }, { transform: `rotate(${deg}deg)`, offset: 0.8 }, { transform: 'rotate(0)' }];
      dragon.add('armL', up(105), { duration: d });
      dragon.add('armR', up(-105), { duration: d });
      dragon.add('wingL', [{ transform: 'rotate(0)' }, { transform: 'rotate(-25deg)' }, { transform: 'rotate(0)' }], { duration: 300, iterations: 4 });
      dragon.add('wingR', [{ transform: 'rotate(0)' }, { transform: 'rotate(25deg)' }, { transform: 'rotate(0)' }], { duration: 300, iterations: 4 });
      dragon.look(0, -0.4);
      sound.tone(500, 0.6, 'triangle', 0.04, 260, 0.05);
      await moveDragon(to, d * 0.75, 'cubic-bezier(.2,.8,.3,1)', false);
      await wait(d * 0.25);
      if (!alive()) return;
      await dragon.happy();
      dragon.look(0, 0);
    }

    // ---------- toucher ailleurs : le dragon jongle ----------
    async function juggle(): Promise<void> {
      state = 'shot';
      sound.play('jump');
      dragon.look(0.4, -1);
      dragon.setMouth('open');
      const lift = (delay: number) =>
        dragon.add('legR', [{ transform: 'none' }, { transform: `translate(${u(14)}, ${u(-22)}) rotate(-30deg)`, offset: 0.4 }, { transform: 'none' }], { duration: 300, delay });
      lift(0);
      await tween(900, (t) => {
        const hgt = Math.sin(t * Math.PI) * 120;
        spin = t * 360;
        setBall(BALL_HOME.x, BALL_HOME.y - hgt, BALL_HOME.r, BALL_HOME.x, BALL_HOME.y + BALL_HOME.r, 1 - hgt / 300);
      });
      if (!alive()) return;
      lift(0);
      sound.tone(260, 0.1, 'sine', 0.2, 120);
      dragon.setMouth('grin');
      dragon.look(0, 0);
      setBall(BALL_HOME.x, BALL_HOME.y, BALL_HOME.r);
      await wait(200);
      dragon.setMouth('smile');
      if (state === 'shot') state = 'aim';
    }

    // ---------- la fin ----------
    async function cupEnd(): Promise<void> {
      const top = 372;
      // l'ours se relève, s'écarte et applaudit
      bear.holding(false);
      bear.ready();
      bear.walk(700);
      void moveBear(standAt(bearPose.x < 500 ? 230 : 770), 700).then(() => bear.clap(7000));
      podium.style.opacity = '1';
      podium.style.transform = `translate(${u(500)}, ${u(top)})`;
      podium.animate([{ transform: `translate(${u(500)}, ${u(top + 140)})` }, { transform: `translate(${u(500)}, ${u(top)})` }], { duration: dur(600), easing: 'cubic-bezier(.3,1.3,.5,1)' });
      showBall(false);
      await moveDragon({ x: 500, y: dragonPos.y }, 600);
      if (!alive()) return;
      sound.play('jump');
      await moveDragon({ x: 500, y: top }, 450, 'cubic-bezier(.3,1.5,.5,1)', false);
      if (!alive()) return;
      // la coupe descend du ciel au-dessus de sa tête
      const cupAt = { x: 500, y: top - 212 * DRAGON_S - 34 };
      cup.style.opacity = '1';
      cup.style.transform = `translate(${u(cupAt.x)}, ${u(cupAt.y)}) scale(.72)`;
      sound.play('sparkle');
      await cup.animate([
        { transform: `translate(${u(cupAt.x)}, ${u(-260)}) scale(.5) rotate(-20deg)` },
        { transform: `translate(${u(cupAt.x)}, ${u(cupAt.y - 10)}) scale(.76) rotate(6deg)`, offset: 0.8 },
        { transform: `translate(${u(cupAt.x)}, ${u(cupAt.y)}) scale(.72)` },
      ], { duration: dur(1000), easing: 'ease-out' }).finished.catch(() => undefined);
      if (!alive()) return;
      dragon.setMouth('grin');
      dragon.look(0, -1);
      const hold = { duration: 400, fill: 'forwards' as const, easing: 'cubic-bezier(.3,1.4,.5,1)' };
      dragon.add('armL', [{ transform: 'rotate(0)' }, { transform: 'rotate(110deg)' }], hold);
      dragon.add('armR', [{ transform: 'rotate(0)' }, { transform: 'rotate(-110deg)' }], hold);
      cheer();
      void voice.say(`La coupe ! Bravo ${childName()} !`);
      confetti(wrap, 50, () => rng.next());
      // le public chante : « o-lé, o-lé-o-lé »
      const tune = [0, 2, 0, 2, 4, 2, 0];
      const beats = [0, 0.35, 0.9, 1.2, 1.5, 1.8, 2.1];
      tune.forEach((n, i) => sound.note(n, 0.32, 'triangle', 0.1, beats[i]));
      for (let i = 0; i < 10; i++) {
        setTimeout(() => {
          if (!alive()) return;
          const side = i % 2 ? 8 + rng.next() * 6 : 86 + rng.next() * 6;
          flyNote(wrap, side, 30 + rng.next() * 20, () => rng.next());
        }, dur(i * 260));
      }
      for (let i = 0; i < 3; i++) {
        const lift = cup.animate([
          { transform: `translate(${u(cupAt.x)}, ${u(cupAt.y)}) scale(.72)` },
          { transform: `translate(${u(cupAt.x)}, ${u(cupAt.y - 26)}) scale(.76)` },
          { transform: `translate(${u(cupAt.x)}, ${u(cupAt.y)}) scale(.72)` },
        ], { duration: dur(700), easing: 'ease-in-out' });
        dragon.add('root', [{ transform: 'none' }, { transform: `translateY(${u(-26)})` }, { transform: 'none' }], { duration: 700, easing: 'ease-in-out' });
        await lift.finished.catch(() => undefined);
        if (!alive()) return;
        const p = pct({ x: cupAt.x + (rng.next() - 0.5) * 120, y: cupAt.y - 30 });
        burst(wrap, p.x, p.y, () => rng.next(), 12, 12);
      }
      await wait(1200);
    }

    async function fiveEnd(): Promise<void> {
      // l'ours sort de son but, ils se tapent dans la main
      showBall(false);
      void voice.say(LOST);
      bear.holding(false);
      bear.ready();
      bear.walk(1300);
      const meet = { x: 556, y: DRAGON_HOME.y };
      svg.insertBefore(bearAtEl, ballEl); // l'ours passe devant : on voit les deux mains se toucher
      const bearTo: Pose = { x: meet.x, y: meet.y - 62 * DRAGON_S, a: 0, s: DRAGON_S };
      void moveDragon({ x: 450, y: DRAGON_HOME.y }, 900);
      await moveBear(bearTo, 1300);
      if (!alive()) return;
      bear.five();
      dragon.setMouth('grin');
      dragon.add('armR', [{ transform: 'rotate(0)' }, { transform: 'rotate(-95deg)' }], { duration: 300, fill: 'forwards', easing: 'cubic-bezier(.3,1.4,.5,1)' });
      dragon.look(1, -0.5);
      await wait(320);
      if (!alive()) return;
      sound.tone(1500, 0.06, 'square', 0.08, 700);
      sound.play('sparkle');
      const p = pct({ x: 496, y: 374 });
      burst(wrap, p.x, p.y, () => rng.next(), 14, 12);
      await wait(1600);
      if (!alive()) return;
      void dragon.happy();
      await wait(1200);
    }

    async function ending(): Promise<void> {
      state = 'end';
      markNow();
      hideHint();
      wrap.dataset.state = 'end';
      const goals = results.filter((r) => r === 'goal').length;
      wrap.dataset.goals = String(goals);
      await wait(500);
      if (!alive()) return;
      if (goals >= GOALS_TO_WIN) await cupEnd();
      else await fiveEnd();
      if (alive()) ctx.finish();
    }

    // ---------- le toucher ----------
    const toView = (ev: Event): Point | null => {
      const { clientX, clientY } = ev as PointerEvent;
      const m = svg.getScreenCTM();
      if (!m || clientX === undefined) return null;
      const pt = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
      return { x: pt.x, y: pt.y };
    };
    stops.push(
      onTap(svg, (ev) => {
        if (!alive() || state !== 'aim') return;
        const p = toView(ev);
        if (!p) return;
        const target = aimAt(p);
        void (async () => {
          if (target) {
            await shoot(target);
            if (!alive()) return;
            if (results.length >= SHOTS) return void ending();
            bear.ready();
            sway.currentTime = swayTime;
            sway.play();
            state = 'aim';
            wrap.dataset.state = 'aim';
            dragon.idle();
            ctx.setPrompt(PROMPT, showHand);
            armIdle();
          } else {
            hideHint();
            await juggle();
            armIdle();
          }
        })();
      }),
    );

    wrap.dataset.state = 'aim';
    markNow();
    ctx.setPrompt(PROMPT, showHand);
    void voice.say(`Les tirs au but ! ${PROMPT}`);
    armIdle();

    return () => {
      clearTimeout(idle);
      stops.forEach((s) => s());
    };
  },
};

/** Un dessin en pièces (viewBox 0 0 200 220) posé tel quel dans la scène. */
function sizeNested(el: SVGSVGElement): void {
  el.setAttribute('x', '0');
  el.setAttribute('y', '0');
  el.setAttribute('width', '200');
  el.setAttribute('height', '220');
}

export default game;
