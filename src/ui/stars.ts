// La rangée d'étoiles : la fin de partie se voit (5 étoiles qui se remplissent).

import { h } from './tap';

const STAR = '<svg viewBox="0 0 100 100"><path d="M50 6 L62 37 L95 38 L69 58 L79 91 L50 72 L21 91 L31 58 L5 38 L38 37 Z" stroke-linejoin="round"/></svg>';

export interface Stars {
  el: HTMLElement;
  setTotal(n: number): void;
  fill(): void;
  readonly filled: number;
}

export function createStars(total = 5): Stars {
  const el = h('div', 'stars');
  el.setAttribute('aria-hidden', 'true');
  let filled = 0;
  const draw = (n: number) => {
    el.textContent = '';
    for (let i = 0; i < n; i++) el.append(h('span', 'star', STAR));
    filled = 0;
  };
  draw(total);
  return {
    el,
    setTotal: draw,
    fill() {
      const s = el.children[filled] as HTMLElement | undefined;
      if (!s) return;
      s.classList.add('is-on');
      filled++;
    },
    get filled() {
      return filled;
    },
  };
}
