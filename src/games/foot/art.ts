// Les dessins du jeu (hors ours et dragon) : ballon, terrain, but et filet, public, fanions,
// coupe, podium. Tout en SVG, couleurs --foot-* de theme.css, contour de la famille du dragon.
// Le terrain est dessiné dans le repère du jeu (viewBox 0 0 1000 460, voir logic.ts) et déborde
// largement pour remplir un écran plus haut (tablette).

import { DRAGON_COLORS as D } from '../../mascot/dragon';
import { GOAL } from './logic';

const v = (name: string) => `var(--foot-${name})`;
/** Une longueur en unités du dessin SVG, pour les transformations CSS des pièces. */
export const u = (n: number): string => `${n}px`;
const INK = `stroke="${v('ink')}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;

const poly = (cx: number, cy: number, r: number, n: number, rot: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((rot + (i * 360) / n) * Math.PI) / 180;
    return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');

let clipId = 0;

/** Un ballon de foot classique, centré en 0 0, rayon 50. Couleurs : --foot-ball, -ball-ink, -ball-shade. */
export function ballMarkup(): string {
  const id = `fo-ball-${++clipId}`;
  const rim = [0, 1, 2, 3, 4].map((k) => {
    const t = -90 + 72 * k;
    const a = (t * Math.PI) / 180;
    return { t, x: Math.cos(a) * 47, y: Math.sin(a) * 47, sx: Math.cos(a) * 17, sy: Math.sin(a) * 17, ex: Math.cos(a) * 30, ey: Math.sin(a) * 30 };
  });
  return `<clipPath id="${id}"><circle r="50"/></clipPath>
<g clip-path="url(#${id})">
  <circle r="50" fill="${v('ball-shade')}"/>
  <circle cx="-6" cy="-7" r="47" fill="${v('ball')}"/>
  ${rim.map((p) => `<polygon points="${poly(p.x, p.y, 17, 5, p.t + 180)}" fill="${v('ball-ink')}"/>`).join('')}
</g>
<polygon points="${poly(0, 0, 17, 5, -90)}" fill="${v('ball-ink')}" stroke="${v('ball-ink')}" stroke-width="3" stroke-linejoin="round"/>
${rim.map((p) => `<path d="M${p.sx.toFixed(1)} ${p.sy.toFixed(1)} L${p.ex.toFixed(1)} ${p.ey.toFixed(1)}" stroke="${v('ball-ink')}" stroke-width="3.5" stroke-linecap="round"/>`).join('')}
<circle r="50" fill="none" stroke="${v('ball-ink')}" stroke-width="5"/>
<ellipse cx="-20" cy="-26" rx="11" ry="6" fill="${v('ball')}" opacity=".75" transform="rotate(-35 -20 -26)"/>`;
}

/** Le ballon seul dans un petit SVG (compteur de tirs). */
export function ballIcon(): string {
  return `<svg viewBox="-56 -56 112 112" aria-hidden="true">${ballMarkup()}</svg>`;
}

// ---------- le public ----------

const FAN_COLORS = ['--bubble-1', '--bubble-2', '--bubble-3', '--bubble-4', '--bubble-5', '--bubble-6', '--road-fur-cat', '--road-fur-bear', '--road-fur-frog', '--pig'];
const SCARF = ['--coral', '--sun', '--white', '--foot-jersey', '--c-rouge'];

/** Un supporter : tête ronde, oreilles ou pas, écharpe ; certains lèvent un bras. */
function fan(x: number, y: number, i: number): string {
  const skin = `var(${FAN_COLORS[(i * 7) % FAN_COLORS.length]})`;
  const scarf = `var(${SCARF[(i * 3) % SCARF.length]})`;
  const ears = i % 3 === 0 ? `<circle cx="${x - 11}" cy="${y - 11}" r="6" fill="${skin}" ${INK} stroke-width="2.5"/><circle cx="${x + 11}" cy="${y - 11}" r="6" fill="${skin}" ${INK} stroke-width="2.5"/>` : '';
  const arm = i % 2 === 0 ? `<path class="fo-fan-arm" d="M${x + 12} ${y + 14} q8 -14 6 -28" fill="none" stroke="${skin}" stroke-width="6" stroke-linecap="round"/>` : '';
  return `<g class="fo-fan" style="--i:${i % 5}">
    ${arm}
    <rect x="${x - 15}" y="${y + 9}" width="30" height="20" rx="9" fill="${scarf}" ${INK} stroke-width="2.5"/>
    ${ears}<circle cx="${x}" cy="${y}" r="14" fill="${skin}" ${INK} stroke-width="2.5"/>
    <circle cx="${x - 5}" cy="${y - 2}" r="2.2" fill="${v('ink')}"/><circle cx="${x + 5}" cy="${y - 2}" r="2.2" fill="${v('ink')}"/>
    <path d="M${x - 5} ${y + 5} q5 5 10 0" fill="none" stroke="${v('ink')}" stroke-width="2" stroke-linecap="round"/>
  </g>`;
}

function crowd(x0: number, x1: number, rows: number[], seed: number, part: number): string {
  let out = '';
  let i = seed;
  let n = 0;
  for (const [r, y] of rows.entries()) {
    for (let x = x0 + (r % 2) * 16; x <= x1; x += 34) {
      const f = fan(x, y, i++);
      if (n++ % 2 === part) out += f;
    }
  }
  return out;
}

/** Le public, en deux moitiés entremêlées : chacune est un calque qui saute d'un bloc.
 *  Animer chaque supporter à part faisait redessiner toute la scène à chaque image (deux fois
 *  moins d'images par seconde sur une tablette lente). */
export function crowdMarkup(part: 0 | 1): string {
  return crowd(-120, 112, [130, 160, 190], 0, part) + crowd(888, 1120, [130, 160, 190], 3, part);
}

/** Un fanion sur son mât, qui flotte vers `dir` (1 : vers la droite). */
function flag(x: number, dir: 1 | -1, color: string): string {
  const tip = x + dir * 58;
  return `<path d="M${x} 352 V224" stroke="${v('ink')}" stroke-width="9" stroke-linecap="round"/>
  <path d="M${x} 352 V224" stroke="var(--white)" stroke-width="4" stroke-linecap="round"/>
  <circle cx="${x}" cy="220" r="7" fill="var(--sun)" ${INK} stroke-width="3"/>
  <g class="fo-flag is-${dir > 0 ? 'right' : 'left'}">
    <path d="M${x} 228 L${tip} 248 L${x} 270 Z" fill="var(${color})" ${INK} stroke-width="3.5"/>
    <path d="M${x} 241 L${x + dir * 30} 248 L${x} 256 Z" fill="var(--white)" opacity=".8"/>
  </g>`;
}

// ---------- le terrain ----------

/** Bandes de pelouse tondue, de plus en plus hautes vers le bas (perspective). */
const STRIPES = [236, 250, 268, 290, 318, 352, 394, 446, 510, 600, 900];

export function fieldMarkup(): string {
  const { left: L, right: R, top: T, bottom: B } = GOAL;
  const grass = STRIPES.slice(0, -1)
    .map((y, i) => `<rect x="-1600" y="${y}" width="4200" height="${STRIPES[i + 1] - y}" fill="${v(i % 2 ? 'grass-2' : 'grass')}"/>`)
    .join('');
  const tiers = Array.from({ length: 12 }, (_, i) => `<rect x="-1600" y="${206 - 34 * (i + 1)}" width="4200" height="17" fill="${v('stand-2')}"/>`).join('');
  const boards = Array.from({ length: 22 }, (_, i) => {
    const x = -600 + i * 100;
    return `<rect x="${x}" y="206" width="100" height="30" fill="var(${i % 2 ? '--coral' : '--sun'})"/>
      <circle cx="${x + 50}" cy="221" r="8" fill="var(--white)" opacity=".85"/>`;
  }).join('');
  const line = `stroke="var(--white)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity=".9"`;
  return `
  <rect x="-1600" y="-1200" width="4200" height="1100" fill="${v('sky')}"/>
  <rect x="-1600" y="-120" width="4200" height="330" fill="${v('stand')}"/>
  ${tiers}
  <rect x="-1600" y="-128" width="4200" height="14" fill="${v('stand-edge')}"/>
  ${boards}
  <rect x="-1600" y="204" width="4200" height="4" fill="${v('ink')}" opacity=".5"/>
  ${grass}
  <rect x="-1600" y="236" width="4200" height="6" fill="${v('grass-dark')}" opacity=".5"/>
  <path d="M-200 ${B} H1200" ${line}/>
  <path d="M232 ${B} L198 316 H802 L768 ${B}" ${line}/>
  <path d="M44 ${B} L-80 492 H1080 L956 ${B}" ${line}/>
  <path d="M400 492 Q500 540 600 492" ${line}/>
  <ellipse cx="500" cy="424" rx="13" ry="5" fill="var(--white)" opacity=".9"/>
  ${flag(36, 1, '--coral')}${flag(964, -1, '--bubble-2')}
  <ellipse cx="${L - 7}" cy="${B + 2}" rx="16" ry="5" fill="var(--shadow)"/><ellipse cx="${R + 7}" cy="${B + 2}" rx="16" ry="5" fill="var(--shadow)"/>
  <polygon points="${L},${T} ${R},${T} ${R},${B} ${L},${B}" fill="${v('net-bg')}"/>`;
}

/** Le filet (à part : il tremble quand le ballon y entre). */
export function netMarkup(): string {
  const { left: L, right: R, top: T, bottom: B } = GOAL;
  const back = { l: L + 40, r: R - 40, t: T + 20, b: B - 22 };
  const edge = `stroke="var(--white)" stroke-width="3" stroke-linecap="round" fill="none" opacity=".85"`;
  return `<defs><pattern id="fo-mesh" width="18" height="18" patternUnits="userSpaceOnUse">
      <path d="M0 9 L9 0 L18 9 L9 18 Z" fill="none" stroke="var(--white)" stroke-width="1.8" opacity=".75"/></pattern></defs>
    <polygon points="${L},${T} ${R},${T} ${R},${B} ${L},${B}" fill="url(#fo-mesh)"/>
    <path d="M${back.l} ${back.t} H${back.r} V${back.b} H${back.l} Z M${L} ${T} L${back.l} ${back.t} M${R} ${T} L${back.r} ${back.t} M${L} ${B} L${back.l} ${back.b} M${R} ${B} L${back.r} ${back.b}" ${edge}/>`;
}

/** Les poteaux et la barre, blancs, devant le filet. */
export function frameMarkup(): string {
  const { left: L, right: R, top: T, bottom: B } = GOAL;
  const w = 15;
  return `<path d="M${L - w / 2} ${B + 2} V${T - w / 2} H${R + w / 2} V${B + 2}" fill="none" stroke="${v('ink')}" stroke-width="${w + 8}" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M${L - w / 2} ${B + 2} V${T - w / 2} H${R + w / 2} V${B + 2}" fill="none" stroke="var(--white)" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M${L - w / 2 - 3} ${B - 6} V${T}" stroke="${v('ball-shade')}" stroke-width="4" stroke-linecap="round"/>
    <path d="M${R + w / 2 - 3} ${B - 6} V${T}" stroke="${v('ball-shade')}" stroke-width="4" stroke-linecap="round"/>`;
}

/** La coupe dorée, centrée en 0 0, haute d'environ 110. */
export function cupMarkup(): string {
  const gold = v('gold');
  const deep = v('gold-deep');
  const ink = `stroke="${D.outline}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  return `
  <path d="M-30 -44 Q-58 -46 -54 -20 Q-50 2 -22 4" fill="none" stroke="${D.outline}" stroke-width="13" stroke-linecap="round"/>
  <path d="M-30 -44 Q-58 -46 -54 -20 Q-50 2 -22 4" fill="none" stroke="${gold}" stroke-width="6" stroke-linecap="round"/>
  <path d="M30 -44 Q58 -46 54 -20 Q50 2 22 4" fill="none" stroke="${D.outline}" stroke-width="13" stroke-linecap="round"/>
  <path d="M30 -44 Q58 -46 54 -20 Q50 2 22 4" fill="none" stroke="${gold}" stroke-width="6" stroke-linecap="round"/>
  <path d="M-38 -54 H38 Q38 10 0 18 Q-38 10 -38 -54 Z" fill="${gold}" ${ink}/>
  <path d="M-26 -46 Q-24 -8 -6 6" fill="none" stroke="var(--white)" stroke-width="6" stroke-linecap="round" opacity=".6"/>
  <path d="M-8 16 H8 V34 H-8 Z" fill="${deep}" ${ink}/>
  <path d="M-28 34 H28 Q30 46 28 50 H-28 Q-30 46 -28 34 Z" fill="${gold}" ${ink}/>
  <path d="M-34 50 H34 V60 H-34 Z" fill="${deep}" ${ink}/>
  <path d="M0 -40 L5 -29 L17 -28 L8 -20 L11 -8 L0 -14 L-11 -8 L-8 -20 L-17 -28 L-5 -29 Z" fill="var(--white)" opacity=".9"/>`;
}

/** Le podium, centré en x = 0, posé en y = 0 (haut de la marche), haut de 70. */
export function podiumMarkup(): string {
  return `
  <rect x="-110" y="0" width="220" height="74" rx="10" fill="var(--white)" ${INK}/>
  <rect x="-110" y="0" width="220" height="18" rx="9" fill="var(--cream-edge)" ${INK}/>
  <path d="M-6 30 L8 22 V64 M-6 64 H20" fill="none" stroke="${v('gold-deep')}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="-62" cy="44" r="9" fill="${v('gold')}" ${INK} stroke-width="3"/><circle cx="62" cy="44" r="9" fill="${v('gold')}" ${INK} stroke-width="3"/>`;
}
