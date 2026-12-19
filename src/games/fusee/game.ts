// P10 — La fusée : elle attend sur sa rampe, le compte à rebours est dit lentement
// (« cinq, quatre, trois, deux, un… ») et les chiffres s'affichent en grand ; puis le gros
// bouton rouge s'allume : Arthur appuie, décollage, fumée, la fusée traverse le ciel qui
// devient nuit étoilée. 3 lancements pour 1 pièce, puis fin naturelle.

import type { CustomGame, GameContext } from '../../core/types';
import { onTap, h } from '../../ui/tap';
import { dur, wait } from '../../core/time';
import { numberWord } from '../../core/voice';
import './fusee.css';

export const LAUNCHES = 3;
export const COUNTDOWN = 5;

/** La fusée en pièces (corps, hublot, ailerons, flamme), couleurs par classes CSS. */
const ROCKET = `
<svg class="fu-svg" viewBox="0 0 100 220" aria-hidden="true">
  <g class="fu-flame">
    <path class="fu-flame-out" d="M30 168 Q50 240 70 168 Z"/>
    <path class="fu-flame-in" d="M38 168 Q50 215 62 168 Z"/>
  </g>
  <path class="fu-fin" d="M28 120 L6 168 L6 182 L32 162 Z"/>
  <path class="fu-fin" d="M72 120 L94 168 L94 182 L68 162 Z"/>
  <path class="fu-body" d="M50 6 C78 32 80 90 74 168 L26 168 C20 90 22 32 50 6 Z"/>
  <path class="fu-nose" d="M50 6 C62 17 69 30 72 44 L28 44 C31 30 38 17 50 6 Z"/>
  <rect class="fu-band" x="25" y="138" width="50" height="10" rx="3"/>
  <circle class="fu-window-rim" cx="50" cy="84" r="17"/>
  <circle class="fu-window" cx="50" cy="84" r="11"/>
  <circle class="fu-shine" cx="45" cy="79" r="4"/>
  <path class="fu-fin" d="M46 140 L54 140 L54 178 L46 178 Z"/>
</svg>`;

const game: CustomGame = {
  type: 'custom',
  id: 'fusee',
  title: 'La fusée',
  icon: '🚀',
  kind: 'fun',
  price: 1,

  start(ctx: GameContext) {
    const wrap = h('div', 'fu-wrap');
    const night = h('div', 'fu-night');
    const stars = h('div', 'fu-stars');
    for (let i = 0; i < 40; i++) {
      const s = h('span', 'fu-star');
      s.style.left = `${ctx.rng.next() * 100}%`;
      s.style.top = `${ctx.rng.next() * 75}%`;
      s.style.setProperty('--d', String(ctx.rng.next()));
      s.style.setProperty('--z', String(0.5 + ctx.rng.next()));
      stars.append(s);
    }
    const ground = h('div', 'fu-ground');
    const tower = h('div', 'fu-tower');
    const rocket = h('div', 'fu-rocket', ROCKET);
    const smoke = h('div', 'fu-smoke');
    const big = h('div', 'fu-count');
    const go = h('button', 'fu-go', '<span class="fu-go-cap"></span>');
    go.type = 'button';
    go.setAttribute('aria-label', 'Décollage !');
    wrap.append(night, stars, ground, tower, smoke, rocket, big, go);
    ctx.stage.append(wrap);
    wrap.dataset.launches = '0';

    let armed = false;
    let pressed: (() => void) | null = null;
    let idle = 0;
    const timers: number[] = [];

    // Pendant le compte à rebours, chaque appui fait passer au nombre suivant : un enfant
    // qui tape sur le bouton voit toujours quelque chose se passer (retour de Rudy, 2 déc.).
    let skip: (() => void) | null = null;
    onTap(
      go,
      () => {
        if (ctx.over) return;
        if (!armed) {
          go.animate([{ transform: 'scale(1)' }, { transform: 'scale(.9)' }, { transform: 'scale(1)' }], { duration: dur(200) });
          ctx.sound.play('tap');
          skip?.();
          return;
        }
        armed = false;
        pressed?.();
      },
      { cooldown: 120 },
    );

    const puff = (n: number, spread: number) => {
      const r = rocket.getBoundingClientRect();
      const sr = wrap.getBoundingClientRect();
      for (let i = 0; i < n; i++) {
        const p = h('span', 'fu-puff');
        p.style.left = `${r.left - sr.left + r.width / 2}px`;
        p.style.top = `${r.bottom - sr.top - r.height * 0.06}px`;
        smoke.append(p);
        const dx = (ctx.rng.next() - 0.5) * spread;
        const dy = -ctx.rng.next() * 40;
        p.animate(
          [
            { transform: 'translate(-50%, -50%) scale(.3)', opacity: 0.95 },
            { transform: `translate(calc(-50% + ${dx}%), calc(-50% + ${dy}%)) scale(${1.4 + ctx.rng.next() * 1.4})`, opacity: 0 },
          ],
          { duration: dur(1400 + ctx.rng.next() * 900), easing: 'ease-out', fill: 'both' },
        ).finished.then(() => p.remove(), () => p.remove());
      }
    };

    const showNumber = (n: number) => {
      big.textContent = String(n);
      big.animate(
        [
          { transform: 'scale(.2)', opacity: 0 },
          { transform: 'scale(1.15)', opacity: 1, offset: 0.35 },
          { transform: 'scale(1)', opacity: 1, offset: 0.85 },
          { transform: 'scale(.9)', opacity: 0 },
        ],
        { duration: dur(1250), easing: 'ease-out', fill: 'both' },
      );
    };

    const rumble = (ms: number) =>
      rocket.animate(
        [
          { transform: 'translate(0, 0)' },
          { transform: 'translate(-1.2%, .3%)' },
          { transform: 'translate(1.2%, -.3%)' },
          { transform: 'translate(-.8%, 0)' },
          { transform: 'translate(0, 0)' },
        ],
        { duration: dur(120), iterations: Math.max(1, Math.round(ms / 120)) },
      );

    async function launch(i: number): Promise<void> {
      // la fusée revient sur sa rampe, le ciel redevient jour
      wrap.classList.remove('is-flying', 'is-night', 'is-lit');
      rocket.getAnimations().forEach((a) => a.cancel());
      rocket.dataset.color = String(i % 3);
      rocket.animate(
        [{ transform: 'translateY(-120%)', opacity: 0 }, { transform: 'translateY(4%)', opacity: 1, offset: 0.8 }, { transform: 'translateY(0)', opacity: 1 }],
        { duration: dur(i === 0 ? 10 : 900), easing: 'ease-out' },
      );
      await wait(i === 0 ? 500 : 1100);
      if (ctx.over) return;
      await ctx.voice.say(i === 0 ? 'Prêt pour le décollage ? On compte !' : 'Encore une fusée ! On compte !');
      if (ctx.over) return;
      for (let n = COUNTDOWN; n >= 1; n--) {
        showNumber(n);
        ctx.sound.tone(440 + (COUNTDOWN - n) * 70, 0.18, 'triangle', 0.1);
        void ctx.voice.say(`${numberWord(n)}…`);
        if (n <= 2) {
          puff(3, 160);
          rumble(400);
        }
        await new Promise<void>((resolve) => {
          skip = resolve;
          void wait(1300).then(resolve);
        });
        skip = null;
        if (ctx.over) return;
      }
      big.textContent = '';
      // le bouton s'allume : à lui d'appuyer
      armed = true;
      wrap.classList.add('is-armed');
      ctx.setPrompt('Appuie sur le bouton rouge !');
      void ctx.voice.say('Appuie sur le bouton rouge !');
      void ctx.dragon.point('right');
      await new Promise<void>((resolve) => {
        pressed = resolve;
        ctx.signal.addEventListener('abort', () => resolve(), { once: true });
        const nag = () => {
          idle = window.setTimeout(() => {
            if (ctx.over || !armed) return;
            void ctx.voice.say('Appuie sur le bouton rouge !');
            go.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: dur(500), iterations: 2 });
            nag();
          }, dur(7000));
        };
        nag();
      });
      clearTimeout(idle);
      if (ctx.over) return;
      wrap.classList.remove('is-armed');
      ctx.dragon.idle();

      // décollage
      void ctx.voice.say('Décollage !');
      wrap.classList.add('is-lit');
      ctx.sound.tone(70, 1.6, 'sawtooth', 0.08, 40);
      ctx.sound.play('whoosh');
      const smokeTimer = window.setInterval(() => !ctx.over && puff(4, 260), dur(140));
      timers.push(smokeTimer);
      rumble(900);
      await wait(900);
      if (ctx.over) return;
      wrap.classList.add('is-flying', 'is-night');
      ctx.sound.tone(180, 2.2, 'sine', 0.1, 900);
      ctx.sound.play('whoosh');
      const fly = rocket.animate(
        [
          { transform: 'translate(0, 0) rotate(0)' },
          { transform: 'translate(0, -30vh) rotate(1deg)', offset: 0.35 },
          { transform: 'translate(4vw, -140vh) rotate(6deg)' },
        ],
        { duration: dur(2600), easing: 'cubic-bezier(.5, 0, .9, .6)', fill: 'forwards' },
      );
      timers.push(window.setTimeout(() => clearInterval(smokeTimer), dur(1500)));
      await fly.finished.catch(() => undefined);
      if (ctx.over) return;
      ctx.sound.play('sparkle');
      wrap.dataset.launches = String(i + 1);
      await ctx.voice.say(i + 1 < LAUNCHES ? 'Bravo ! La fusée est dans les étoiles !' : 'Bravo ! Toutes les fusées sont parties !');
      void ctx.dragon.happy();
      await wait(800);
    }

    ctx.setPrompt('Appuie sur le bouton rouge !');
    void (async () => {
      for (let i = 0; i < LAUNCHES && !ctx.over; i++) await launch(i);
      if (!ctx.over) ctx.finish();
    })();

    return () => {
      timers.forEach((t) => clearInterval(t));
      clearTimeout(idle);
      pressed = null;
    };
  },
};

export default game;
