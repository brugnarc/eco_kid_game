// La tirelire (un cochon rose) et les pièces dessinées (les dollarinos).
// - createPiggy() : la tirelire + la pile de pièces qui montre le solde ;
// - makeCoin() : une pièce ;
// - flyCoin() : une pièce qui vole en arc d'un point à un autre de l'écran.

import { h } from './tap';
import { dur } from '../core/time';

const PIG = `<svg viewBox="0 0 220 170" class="piggy-svg" aria-hidden="true">
  <path class="pig-tail" d="M28 88 C10 84 10 66 22 66 C32 66 30 80 20 80" fill="none" stroke="var(--pig-edge)" stroke-width="5" stroke-linecap="round"/>
  <rect x="48" y="128" width="22" height="30" rx="9" fill="var(--pig-edge)"/>
  <rect x="132" y="128" width="22" height="30" rx="9" fill="var(--pig-edge)"/>
  <ellipse cx="105" cy="95" rx="80" ry="58" fill="var(--pig)" stroke="var(--pig-edge)" stroke-width="5"/>
  <rect x="70" y="128" width="22" height="30" rx="9" fill="var(--pig)" stroke="var(--pig-edge)" stroke-width="4"/>
  <rect x="152" y="126" width="22" height="30" rx="9" fill="var(--pig)" stroke="var(--pig-edge)" stroke-width="4"/>
  <path d="M128 48 L140 20 L156 50 Z" fill="var(--pig)" stroke="var(--pig-edge)" stroke-width="5" stroke-linejoin="round"/>
  <path d="M136 46 L141 32 L148 47 Z" fill="var(--pig-light)"/>
  <ellipse cx="72" cy="66" rx="26" ry="12" fill="var(--pig-light)" transform="rotate(-18 72 66)" opacity=".8"/>
  <rect class="pig-slot" x="84" y="36" width="44" height="9" rx="4.5" fill="var(--pig-ink)"/>
  <ellipse cx="190" cy="96" rx="18" ry="22" fill="var(--pig-light)" stroke="var(--pig-edge)" stroke-width="5"/>
  <ellipse cx="185" cy="90" rx="3.5" ry="5" fill="var(--pig-ink)"/><ellipse cx="195" cy="100" rx="3.5" ry="5" fill="var(--pig-ink)"/>
  <circle cx="158" cy="76" r="7" fill="var(--pig-ink)"/><circle cx="160.5" cy="73.5" r="2.4" fill="var(--white)"/>
  <ellipse cx="160" cy="104" rx="9" ry="6" fill="var(--bubble-1)" opacity=".45"/>
</svg>`;

/** Une pièce : un disque doré avec une étoile en relief. */
export function makeCoin(cls = ''): HTMLElement {
  const c = h('span', `coin ${cls}`.trim(), '<span class="coin-star">★</span>');
  c.setAttribute('aria-hidden', 'true');
  return c;
}

export interface Point {
  x: number;
  y: number;
}

export function centerOf(el: Element): Point {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/** Fait voler une pièce de `from` à `to` (coordonnées écran), en arc. */
export function flyCoin(from: Point, to: Point, ms = 650, lift = 0.35): Promise<void> {
  const c = makeCoin('coin-fly');
  document.body.append(c);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const up = Math.max(60, Math.abs(dx) * lift);
  const a = c.animate(
    [
      { transform: `translate(${from.x}px, ${from.y}px) translate(-50%,-50%) scale(.6)`, offset: 0 },
      { transform: `translate(${from.x + dx * 0.5}px, ${from.y + dy * 0.5 - up}px) translate(-50%,-50%) scale(1.15) rotate(200deg)`, offset: 0.5 },
      { transform: `translate(${to.x}px, ${to.y}px) translate(-50%,-50%) scale(.7) rotate(400deg)`, offset: 1 },
    ],
    { duration: dur(ms), easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards' },
  );
  return a.finished.then(
    () => c.remove(),
    () => c.remove(),
  );
}

export interface Piggy {
  el: HTMLElement;
  /** Le point de la fente, en coordonnées écran. */
  slot(): Point;
  setCoins(n: number): void;
  /** Petit sursaut (une pièce vient d'entrer ou de sortir). */
  bump(): void;
  /** Se dandine (« touche-moi ! »). */
  wiggle(): void;
}

/** Au-delà, la pile ne grandit plus (un badge chiffré pour l'adulte). */
const PILE_MAX = 30;

export function createPiggy(opts: { pile?: boolean } = {}): Piggy {
  const el = h('div', 'piggy');
  const body = h('div', 'piggy-body', PIG);
  el.append(body);
  const pile = h('div', 'coin-pile');
  const badge = h('span', 'coin-badge');
  if (opts.pile !== false) el.append(pile);
  const slotEl = body.querySelector('.pig-slot')!;
  return {
    el,
    slot: () => centerOf(slotEl),
    setCoins(n: number) {
      pile.textContent = '';
      pile.dataset.coins = String(n);
      const shown = Math.min(n, PILE_MAX);
      for (let i = 0; i < shown; i++) pile.append(makeCoin('coin-small'));
      if (n > PILE_MAX) {
        badge.textContent = String(n);
        pile.append(badge);
      }
      el.setAttribute('aria-label', `Tirelire : ${n} pièce${n > 1 ? 's' : ''}`);
    },
    bump() {
      body.animate(
        [{ transform: 'scale(1,1)' }, { transform: 'scale(1.08,.92)' }, { transform: 'scale(.96,1.05)' }, { transform: 'scale(1,1)' }],
        { duration: dur(320), easing: 'ease-out' },
      );
    },
    wiggle() {
      body.animate(
        [{ transform: 'rotate(0)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(0)' }],
        { duration: dur(600), easing: 'ease-in-out' },
      );
    },
  };
}
