// E1 — Nourris l'animal : « La girafe veut 3 pommes ! ». Arthur touche les pommes une par une ;
// chacune vole dans la bouche et est comptée à voix haute (« une, deux, trois ! »), une case
// de la bulle se remplit. Au bon nombre l'animal croque et se réjouit. Une de trop ?
// « Oh ! J'en voulais 3 ! » et il la rend (jamais d'échec). Le gâteau, lui, veut des bougies.
// 5 manches, compétence `compter`. La logique pure est dans logic.ts.

import type { CustomGame, GameContext } from '../../core/types';
import { onTap, h } from '../../ui/tap';
import { dur, wait } from '../../core/time';
import { countWord, doneOf, Feeding, LEVELS, makeRound, promptOf, tooManyOf, type FeedRound } from './logic';
import './nourris.css';

export const ROUNDS = 5;

/** Un gâteau d'anniversaire sans bougie, en pièces : assiette, deux étages, glaçage, vermicelles. */
const CAKE = `
<svg class="nr-cake" viewBox="0 0 200 170" aria-hidden="true">
  <ellipse class="nr-cake-plate" cx="100" cy="156" rx="96" ry="12"/>
  <rect class="nr-cake-base" x="22" y="86" width="156" height="66" rx="14"/>
  <rect class="nr-cake-band" x="22" y="114" width="156" height="10"/>
  <path class="nr-cake-icing" d="M22 100 C22 86 30 80 44 80 L156 80 C170 80 178 86 178 100 L178 104 Q169 116 160 104 Q151 118 142 104 Q133 116 124 104 Q115 118 106 104 Q97 116 88 104 Q79 118 70 104 Q61 116 52 104 Q43 118 34 104 Q28 112 22 104 Z"/>
  <rect class="nr-cake-top" x="46" y="30" width="108" height="56" rx="12"/>
  <path class="nr-cake-icing" d="M46 42 C46 32 52 28 60 28 L140 28 C148 28 154 32 154 42 L154 48 Q147 58 140 48 Q133 60 126 48 Q119 58 112 48 Q105 60 98 48 Q91 58 84 48 Q77 60 70 48 Q63 58 56 48 Q51 54 46 48 Z"/>
  <g class="nr-cake-dots">
    <rect x="62" y="64" width="10" height="4" rx="2" transform="rotate(-30 67 66)"/>
    <rect x="96" y="70" width="10" height="4" rx="2" transform="rotate(25 101 72)"/>
    <rect x="128" y="62" width="10" height="4" rx="2" transform="rotate(-20 133 64)"/>
    <rect x="44" y="132" width="10" height="4" rx="2" transform="rotate(30 49 134)"/>
    <rect x="86" y="136" width="10" height="4" rx="2" transform="rotate(-25 91 138)"/>
    <rect x="148" y="132" width="10" height="4" rx="2" transform="rotate(20 153 134)"/>
  </g>
</svg>`;

interface Item {
  el: HTMLButtonElement;
  used: boolean;
}

/** Grille du plateau : la plus grande taille de case qui loge `n` aliments. */
function layoutTray(tray: HTMLElement, n: number): void {
  const W = tray.clientWidth;
  const H = tray.clientHeight;
  if (W <= 0 || H <= 0) return;
  let best = { s: 0, c: 1 };
  for (let c = 1; c <= n; c++) {
    const r = Math.ceil(n / c);
    const s = Math.min(W / c, H / r);
    if (s > best.s) best = { s, c };
  }
  tray.style.setProperty('--is', `${Math.floor(best.s)}px`);
  tray.style.gridTemplateColumns = `repeat(${best.c}, var(--is))`;
}

const game: CustomGame = {
  type: 'custom',
  id: 'nourris',
  title: "Nourris l'animal",
  icon: '🦒',
  kind: 'earn',
  skill: {
    id: 'compter',
    label: "Compter (nourris l'animal)",
    levels: LEVELS.map((l) => `de ${l.min} à ${l.max}`),
  },

  start(ctx: GameContext) {
    ctx.setStars(ROUNDS);
    const wrap = h('div', 'nr-wrap');
    const left = h('div', 'nr-left');
    const bubble = h('div', 'nr-bubble');
    const eater = h('button', 'nr-eater');
    eater.type = 'button';
    const trayBox = h('div', 'nr-tray-box');
    const tray = h('div', 'nr-tray');
    trayBox.append(tray);
    left.append(bubble, eater);
    wrap.append(left, trayBox);
    ctx.stage.append(wrap);

    let items: Item[] = [];
    const ro = new ResizeObserver(() => layoutTray(tray, items.length));
    ro.observe(trayBox);

    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, dur(ms)));
    let idleTimer = 0;
    let prompt = '';

    const sayPrompt = () => {
      if (ctx.over || !prompt) return;
      void ctx.voice.say(prompt);
      hop(eater.firstElementChild as HTMLElement | null);
    };
    onTap(eater, sayPrompt, { cooldown: 600 });
    // Le haut-parleur du socle ne répète que les consignes des jeux « choisis parmi N » :
    // on lui branche la nôtre (besoin du socle signalé : ctx.setPrompt).
    const speaker = ctx.stage.parentElement?.querySelector<HTMLElement>('.game-top .icon-btn');
    const offSpeaker = speaker ? onTap(speaker, sayPrompt) : undefined;

    // ---------- petites animations par pièces ----------
    function hop(el: HTMLElement | null, big = false): void {
      el?.animate(
        [
          { transform: 'translateY(0) scale(1)' },
          { transform: `translateY(${big ? -18 : -8}%) scale(${big ? 1.1 : 1.04}, ${big ? 0.95 : 1})`, offset: 0.4 },
          { transform: 'translateY(0) scale(1.06, 0.94)', offset: 0.75 },
          { transform: 'translateY(0) scale(1)' },
        ],
        { duration: dur(big ? 650 : 420), easing: 'ease-out' },
      );
    }
    function chomp(el: HTMLElement | null, times = 1): Promise<void> {
      if (!el) return Promise.resolve();
      const kf: Keyframe[] = [{ transform: 'scale(1)' }];
      for (let i = 0; i < times; i++) {
        kf.push({ transform: 'scale(1.08, 0.88)' }, { transform: 'scale(0.97, 1.05)' });
      }
      kf.push({ transform: 'scale(1)' });
      return el.animate(kf, { duration: dur(260 * times), easing: 'ease-in-out' }).finished.then(() => undefined, () => undefined);
    }
    function shake(el: HTMLElement | null): Promise<void> {
      if (!el) return Promise.resolve();
      return el
        .animate(
          [
            { transform: 'rotate(0)' },
            { transform: 'rotate(-9deg)' },
            { transform: 'rotate(9deg)' },
            { transform: 'rotate(-6deg)' },
            { transform: 'rotate(5deg)' },
            { transform: 'rotate(0)' },
          ],
          { duration: dur(800), easing: 'ease-in-out' },
        )
        .finished.then(() => undefined, () => undefined);
    }
    /** Petits cœurs (ou étincelles) qui montent de l'animal. */
    function joy(emoji: string, n: number): void {
      const er = eater.getBoundingClientRect();
      const sr = ctx.stage.getBoundingClientRect();
      for (let i = 0; i < n; i++) {
        const f = h('span', 'nr-fx', emoji);
        const x = er.left - sr.left + er.width * (0.2 + 0.6 * ctx.rng.next());
        const y = er.top - sr.top + er.height * 0.3;
        f.style.left = `${x}px`;
        f.style.top = `${y}px`;
        ctx.stage.append(f);
        const dx = (ctx.rng.next() - 0.5) * 120;
        f.animate(
          [
            { transform: 'translate(-50%, -50%) scale(.3)', opacity: 0 },
            { transform: 'translate(-50%, -50%) scale(1.1)', opacity: 1, offset: 0.2 },
            { transform: `translate(calc(-50% + ${dx}%), -260%) scale(.9)`, opacity: 0 },
          ],
          { duration: dur(1300 + i * 90), delay: dur(i * 90), easing: 'ease-out', fill: 'both' },
        ).finished.then(() => f.remove(), () => f.remove());
      }
    }

    /** Fait voler un aliment de `from` vers `to` (points dans la scène), en arc. */
    function fly(emoji: string, from: DOMRect, to: { x: number; y: number }, endScale: number, back = false): Promise<void> {
      const sr = ctx.stage.getBoundingClientRect();
      const f = h('span', 'nr-fly', emoji);
      f.style.setProperty('--fs', `${from.height}px`);
      ctx.stage.append(f);
      const sx = from.left + from.width / 2 - sr.left;
      const sy = from.top + from.height / 2 - sr.top;
      const [ax, ay, bx, by] = back ? [to.x, to.y, sx, sy] : [sx, sy, to.x, to.y];
      const [as, bs] = back ? [endScale, 1] : [1, endScale];
      const top = Math.min(ay, by) - sr.height * 0.18;
      const anim = f.animate(
        [
          { transform: `translate(${ax}px, ${ay}px) translate(-50%, -50%) scale(${as})` },
          { transform: `translate(${(ax + bx) / 2}px, ${top}px) translate(-50%, -50%) scale(${Math.max(as, bs) * 1.15}) rotate(${back ? -20 : 20}deg)`, offset: 0.5 },
          { transform: `translate(${bx}px, ${by}px) translate(-50%, -50%) scale(${bs})` },
        ],
        { duration: dur(520), easing: 'ease-in-out', fill: 'both' },
      );
      return anim.finished.then(() => f.remove(), () => f.remove());
    }

    function mouthPoint(): { x: number; y: number } {
      const sr = ctx.stage.getBoundingClientRect();
      const r = (eater.firstElementChild as HTMLElement).getBoundingClientRect();
      return { x: r.left + r.width / 2 - sr.left, y: r.top + r.height * 0.62 - sr.top };
    }

    // ---------- une manche ----------
    function playRound(round: FeedRound, index: number): Promise<void> {
      return new Promise((resolve) => {
        const { scene, target } = round;
        const feed = new Feeding(target);
        prompt = promptOf(round);
        wrap.dataset.round = String(index);
        wrap.dataset.target = String(target);
        wrap.dataset.given = '0';
        wrap.dataset.scene = scene.id;

        // la bulle : le chiffre, puis une case fantôme par aliment voulu (rangées de 5)
        bubble.textContent = '';
        bubble.classList.toggle('is-many', target > 5);
        const num = h('span', 'nr-num', String(target));
        const ghosts = h('div', 'nr-ghosts');
        const ghostEls: HTMLElement[] = [];
        for (let i = 0; i < target; i++) {
          const g = h('span', 'nr-ghost', scene.food.emoji);
          g.style.setProperty('--i', String(i));
          ghosts.append(g);
          ghostEls.push(g);
        }
        bubble.append(num, ghosts);

        // celui qui mange
        eater.textContent = '';
        eater.dataset.kind = scene.eater.kind;
        eater.setAttribute('aria-label', scene.eater.name);
        // le gâteau est dessiné (l'emoji 🎂 porte déjà des bougies : il fausserait le compte)
        const face = h('span', 'nr-face', scene.eater.kind === 'top' ? CAKE : scene.eater.emoji);
        const top = h('span', 'nr-top'); // les bougies posées sur le gâteau
        face.append(top); // les bougies bougent avec le gâteau
        eater.append(face);
        face.animate(
          [
            { transform: 'translateX(-60%) scale(.6)', opacity: 0 },
            { transform: 'translateX(4%) scale(1.05)', opacity: 1, offset: 0.7 },
            { transform: 'translateX(0) scale(1)', opacity: 1 },
          ],
          { duration: dur(600), easing: 'ease-out' },
        );
        bubble.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], {
          duration: dur(450),
          delay: dur(250),
          easing: 'cubic-bezier(.3, 1.4, .5, 1)',
          fill: 'backwards',
        });

        // le plateau
        tray.textContent = '';
        items = Array.from({ length: round.tray }, (_, i) => {
          const el = h('button', 'nr-item', `<span>${scene.food.emoji}</span>`);
          el.type = 'button';
          el.setAttribute('aria-label', scene.food.name);
          el.style.setProperty('--i', String(i));
          tray.append(el);
          return { el, used: false };
        });
        layoutTray(tray, items.length);

        const placed: HTMLElement[] = [];
        let fullTimer = 0;
        let extraPending = false;
        let ended = false;

        const resetIdle = () => {
          clearTimeout(idleTimer);
          idleTimer = window.setTimeout(() => {
            if (ctx.over || feed.closed) return;
            const next = items.find((it) => !it.used);
            next?.el.classList.remove('is-hint');
            void next?.el.offsetWidth;
            next?.el.classList.add('is-hint');
            sayPrompt();
            resetIdle();
          }, dur(8000));
        };

        const placeCandle = (): HTMLElement => {
          const c = h('span', 'nr-candle', scene.food.emoji);
          top.append(c);
          placed.push(c);
          spreadCandles();
          return c;
        };
        // 5 bougies sur l'étage du haut, les suivantes sur l'étage du bas (plus large)
        const ROWS = [
          { y: 0.19, x0: 0.3, x1: 0.7 },
          { y: 0.5, x0: 0.17, x1: 0.83 },
        ];
        const spreadCandles = () => {
          const rows = [placed.slice(0, 5), placed.slice(5)];
          rows.forEach((list, r) => {
            const { y, x0, x1 } = ROWS[r];
            list.forEach((c, i) => {
              c.style.setProperty('--x', String(list.length === 1 ? 0.5 : x0 + ((x1 - x0) * i) / (list.length - 1)));
              c.style.setProperty('--y', String(y));
            });
          });
        };
        const landing = (): { x: number; y: number } => {
          if (scene.eater.kind === 'mouth') return mouthPoint();
          const sr = ctx.stage.getBoundingClientRect();
          const r = face.getBoundingClientRect();
          const row = ROWS[placed.length < 5 ? 0 : 1];
          return { x: r.left + r.width / 2 - sr.left, y: r.top + r.height * (row.y - 0.08) - sr.top };
        };

        const crunch = async () => {
          if (ended || ctx.over) return;
          ended = true;
          clearTimeout(idleTimer);
          const clean = feed.close();
          items.forEach((it) => it.el.classList.add('is-done'));
          bubble.classList.add('is-full');
          ctx.sound.tone(220, 0.08, 'square', 0.04, 140);
          ctx.sound.tone(200, 0.08, 'square', 0.04, 120, 0.25);
          ctx.sound.tone(240, 0.08, 'square', 0.04, 150, 0.5);
          const said = ctx.voice.say(doneOf(round));
          ghostEls.forEach((g, i) =>
            g.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], {
              duration: dur(380),
              delay: dur(i * 70),
            }),
          );
          await chomp(face, scene.eater.kind === 'mouth' ? 3 : 1);
          if (ctx.over) return;
          if (clean) ctx.success(String(target));
          else ctx.error(String(target));
          ctx.roundWon();
          ctx.sound.play('bravo');
          hop(face, true);
          joy(scene.eater.kind === 'mouth' ? '❤️' : '✨', 6);
          void ctx.dragon.happy();
          await said;
          if (ctx.over) return;
          if (scene.eater.sound) ctx.sound.animal(scene.eater.sound);
          await wait(1100);
          resolve();
        };

        const tapItem = async (it: Item) => {
          if (ctx.over || it.used || ended) return;
          const res = feed.give();
          if (res === 'refused') return;
          resetIdle();
          it.used = true;
          const from = it.el.getBoundingClientRect();
          it.el.classList.add('is-gone');
          ctx.sound.play('pop');
          const to = landing();
          const endScale = scene.eater.kind === 'mouth' ? 0.3 : 0.5;

          if (res === 'extra') {
            extraPending = true;
            clearTimeout(fullTimer);
            await fly(scene.food.emoji, from, to, endScale);
            if (ctx.over) return;
            const extra = scene.eater.kind === 'top' ? placeCandle() : null;
            await wait(350);
            const said = ctx.voice.say(tooManyOf(round));
            await shake(face);
            await said;
            if (ctx.over) return;
            // il la rend : elle revole à sa place sur le plateau
            extra?.remove();
            if (extra) placed.splice(placed.indexOf(extra), 1);
            spreadCandles();
            ctx.sound.play('whoosh');
            await fly(scene.food.emoji, it.el.getBoundingClientRect(), landing(), endScale, true);
            it.el.classList.remove('is-gone');
            it.used = false;
            await wait(300);
            void crunch();
            return;
          }

          const k = feed.given;
          wrap.dataset.given = String(k);
          await fly(scene.food.emoji, from, to, endScale);
          if (ctx.over || ended) return;
          if (scene.eater.kind === 'top') placeCandle();
          ghostEls[k - 1]?.classList.add('is-on');
          ctx.sound.tone(380 + k * 60, 0.12, 'sine', 0.14, 0);
          void chomp(face);
          void ctx.voice.say(countWord(k, scene.food));
          if (res === 'full') {
            // un petit moment avant de croquer : une de trop reste possible (et sans échec)
            fullTimer = window.setTimeout(() => {
              if (!extraPending) void crunch();
            }, dur(1300));
            timers.push(fullTimer);
          }
        };

        items.forEach((it) => onTap(it.el, () => void tapItem(it), { cooldown: 120 }));

        later(() => {
          sayPrompt();
          resetIdle();
        }, 700);
      });
    }

    void (async () => {
      let prev: FeedRound | undefined;
      for (let i = 0; i < ROUNDS && !ctx.over; i++) {
        const round = makeRound(ctx.level, ctx.rng, prev);
        prev = round;
        await playRound(round, i + 1);
      }
      if (!ctx.over) ctx.finish();
    })();

    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(idleTimer);
      ro.disconnect();
      offSpeaker?.();
    };
  },
};

export default game;
