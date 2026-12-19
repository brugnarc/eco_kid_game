// Lavage de voiture, jeu pour s'amuser (1 pièce).
// La voiture (ou le chien, ou le trésor sous le sable) est couverte de boue, un calque canvas.
// Arthur frotte avec le doigt pour l'effacer : c'est le seul jeu où l'on glisse, et c'est du
// frottement libre (pas de glisser-déposer). Mousse et petits « squick » pendant qu'il frotte ;
// à 90 % nettoyée, elle brille et klaxonne (le chien aboie, le trésor scintille).

import type { CustomGame, GameContext } from '../../core/types';
import { createChoices } from '../../ui/choices';
import { h } from '../../ui/tap';
import { dur, wait } from '../../core/time';
import { BRUSH, CLEAN_AT, LH, LW, Mud, VARIANTS, makeBlobs, type Blob, type Variant } from './mud';
import './lavage.css';

function css(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

const CAR = `<svg class="lav-car" viewBox="0 0 ${LW} ${LH}">
  <ellipse class="lav-shadow" cx="205" cy="238" rx="170" ry="12"/>
  <path class="lav-body" d="M40 190 Q40 150 80 145 L120 140 L160 85 Q168 75 185 75 L270 75 Q285 75 295 88 L330 140 L350 143 Q372 148 372 180 L372 195 Q372 208 360 208 L52 208 Q40 208 40 196 Z"/>
  <path class="lav-glass" d="M172 135 L190 95 L228 95 L228 135 Z M240 135 L240 95 L270 95 Q278 95 283 102 L308 135 Z"/>
  <path class="lav-ink" d="M234 140 L234 200 M250 152 L266 152"/>
  <circle class="lav-wheel" cx="110" cy="208" r="36"/>
  <circle class="lav-hub" cx="110" cy="208" r="14"/>
  <circle class="lav-wheel" cx="300" cy="208" r="36"/>
  <circle class="lav-hub" cx="300" cy="208" r="14"/>
  <circle class="lav-light" cx="358" cy="166" r="10"/>
  <circle class="lav-back" cx="50" cy="166" r="8"/>
  <path class="lav-ink" d="M328 188 Q344 198 360 188"/>
</svg>`;

const LOOK: Record<Variant, { emoji: string; name: string; prompt: string; done: string }> = {
  voiture: { emoji: '🚗', name: 'la voiture', prompt: 'Oh, la voiture est toute sale ! Frotte avec ton doigt !', done: 'Elle est toute propre !' },
  chien: { emoji: '🐶', name: 'le chien', prompt: 'Le chien a joué dans la boue ! Frotte pour le laver !', done: 'Il est tout propre !' },
  tresor: { emoji: '💎', name: 'le trésor', prompt: 'Il y a un trésor sous le sable ! Frotte pour le trouver !', done: 'Un trésor !' },
};

const game: CustomGame = {
  type: 'custom',
  id: 'lavage',
  title: 'Lavage de voiture',
  icon: '🧽',
  kind: 'fun',
  price: 1,

  start(ctx: GameContext) {
    const wrap = h('div', 'lav-wrap');
    ctx.stage.append(wrap);
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, dur(ms)));
    const cleanups: (() => void)[] = [];

    // ---- 1. que lave-t-on ? ----
    const pickArea = h('div', 'lav-pick');
    wrap.append(pickArea);
    const board = createChoices(
      VARIANTS.map((v) => ({ id: v, name: LOOK[v].name, visual: { emoji: LOOK[v].emoji } })),
      'card',
      (id) => {
        if (ctx.over) return;
        board.setEnabled(false);
        board.win(id);
        ctx.sound.play('pop');
        later(() => {
          board.destroy();
          pickArea.remove();
          wash(id as Variant);
        }, 600);
      },
    );
    pickArea.append(board.el);
    cleanups.push(() => board.destroy());
    ctx.setPrompt("Qu'est-ce qu'on lave ?");
    later(() => void ctx.voice.say("Qu'est-ce qu'on lave ?"), 300);

    // ---- 2. frotter ----
    const wash = (variant: Variant) => {
      wrap.dataset.variant = variant;
      const blobs = makeBlobs(variant, ctx.rng);
      const mud = new Mud(blobs);
      const box = h('div', `lav-box is-${variant}`);
      const thing = h('div', 'lav-thing');
      if (variant === 'voiture') thing.innerHTML = CAR;
      else if (variant === 'chien') thing.innerHTML = '<span class="lav-emoji">🐕</span>';
      else thing.innerHTML = '<span class="lav-gem is-a">💎</span><span class="lav-emoji">👑</span><span class="lav-gem is-b">🪙</span><span class="lav-gem is-c">💍</span>';
      const cv = document.createElement('canvas');
      cv.className = 'lav-mud';
      const fx = h('div', 'lav-fx');
      const hint = h('div', 'lav-hint', '👆');
      box.append(thing, cv, fx, hint);
      wrap.append(box);
      const g = cv.getContext('2d')!;
      const sand = variant === 'tresor';
      const C = {
        base: css(sand ? '--billes-sand' : '--c-marron'),
        dark: css(sand ? '--sun-deep' : '--coin-ink'),
        light: css(sand ? '--coin-light' : '--sun-edge'),
      };

      // le canvas suit la taille de la boîte ; la boue est redessinée puis les frottements rejoués
      let scale = 1;
      const strokes: [number, number, number, number][] = [];
      const paintMud = (list: Blob[]) => {
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = C.base;
        for (const b of list) {
          g.beginPath();
          g.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          g.fill();
        }
        // grain : petites taches plus sombres et plus claires dans les grosses taches
        const pr = { s: 7 };
        const rnd = () => ((pr.s = (pr.s * 9301 + 49297) % 233280) / 233280);
        for (const b of list) {
          if (b.r < 20) continue;
          for (let i = 0; i < 4; i++) {
            const a = rnd() * Math.PI * 2;
            const d = rnd() * b.r * 0.6;
            g.fillStyle = i % 2 ? C.dark : C.light;
            g.globalAlpha = sand ? 0.5 : 0.35;
            g.beginPath();
            g.arc(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, 2 + rnd() * (sand ? 3 : 7), 0, Math.PI * 2);
            g.fill();
          }
        }
        g.globalAlpha = 1;
      };
      const erase = (ax: number, ay: number, bx: number, by: number) => {
        g.globalCompositeOperation = 'destination-out';
        g.lineCap = 'round';
        g.lineWidth = BRUSH * 2;
        g.beginPath();
        g.moveTo(ax, ay);
        g.lineTo(bx + 0.01, by);
        g.stroke();
        g.globalCompositeOperation = 'source-over';
      };
      const redraw = () => {
        // taille sans transformation (la boîte entre en grossissant : getBoundingClientRect
        // rendrait un canvas minuscule, flou une fois étiré)
        const r = { width: cv.clientWidth, height: cv.clientHeight };
        if (!r.width) return;
        const dpr = Math.min(devicePixelRatio || 1, 2);
        cv.width = Math.round(r.width * dpr);
        cv.height = Math.round(r.height * dpr);
        scale = r.width / LW;
        g.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
        paintMud(blobs);
        for (const s of strokes) erase(...s);
      };
      const ro = new ResizeObserver(redraw);
      ro.observe(box);
      ctx.dragon.freeze(); // évite 7 boucles SVG derrière le canvas pendant le frottage
      cleanups.push(() => {
        ro.disconnect();
        cv.width = 0;
        cv.height = 0;
      });
      redraw();

      // ---- le doigt ----
      let last: [number, number] | null = null;
      let pid = -1;
      let lastSound = 0;
      let lastFoam = 0;
      let done = false;
      const toLogic = (e: PointerEvent): [number, number] => {
        const r = cv.getBoundingClientRect();
        return [((e.clientX - r.left) / r.width) * LW, ((e.clientY - r.top) / r.height) * LH];
      };
      const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      const foam = (x: number, y: number) => {
        if (reducedMotion) return;
        const b = h('span', 'lav-foam');
        b.style.left = `${(x / LW) * 100}%`;
        b.style.top = `${(y / LH) * 100}%`;
        b.style.setProperty('--s', String(0.6 + ctx.rng.next() * 0.8));
        b.style.setProperty('--dx', String(ctx.rng.int(-60, 60)));
        fx.append(b);
        b.addEventListener('animationend', () => b.remove(), { once: true });
        later(() => b.remove(), 1200);
      };
      const rubTo = (x: number, y: number) => {
        const [ax, ay] = last ?? [x, y];
        const got = mud.rubLine(ax, ay, x, y);
        if (got > 0 || strokes.length < 4) strokes.push([ax, ay, x, y]);
        erase(ax, ay, x, y);
        last = [x, y];
        const now = performance.now();
        if (now - lastFoam > 70) {
          lastFoam = now;
          foam(x, y);
        }
        if (got && now - lastSound > 140) {
          lastSound = now;
          ctx.sound.tone(700 + ctx.rng.next() * 500, 0.07, 'sine', 0.05, 1100 + ctx.rng.next() * 400);
        }
        wrap.dataset.clean = String(Math.round(mud.clean * 100));
        if (!done && mud.clean >= CLEAN_AT) void shine();
      };
      // le doigt est suivi sur tout l'écran de jeu : il peut partir d'un bord ou d'un coin arrondi
      wrap.addEventListener('pointerdown', (e) => {
        if (done || ctx.over || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
        if (e.pointerType === 'touch' && (e.width > 110 || e.height > 110)) return;
        e.preventDefault();
        pid = e.pointerId;
        try { wrap.setPointerCapture(e.pointerId); } catch { /* rien */ }
        hint.classList.add('is-off');
        last = null;
        rubTo(...toLogic(e));
      });
      wrap.addEventListener('pointermove', (e) => {
        if (done || ctx.over || e.pointerId !== pid) return;
        e.preventDefault();
        rubTo(...toLogic(e));
      });
      const up = (e: PointerEvent) => {
        if (e.pointerId === pid) {
          pid = -1;
          last = null;
        }
      };
      wrap.addEventListener('pointerup', up);
      wrap.addEventListener('pointercancel', up);
      const noTouch = (e: TouchEvent) => e.preventDefault();
      wrap.addEventListener('touchstart', noTouch, { passive: false });
      wrap.addEventListener('touchmove', noTouch, { passive: false });

      ctx.setPrompt(LOOK[variant].prompt);
      void ctx.voice.say(LOOK[variant].prompt);
      // il n'a pas encore frotté : on le lui redit une fois
      later(() => {
        if (!ctx.over && !strokes.length) void ctx.voice.say('Frotte, frotte !');
      }, 9000);

      // ---- 3. tout propre ----
      const shine = async () => {
        done = true;
        box.classList.add('is-clean');
        void ctx.dragon.happy();
        for (let i = 0; i < 9; i++) {
          const s = h('span', 'lav-sparkle', '✨');
          s.style.left = `${10 + ctx.rng.next() * 80}%`;
          s.style.top = `${10 + ctx.rng.next() * 75}%`;
          s.style.setProperty('--i', String(i));
          fx.append(s);
        }
        ctx.sound.play('sparkle');
        await wait(500);
        if (ctx.over) return;
        if (variant === 'voiture') {
          // pouet pouet !
          ctx.sound.tone(440, 0.18, 'square', 0.07);
          ctx.sound.tone(349, 0.28, 'square', 0.07, 0, 0.2);
          ctx.sound.tone(440, 0.18, 'square', 0.07, 0, 0.65);
          ctx.sound.tone(349, 0.28, 'square', 0.07, 0, 0.85);
        } else if (variant === 'chien') ctx.sound.animal('chien');
        else ctx.sound.play('bravo');
        await wait(1200);
        if (ctx.over) return;
        await ctx.voice.say(LOOK[variant].done);
        await wait(800);
        if (!ctx.over) ctx.finish();
      };
    };

    return () => {
      timers.forEach(clearTimeout);
      cleanups.forEach((f) => f());
    };
  },
};

export default game;
