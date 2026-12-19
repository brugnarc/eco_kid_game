// Le dessin des aliments, par pièces (SVG). Chaque pièce est centrée sur l'origine ; les couleurs
// viennent des classes .ftc-* de food-truck.css. Les mêmes dessins servent au poste de cuisine,
// à la bulle de commande et au comptoir.

import type { Dish } from './logic';

// ---------- burger (vu de trois quarts : des disques empilés) ----------

export const BUN = `
  <path class="ftc-bun-low ftc-line" d="M-66 0 L-63 18 C-60 40 60 40 63 18 L66 0 Z"/>
  <ellipse class="ftc-crumb ftc-line" rx="66" ry="19"/>
  <ellipse class="ftc-crumb-in" rx="50" ry="12"/>`;

const SESAME = [[-38, -34, -30], [-16, -52, -15], [10, -42, 10], [34, -50, 25], [46, -26, 40], [-10, -24, 0], [20, -16, 15], [-48, -12, -35]]
  .map(([x, y, r]) => `<ellipse class="ftc-seed" rx="5.5" ry="3.4" transform="translate(${x} ${y}) rotate(${r})"/>`)
  .join('');

export const BUN_TOP = `
  <path class="ftc-bun ftc-line" d="M-68 2 C-72 -46 -40 -68 0 -68 C40 -68 72 -46 68 2 C66 24 -66 24 -68 2 Z"/>
  <path class="ftc-bun-shade" d="M-66 5 C-62 23 62 23 66 5 C50 14 -50 14 -66 5 Z"/>
  <path class="ftc-shine" d="M-54 -26 C-50 -46 -34 -56 -16 -60 C-34 -50 -44 -40 -48 -24 Z"/>
  ${SESAME}`;

export const STEAK = `
  <path class="ftc-meat-side ftc-line" d="M-67 0 L-66 11 C-60 33 -22 31 0 32 C24 33 60 32 66 12 L67 0 Z"/>
  <ellipse class="ftc-meat-top ftc-line" rx="67" ry="20"/>
  <path class="ftc-marks" d="M-42 8 L-14 -13 M-14 13 L18 -14 M16 13 L44 -9"/>
  <ellipse class="ftc-shine" cx="-34" cy="-8" rx="15" ry="3.5" transform="rotate(-14 -34 -8)"/>`;

export const CHEESE = `
  <path class="ftc-cheese-side ftc-line" d="M-76 2 L-72 18 Q-44 14 -26 20 Q-10 28 -3 42 Q0 46 3 42 Q10 28 26 20 Q44 14 72 18 L76 2 Z"/>
  <path class="ftc-cheese ftc-line" d="M-76 2 Q-36 -8 0 -22 Q36 -8 76 2 Q36 12 0 30 Q-36 12 -76 2 Z"/>
  <ellipse class="ftc-hole" cx="-30" cy="1" rx="11" ry="5"/><ellipse class="ftc-hole" cx="20" cy="-6" rx="9" ry="4"/>
  <ellipse class="ftc-hole" cx="8" cy="13" rx="10" ry="4.5"/>`;

/** Une feuille frisée : une ellipse au bord ondulé (36 sommets : 4× plus légère à rastériser). */
function leaf(rx: number, ry: number, waves: number, amp: number, dy = 0): string {
  const n = 36;
  const pts = Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    const k = 1 + amp * Math.sin(t * waves) + (amp / 2) * Math.sin(t * 5 + 1);
    return `${(rx * k * Math.cos(t)).toFixed(1)} ${(ry * k * Math.sin(t) + dy + 4 * Math.sin(t * waves)).toFixed(1)}`;
  });
  return `M${pts.join('L')}Z`;
}

export const SALAD = `
  <path class="ftc-salad-low ftc-line" d="${leaf(72, 23, 13, 0.05, 9)}"/>
  <path class="ftc-salad ftc-line" d="${leaf(70, 20, 11, 0.06)}"/>
  <path class="ftc-vein" d="M-50 2 Q0 -8 50 2 M-24 -2 L-36 -10 M-22 -2 L-34 10 M4 -4 L-4 -13 M4 -4 L-2 10 M28 -1 L24 -11 M28 -1 L30 9"/>`;

export const GARNISH: Record<string, string> = { fromage: CHEESE, salade: SALAD };

/** Hauteur de chaque étage du burger, depuis l'assiette. */
export const FLOOR = { pain: 0, steak: -19, garniture: -36, chapeau: -47 };

const at = (y: number, art: string, cls = '') => `<g class="${cls}" transform="translate(0 ${y})">${art}</g>`;

const burger = (option: string) =>
  at(FLOOR.pain, BUN) + at(FLOOR.steak, STEAK, 'is-cooked') + at(FLOOR.garniture, GARNISH[option]) + at(FLOOR.chapeau, BUN_TOP);

// ---------- frites ----------

const stick = (x: number, y: number, hh: number, r: number) => `
  <g transform="translate(${x} ${y}) rotate(${r})">
    <rect class="ftc-fry ftc-line" x="-7.5" y="${-hh}" width="15" height="${hh}" rx="3"/>
    <rect class="ftc-fry-shade" x="2" y="${4 - hh}" width="3.5" height="${hh - 6}" rx="1.5"/>
  </g>`;

/** Un fagot de frites, du fond vers l'avant : [x, hauteur, inclinaison]. */
const bunch = (list: number[][], y: number) => list.map(([x, hh, r]) => stick(x, y, hh, r)).join('');

const sauce = (option: string) => `
  <g class="ft-sauce is-${option}">
    <path class="ftc-sauce ftc-line" d="M-42 -34 C-44 -50 -28 -54 -22 -46 C-20 -66 2 -70 6 -52 C14 -64 34 -58 30 -44 C44 -46 46 -28 34 -28 C32 -20 28 -10 22 -12 C16 -14 20 -24 12 -26 C6 -26 6 -4 -2 -4 C-9 -4 -6 -24 -14 -26 C-20 -26 -20 -16 -26 -17 C-32 -18 -28 -28 -34 -28 C-38 -28 -42 -30 -42 -34 Z"/>
    <path class="ftc-shine" d="M-12 -52 C-8 -60 0 -58 1 -52 C-4 -56 -8 -54 -12 -52 Z"/>
  </g>`;

export const fries = (option: string) => `
  <path class="ftc-box-in ftc-line" d="M-50 -26 Q0 -44 50 -26 L46 -6 L-46 -6 Z"/>
  <g class="ft-sticks">
    ${bunch([[-34, 78, -16], [-17, 90, -7], [2, 94, 2], [20, 88, 9], [35, 76, 17], [-27, 64, -11], [-9, 76, -3], [11, 78, 4], [28, 64, 12]], 20)}
    ${sauce(option)}
  </g>
  <path class="ftc-box ftc-line" d="M-52 -26 Q0 14 52 -26 L38 34 Q0 42 -38 34 Z"/>
  <path class="ftc-box-band" d="M-35 -15 L-26 35 Q-19 37 -13 37 L-18 -8 Q-27 -11 -35 -15 Z M35 -15 L26 35 Q19 37 13 37 L18 -8 Q27 -11 35 -15 Z"/>`;

/** Les frites dans le panier de la friteuse. */
export const BASKET_FRIES = bunch(
  [[-46, 56, -24], [-26, 62, 14], [-8, 66, -8], [12, 62, 12], [32, 60, -12], [48, 54, 22], [-36, 44, 8], [-14, 48, -16], [8, 46, 6], [30, 46, 18]],
  34,
);

export const POTATOES = `
  <ellipse class="ftc-potato ftc-line" cx="-34" cy="6" rx="37" ry="27" transform="rotate(-18 -34 6)"/>
  <ellipse class="ftc-potato ftc-line" cx="36" cy="6" rx="36" ry="27" transform="rotate(16 36 6)"/>
  <ellipse class="ftc-potato ftc-line" cx="2" cy="-18" rx="36" ry="25" transform="rotate(-6 2 -18)"/>
  <path class="ftc-eye" d="M-46 4 q5 4 9 0 M-28 16 q5 4 9 0 M26 12 q5 4 9 0 M48 4 q4 4 8 0 M-12 -22 q5 4 9 0 M12 -14 q5 4 9 0"/>
  <path class="ftc-shine" d="M-20 -30 Q-8 -40 8 -38 Q-6 -34 -16 -25 Z"/>`;

// ---------- boisson ----------

const CUP = 'M-43 -66 L-32 30 Q0 40 32 30 L43 -66 Z';
const STRAW_PATH = 'M4 30 L12 -84 L34 -98';

export const STRAW = `
  <path class="ftc-straw-line" d="${STRAW_PATH}"/><path class="ftc-straw" d="${STRAW_PATH}"/><path class="ftc-straw-band" d="${STRAW_PATH}"/>`;

export const drink = (option: string) => `
  <path class="ftc-glass-in" d="${CUP}"/>
  <g class="ft-straw">${STRAW}</g>
  <g transform="translate(0 34)"><g class="ft-level is-${option}"><g transform="translate(0 -34)">
    <path class="ftc-liquid" d="M-40 -48 L-32 30 Q0 40 32 30 L40 -48 Q0 -40 -40 -48 Z"/>
    <ellipse class="ftc-liquid-top" cy="-48" rx="40" ry="7"/>
    <circle class="ftc-shine" cx="-10" cy="4" r="4"/><circle class="ftc-shine" cx="10" cy="-16" r="3"/><circle class="ftc-shine" cx="18" cy="14" r="3.5"/>
  </g></g></g>
  <path class="ftc-glass" d="${CUP}"/>
  <path class="ftc-shine" d="M-34 -54 L-25 20 L-17 22 L-24 -53 Z"/>
  <ellipse class="ftc-rim" cy="-66" rx="43" ry="8"/>`;

// ---------- bouteilles ----------

/** Flacon souple de sauce : le bec est à y = -54. */
export const squeezer = (option: string, label: string) => `
  <g class="is-${option}">
    <path class="ftc-cap ftc-line" d="M-5 -54 L5 -54 L11 -32 L-11 -32 Z"/>
    <path class="ftc-sauce ftc-line" d="M-18 -32 L18 -32 Q30 -26 30 -12 L28 42 Q28 50 20 50 L-20 50 Q-28 50 -28 42 L-30 -12 Q-30 -26 -18 -32 Z"/>
    <path class="ftc-shine" d="M-23 -14 Q-23 -22 -16 -25 L-16 38 L-22 38 Z"/>
    <circle class="ftc-label" cy="12" r="19"/>
    <text class="ftc-emoji" y="21" font-size="25">${label}</text>
  </g>`;

/** Grande bouteille de boisson : le goulot est à y = -86. */
export const bottle = (option: string, label: string) => `
  <g class="is-${option}">
    <path class="ftc-liquid ftc-line" d="M-15 -70 L15 -70 L15 -46 Q44 -30 44 -2 L44 68 Q44 82 30 82 L-30 82 Q-44 82 -44 68 L-44 -2 Q-44 -30 -15 -46 Z"/>
    <path class="ftc-shine" d="M-36 0 Q-36 -22 -18 -32 L-18 -24 Q-27 -14 -27 0 L-27 62 L-36 62 Z"/>
    <rect class="ftc-cap ftc-line" x="-18" y="-86" width="36" height="20" rx="6"/>
    <circle class="ftc-label" cy="26" r="33"/>
    <text class="ftc-emoji" y="42" font-size="45">${label}</text>
  </g>`;

// ---------- un plat fini ----------

const ART: Record<Dish['kind'], (option: string) => string> = { burger, frites: fries, boisson: drink };

/** Le cadre carré de chaque plat fini, autour de son origine (posée sur l'assiette). */
export const FRAME: Record<Dish['kind'], { x: number; y: number; w: number }> = {
  burger: { x: -80, y: -120, w: 160 },
  frites: { x: -62, y: -82, w: 124 },
  boisson: { x: -70, y: -103, w: 144 },
};

export function dishSvg({ kind, option }: Dish): string {
  const { x, y, w } = FRAME[kind];
  return `<svg class="ft-dish" viewBox="${x} ${y} ${w} ${w}" aria-hidden="true">${ART[kind](option)}</svg>`;
}
