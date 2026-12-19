// Le visage de « Montre-moi » : un grand visage dessiné en SVG (280 × 240) dont chaque partie
// (yeux, nez, bouche, oreilles) est une cible. Les zones de toucher sont bien plus larges que
// le dessin (rectangles invisibles qui se partagent tout le visage) pour rester ≥ 76 px sur un
// téléphone en paysage. Les pièces s'animent par transform (montre-moi.css).

import { h, onTap } from '../../ui/tap';

/** Zone de toucher (rectangle invisible) et dessin de chaque partie. */
const PARTS: Record<string, { hit: string[]; art: string; halo: string }> = {
  oreilles: {
    hit: ['-20 40 90 170', '210 40 90 170'],
    halo: '<circle cx="50" cy="128" r="34"/><circle cx="230" cy="128" r="34"/>',
    art: `<g class="mm-ear mm-ear-l"><circle class="mm-skin" cx="54" cy="128" r="24"/><circle class="mm-inner" cx="54" cy="128" r="11"/></g>
          <g class="mm-ear mm-ear-r"><circle class="mm-skin" cx="226" cy="128" r="24"/><circle class="mm-inner" cx="226" cy="128" r="11"/></g>`,
  },
  yeux: {
    hit: ['70 0 140 106'],
    halo: '<ellipse cx="140" cy="88" rx="66" ry="30"/>',
    art: `<g class="mm-eye"><circle class="mm-white" cx="110" cy="88" r="18"/><circle class="mm-pupil" cx="113" cy="91" r="9"/><circle class="mm-glint" cx="116" cy="87" r="3"/></g>
          <g class="mm-eye"><circle class="mm-white" cx="170" cy="88" r="18"/><circle class="mm-pupil" cx="173" cy="91" r="9"/><circle class="mm-glint" cx="176" cy="87" r="3"/></g>`,
  },
  nez: {
    hit: ['80 106 120 66'],
    halo: '<circle cx="140" cy="140" r="26"/>',
    art: '<g class="mm-nose"><ellipse class="mm-nose-ball" cx="140" cy="140" rx="15" ry="12"/><ellipse class="mm-glint" cx="135" cy="136" rx="4" ry="3"/></g>',
  },
  bouche: {
    hit: ['70 172 140 68'],
    halo: '<ellipse cx="140" cy="190" rx="50" ry="26"/>',
    art: '<g class="mm-mouth"><path class="mm-lips" d="M104 180 Q140 222 176 180 Q140 192 104 180 Z"/></g>',
  },
};

export interface FaceBoard {
  el: HTMLElement;
  wobble(id: string): void;
  glow(id: string): void;
  win(id: string): void;
  setEnabled(on: boolean): void;
  destroy(): void;
}

export function createFace(onPick: (id: string) => void): FaceBoard {
  const wrap = h('div', 'mm-face-wrap');
  const order = ['oreilles', 'yeux', 'nez', 'bouche'];
  const groups = order
    .map((id) => {
      const p = PARTS[id];
      const hits = p.hit.map((r) => {
        const [x, y, w, hh] = r.split(' ');
        return `<rect class="mm-hit" x="${x}" y="${y}" width="${w}" height="${hh}"/>`;
      }).join('');
      return `<g class="mm-part" data-id="${id}" role="button" aria-label="${id}"><g class="mm-halo">${p.halo}</g>${p.art}${hits}</g>`;
    });
  // les oreilles sous la tête, le reste dessus
  wrap.innerHTML = `<svg class="mm-face" viewBox="-20 0 320 240" aria-hidden="false">
    ${groups[0]}
    <ellipse class="mm-skin mm-head" cx="140" cy="128" rx="82" ry="104" pointer-events="none"/>
    <path class="mm-hair" d="M70 78 Q78 14 140 18 Q202 14 210 78 Q186 46 160 52 Q150 34 132 50 Q100 40 70 78 Z" pointer-events="none"/>
    <circle class="mm-cheek" cx="92" cy="160" r="13" pointer-events="none"/><circle class="mm-cheek" cx="188" cy="160" r="13" pointer-events="none"/>
    ${groups.slice(1).join('')}
  </svg>`;
  const parts = new Map<string, SVGGElement>();
  let enabled = true;
  wrap.querySelectorAll<SVGGElement>('.mm-part').forEach((g) => {
    const id = g.dataset.id!;
    parts.set(id, g);
    onTap(g, () => enabled && onPick(id));
  });
  const replay = (g: SVGGElement | undefined, cls: string) => {
    if (!g) return;
    g.classList.remove(cls);
    void g.getBoundingClientRect();
    g.classList.add(cls);
  };
  return {
    el: wrap,
    wobble: (id) => replay(parts.get(id), 'is-wobble'),
    glow: (id) => parts.get(id)?.classList.add('is-glow'),
    win: (id) => {
      const g = parts.get(id);
      g?.classList.remove('is-glow');
      replay(g, 'is-win');
    },
    setEnabled: (on) => {
      enabled = on;
    },
    destroy: () => undefined,
  };
}
