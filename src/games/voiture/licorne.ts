// Monsieur Licorne, le copain du dragon : même gabarit (viewBox 0 0 200 220), mêmes rondeurs et
// même contour, dessiné en pièces animées séparément. Crinière arc-en-ciel et nœud papillon.

import { dur } from '../../core/time';
import { DRAGON_COLORS as D } from '../../mascot/dragon';

type Part = 'root' | 'tail' | 'body' | 'armL' | 'armR' | 'head' | 'lids';
/** Pivot de chaque pièce, en unités du dessin. */
const PIVOT: Record<Part, [number, number]> = {
  root: [100, 212], tail: [58, 178], body: [100, 204], armL: [64, 134], armR: [136, 134], head: [100, 124], lids: [100, 60],
};

const INK = `stroke="${D.outline}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
const limb = (d: string, color: string, w = 12) =>
  `<path d="${d}" fill="none" stroke="${D.outline}" stroke-width="${w + 5}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
const UNI = 'var(--road-uni)';
const tuft = (x: number, y: number, r: number, col: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--road-${col})" ${INK}/>`;
const eye = (x: number) => `<circle cx="${x}" cy="72" r="15" fill="${D.eyeWhite}" ${INK}/><circle cx="${x + (x < 100 ? 1 : -1)}" cy="73" r="9.5" fill="${D.pupil}"/><circle cx="${x + 3.5}" cy="69" r="3.6" fill="${D.eyeWhite}"/>`;

/** Sa tête, aussi affichée à la porte de sa maison. */
export const UNICORN_HEAD = `
    ${tuft(158, 98, 15, 'blue')}${tuft(163, 74, 17, 'green')}${tuft(155, 48, 18, 'yellow')}${tuft(42, 98, 15, 'blue')}${tuft(37, 74, 17, 'green')}${tuft(45, 48, 18, 'yellow')}
    <path d="M50 46 Q36 14 54 8 Q72 18 76 36 Z M150 46 Q164 14 146 8 Q128 18 124 36 Z" fill="${UNI}" ${INK}/>
    <path d="M56 36 Q50 20 56 16 Q66 24 68 34 Z M144 36 Q150 20 144 16 Q134 24 132 34 Z" fill="var(--road-pink)"/>
    <ellipse cx="100" cy="78" rx="58" ry="50" fill="${UNI}" ${INK}/>
    <path d="M100 -30 L114 32 H86 Z" fill="var(--road-yellow)" ${INK}/><path d="M91 18 L110 8 M95 0 L106 -6" stroke="var(--road-yellow-dark)" stroke-width="4.5" stroke-linecap="round"/>
    ${tuft(80, 34, 14, 'pink')}${tuft(120, 34, 14, 'violet')}${tuft(100, 36, 14, 'lamp')}
    <ellipse cx="100" cy="101" rx="33" ry="20" fill="var(--road-uni-shade)"/>
    <ellipse cx="89" cy="95" rx="3.4" ry="2.6" fill="${D.outline}"/><ellipse cx="111" cy="95" rx="3.4" ry="2.6" fill="${D.outline}"/>
    <path d="M88 105 Q100 118 112 105 Z" fill="${D.mouth}" stroke="${D.mouth}" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="56" cy="95" rx="9" ry="6" fill="${D.cheek}" opacity=".75"/><ellipse cx="144" cy="95" rx="9" ry="6" fill="${D.cheek}" opacity=".75"/>
    ${eye(76)}${eye(124)}`;

const MARKUP = `
<g data-p="root">
  <g data-p="tail">${limb('M62 180 Q26 186 22 156 Q18 138 30 130', 'var(--road-violet)', 13)}${limb('M62 184 Q36 196 20 178', 'var(--road-pink)', 10)}</g>
  <ellipse cx="78" cy="202" rx="17" ry="11" fill="var(--road-violet)" ${INK}/><ellipse cx="122" cy="202" rx="17" ry="11" fill="var(--road-violet)" ${INK}/>
  <g data-p="body"><ellipse cx="100" cy="152" rx="49" ry="51" fill="${UNI}" ${INK}/><ellipse cx="100" cy="164" rx="32" ry="34" fill="var(--road-uni-shade)"/>
    <path d="M100 180 q-15 -11 -13 -20 q7 -8 13 0 q6 -8 13 0 q2 9 -13 20Z" fill="var(--road-pink)"/></g>
  <g data-p="armL">${limb('M66 134 Q54 146 52 160', UNI, 11)}<circle cx="52" cy="163" r="8" fill="var(--road-violet)" ${INK}/></g>
  <g data-p="armR">${limb('M134 134 Q146 146 148 160', UNI, 11)}<circle cx="148" cy="163" r="8" fill="var(--road-violet)" ${INK}/></g>
  <path d="M100 130 L74 118 V144 Z M100 130 L126 118 V144 Z" fill="var(--road-blue)" ${INK}/><circle cx="100" cy="131" r="7" fill="var(--road-yellow)" ${INK}/>
  <g data-p="head">
    ${UNICORN_HEAD}
    <g data-p="lids">${[76, 124].map((x) => `<circle cx="${x}" cy="72" r="17" fill="${UNI}"/><path d="M${x - 11} 74 q11 10 22 0" fill="none" ${INK}/>`).join('')}</g>
  </g>
</g>`;

export class Unicorn {
  readonly el: SVGSVGElement;
  private parts = {} as Record<Part, SVGGElement>;

  constructor(cls: string) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 200 220');
    svg.setAttribute('class', cls);
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = MARKUP;
    this.el = svg;
    for (const name of Object.keys(PIVOT) as Part[]) {
      const g = svg.querySelector<SVGGElement>(`[data-p="${name}"]`)!;
      g.style.transformBox = 'view-box';
      g.style.transformOrigin = `${PIVOT[name][0] / 2}% ${PIVOT[name][1] / 2.2}%`;
      this.parts[name] = g;
    }
    this.parts.lids.style.opacity = '0';
    const breathe = { iterations: Infinity, direction: 'alternate' as const };
    this.anim('body', [{ transform: 'scale(1)' }, { transform: 'scale(1.03, .97)' }], 1300, breathe);
    this.anim('head', [{ transform: 'rotate(-2.5deg)' }, { transform: 'rotate(2.5deg)' }], 1500, breathe);
    this.anim('tail', [{ transform: 'rotate(-6deg)' }, { transform: 'rotate(10deg)' }], 900, breathe);
  }

  private anim(part: Part, frames: Keyframe[], ms: number, o: KeyframeAnimationOptions = {}): Animation {
    return this.parts[part].animate(frames, { easing: 'ease-in-out', ...o, duration: dur(ms) });
  }

  wave(): void {
    this.anim('armL', [{ transform: 'rotate(100deg)' }, { transform: 'rotate(145deg)' }], 260, { iterations: 6, direction: 'alternate' });
  }

  /** Serre son copain (à gauche de l'écran) ; à annuler pour le lâcher. */
  hug(): Animation {
    const n = { iterations: 4, direction: 'alternate' as const };
    this.parts.lids.style.opacity = '1';
    const arms = [
      this.anim('armL', [{ transform: 'rotate(0)' }, { transform: 'rotate(78deg)' }], 250, { fill: 'forwards' }),
      this.anim('armR', [{ transform: 'rotate(0)' }, { transform: 'rotate(60deg)' }], 250, { fill: 'forwards' }),
    ];
    const a = this.anim('root', [{ transform: 'rotate(-5deg)' }, { transform: 'rotate(-11deg)' }], 450, { ...n, fill: 'both' });
    a.oncancel = () => {
      arms.forEach((x) => x.cancel());
      this.parts.lids.style.opacity = '0';
    };
    return a;
  }

  kick(): void {
    this.anim('armL', [{ transform: 'rotate(0)' }, { transform: 'rotate(110deg)' }, { transform: 'rotate(0)' }], 420);
    this.anim('root', [{ transform: 'translateY(0)' }, { transform: 'translateY(-7%)' }, { transform: 'translateY(0)' }], 420);
  }
}
