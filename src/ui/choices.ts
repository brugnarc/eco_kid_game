// « Choisis parmi N » : de grosses cibles qui remplissent la place disponible,
// s'adaptent au nombre de choix et à l'écran (téléphone en paysage, tablette).
// Réactions : tremblement doux (erreur), brillance (indice), saut ou éclat (réussite).

import type { ChoiceItem, Visual } from '../core/types';
import { h, onTap } from './tap';

export type ChoiceLook = 'bubble' | 'card';

/** Taille minimale d'une cible (≈ 2 cm) et maximale (au-delà, ça ne sert à rien). */
const MIN = 76;
const MAX = 260;

export function renderVisual(el: HTMLElement, v: Visual): void {
  el.textContent = '';
  if ('emoji' in v) el.append(h('span', 'vis-emoji', v.emoji));
  else if ('text' in v) el.append(h('span', 'vis-text', v.text));
  else if ('color' in v) {
    const s = h('span', 'vis-swatch');
    s.style.background = v.color;
    el.append(s);
  } else v.render(el);
}

/** Meilleure grille pour n cibles carrées dans W×H. */
export function bestGrid(n: number, W: number, H: number, gap: number): { cols: number; size: number } {
  let best = { cols: 1, size: 0 };
  for (let c = 1; c <= n; c++) {
    const r = Math.ceil(n / c);
    if (c > 1 && Math.ceil(n / (c - 1)) === r) continue; // même nombre de lignes avec moins de colonnes
    const size = Math.min((W - gap * (c - 1)) / c, (H - gap * (r - 1)) / r);
    if (size > best.size) best = { cols: c, size };
  }
  return { cols: best.cols, size: Math.max(Math.min(best.size, MAX), Math.min(MIN, best.size)) };
}

export interface ChoiceBoard {
  el: HTMLElement;
  button(id: string): HTMLElement | undefined;
  wobble(id: string): void;
  glow(id: string): void;
  win(id: string): void;
  setEnabled(on: boolean): void;
  destroy(): void;
}

export function createChoices(items: ChoiceItem[], look: ChoiceLook, onPick: (id: string, el: HTMLElement) => void): ChoiceBoard {
  const wrap = h('div', `choices look-${look}`);
  const grid = h('div', 'choices-grid');
  wrap.append(grid);
  let enabled = true;
  const buttons = new Map<string, HTMLElement>();
  // ordre des couleurs de bulles mélangé par manche (déterminé par les ids)
  items.forEach((item, i) => {
    const b = h('button', 'choice');
    b.type = 'button';
    b.dataset.id = item.id;
    b.setAttribute('aria-label', item.name ?? item.id);
    b.style.setProperty('--tint', `var(--bubble-${(i % 6) + 1})`);
    b.style.setProperty('--i', String(i));
    const face = h('span', 'choice-face');
    renderVisual(face, item.visual);
    b.append(face);
    onTap(b, () => {
      if (enabled) onPick(item.id, b);
    });
    buttons.set(item.id, b);
    grid.append(b);
  });

  const layout = () => {
    const W = wrap.clientWidth;
    const H = wrap.clientHeight;
    if (W <= 0 || H <= 0) return;
    const gap = Math.max(16, Math.min(W, H) * 0.08);
    const { cols, size } = bestGrid(items.length, W, H, gap);
    // 85 % de la place : la brillance et le saut ne débordent pas sur la voisine
    grid.style.setProperty('--cs', `${Math.max(MIN, size * 0.85)}px`);
    grid.style.setProperty('--gap', `${gap}px`);
    grid.style.gridTemplateColumns = `repeat(${cols}, var(--cs))`;
  };
  const ro = new ResizeObserver(layout);
  ro.observe(wrap);

  const replay = (b: HTMLElement, cls: string) => {
    b.classList.remove(cls);
    void b.offsetWidth;
    b.classList.add(cls);
  };

  return {
    el: wrap,
    button: (id) => buttons.get(id),
    wobble: (id) => {
      const b = buttons.get(id);
      if (b) replay(b, 'is-wobble');
    },
    glow: (id) => buttons.get(id)?.classList.add('is-glow'),
    win: (id) => {
      const b = buttons.get(id);
      if (!b) return;
      b.classList.remove('is-glow');
      replay(b, 'is-win');
      for (const [k, other] of buttons) if (k !== id) other.classList.add('is-dim');
    },
    setEnabled: (on) => {
      enabled = on;
    },
    destroy: () => ro.disconnect(),
  };
}
