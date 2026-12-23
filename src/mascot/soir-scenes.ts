// Scènes illustrées de Petit Dragon et icônes visuelles pour la routine du soir d'Arthur.
// Les couleurs du dessin sont regroupées en tête de fichier (règle check-style).

import { Dragon, DRAGON_COLORS as C } from './dragon';
import { dur } from '../core/time';

const S = {
  ink: '#3a2252',
  cream: '#fff8ea',
  white: '#ffffff',
  pot: '#4ac6c9',
  potLight: '#8be8ea',
  potDark: '#2a8f96',
  sink: '#e6f5ff',
  sinkEdge: '#9ec8e6',
  mirror: '#bde7ff',
  mirrorShine: '#ffffffaa',
  brush: '#3f8cff',
  brushTip: '#ffffff',
  paste: '#6ef0c8',
  foam: '#ffffff',
  foamEdge: '#cfe8ff',
  water: '#68c8ff',
  waterDark: '#3697dc',
  cloth: '#ff9ec4',
  clothBand: '#fff1f7',
  clothEdge: '#c95c8a',
  tube: '#fffdf8',
  tubeCap: '#5da9ff',
  creamDot: '#ffffff',
  pj: '#5da9ff',
  pjDark: '#3674cc',
  pjTrim: '#fff5d6',
  star: '#ffe066',
  blockRed: '#ff6b6b',
  blockBlue: '#4dabf7',
  blockYellow: '#ffd43b',
  bookCover: '#ff7a59',
  bookSpine: '#c94c2f',
  bookPage: '#fffaf0',
  bookLine: '#d6c6a8',
  bedWood: '#b57445',
  bedWoodDark: '#824c28',
  pillow: '#fff8ea',
  blanket: '#7b6cf6',
  blanketLight: '#a69bff',
  moon: '#ffe082',
  moonGlow: '#fff4c4',
};
// FIN-PALETTE : sous cette ligne, aucune couleur littérale (tools/check-style).

const NS = 'http://www.w3.org/2000/svg';

export const STEP_IDS = ['pot', 'pyjama', 'dents', 'visage', 'creme', 'jouer', 'histoire', 'dodo'] as const;
export type StepId = (typeof STEP_IDS)[number];

/** Icône SVG claire et lisible sans texte pour la frise des 8 étapes en bas d'écran. */
export function stepIconSvg(id: StepId): string {
  switch (id) {
    case 'pot':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M8 35V16Q11 7 19 12L27 29H56L64 25Q73 22 72 37L67 54L72 63Q43 75 9 63L14 54Z" fill="${S.pot}" stroke="${S.ink}" stroke-width="4" stroke-linejoin="round"/>
        <ellipse cx="40" cy="36" rx="33" ry="12" fill="${S.potLight}" stroke="${S.ink}" stroke-width="4"/>
        <ellipse cx="40" cy="36" rx="22" ry="6" fill="${S.potDark}"/>
        <path d="M40 63Q24 54 35 52Q38 52 40 55Q47 47 49 55Q49 59 40 63" fill="${S.cream}"/>
      </svg>`;
    case 'dents':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <g transform="rotate(-32 40 42)">
          <rect x="10" y="38" width="61" height="12" rx="5" fill="${S.brush}" stroke="${S.ink}" stroke-width="3"/>
          <rect x="48" y="30" width="18" height="10" rx="3" fill="${S.brushTip}" stroke="${S.ink}" stroke-width="2.5"/>
          <path d="M48 31 Q57 22 66 30 Q62 34 52 33 Z" fill="${S.paste}" stroke="${S.ink}" stroke-width="2"/>
        </g>
        <circle cx="22" cy="24" r="6" fill="${S.foam}" stroke="${S.foamEdge}" stroke-width="2"/>
        <circle cx="32" cy="16" r="4" fill="${S.foam}" stroke="${S.foamEdge}" stroke-width="2"/>
        <circle cx="60" cy="56" r="5" fill="${S.foam}" stroke="${S.foamEdge}" stroke-width="2"/>
        <path d="M58 18 L60 12 L62 18 L68 20 L62 22 L60 28 L58 22 L52 20 Z" fill="${S.star}"/>
      </svg>`;
    case 'visage':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M18 30Q18 18 32 18H46Q58 18 58 30V58Q58 64 52 64H24Q18 64 18 58Z" fill="${S.cloth}" stroke="${S.ink}" stroke-width="3.5" stroke-linejoin="round"/>
        <rect x="19" y="48" width="38" height="9" fill="${S.clothBand}" stroke="${S.clothEdge}" stroke-width="2"/>
        <path d="M58 38Q67 36 66 47Q65 55 58 54" fill="${S.cloth}" stroke="${S.ink}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M62 14Q69 24 69 28A7 7 0 0 1 55 28Q55 24 62 14Z" fill="${S.water}" stroke="${S.waterDark}" stroke-width="2.5"/>
        <path d="M16 14Q21 21 21 24A5 5 0 0 1 11 24Q11 21 16 14Z" fill="${S.water}" stroke="${S.waterDark}" stroke-width="2"/>
        <circle cx="34" cy="34" r="4.5" fill="${S.foam}" stroke="${S.foamEdge}" stroke-width="1.8"/>
        <circle cx="44" cy="30" r="3" fill="${S.foam}" stroke="${S.foamEdge}" stroke-width="1.6"/>
      </svg>`;
    case 'creme':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <g transform="rotate(-24 40 44)">
          <path d="M24 22H52L47 58H29Z" fill="${S.tube}" stroke="${S.ink}" stroke-width="3.5" stroke-linejoin="round"/>
          <rect x="23" y="18" width="30" height="7" rx="3" fill="${S.tubeCap}" stroke="${S.ink}" stroke-width="3"/>
          <rect x="31" y="57" width="14" height="8" rx="3" fill="${S.tubeCap}" stroke="${S.ink}" stroke-width="3"/>
          <path d="M31 36H45" stroke="${S.tubeCap}" stroke-width="4" stroke-linecap="round"/>
          <circle cx="38" cy="45" r="4" fill="${S.cloth}"/>
        </g>
        <path d="M56 54C50 54 47 61 52 65C56 68 67 68 69 62C71 57 65 54 62 55C63 51 60 47 56 49C55 51 57 53 56 54Z" fill="${S.creamDot}" stroke="${S.ink}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M62 20L64 14L66 20L72 22L66 24L64 30L62 24L56 22Z" fill="${S.star}"/>
      </svg>`;
    case 'pyjama':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M26 18 L12 30 L20 40 L26 34 L26 64 L54 64 L54 34 L60 40 L68 30 L54 18 Q40 26 26 18 Z" fill="${S.pj}" stroke="${S.ink}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M40 23 L40 64" stroke="${S.pjDark}" stroke-width="2.5"/>
        <circle cx="40" cy="34" r="2.5" fill="${S.pjTrim}"/>
        <circle cx="40" cy="46" r="2.5" fill="${S.pjTrim}"/>
        <circle cx="40" cy="57" r="2.5" fill="${S.pjTrim}"/>
        <path d="M32 40 L33.5 36 L35 40 L39 41.5 L35 43 L33.5 47 L32 43 L28 41.5 Z" fill="${S.star}"/>
        <path d="M48 48 L49 45 L50 48 L53 49 L50 50 L49 53 L48 50 L45 49 Z" fill="${S.star}"/>
      </svg>`;
    case 'jouer':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <rect x="14" y="42" width="24" height="24" rx="4" fill="${S.blockRed}" stroke="${S.ink}" stroke-width="3"/>
        <rect x="42" y="42" width="24" height="24" rx="4" fill="${S.blockBlue}" stroke="${S.ink}" stroke-width="3"/>
        <rect x="28" y="18" width="24" height="24" rx="4" fill="${S.blockYellow}" stroke="${S.ink}" stroke-width="3"/>
        <circle cx="26" cy="54" r="4.5" fill="${S.cream}"/>
        <polygon points="54,48 60,59 48,59" fill="${S.cream}"/>
        <path d="M40 24 L42 29 L47 30 L43 33 L44 38 L40 35.5 L36 38 L37 33 L33 30 L38 29 Z" fill="${S.blockRed}"/>
      </svg>`;
    case 'histoire':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M12 24 Q26 18 40 26 Q54 18 68 24 L68 60 Q54 54 40 62 Q26 54 12 60 Z" fill="${S.bookCover}" stroke="${S.ink}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M16 27 Q28 22 40 29 Q52 22 64 27 L64 55 Q52 50 40 57 Q28 50 16 55 Z" fill="${S.bookPage}" stroke="${S.ink}" stroke-width="2.5" stroke-linejoin="round"/>
        <line x1="40" y1="28" x2="40" y2="57" stroke="${S.ink}" stroke-width="2.5"/>
        <line x1="21" y1="36" x2="34" y2="38" stroke="${S.bookLine}" stroke-width="3" stroke-linecap="round"/>
        <line x1="21" y1="44" x2="34" y2="46" stroke="${S.bookLine}" stroke-width="3" stroke-linecap="round"/>
        <path d="M51 35 L52.5 31 L54 35 L58 36.5 L54 38 L52.5 42 L51 38 L47 36.5 Z" fill="${S.star}"/>
      </svg>`;
    case 'dodo':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M51 9A15 15 0 1 0 65 29Q44 32 51 9Z" fill="${S.moon}" stroke="${S.ink}" stroke-width="2.5" stroke-linejoin="round"/>
        <rect x="12" y="42" width="56" height="20" rx="6" fill="${S.bedWood}" stroke="${S.ink}" stroke-width="3"/>
        <rect x="12" y="34" width="10" height="28" rx="4" fill="${S.bedWoodDark}" stroke="${S.ink}" stroke-width="3"/>
        <ellipse cx="28" cy="43" rx="9" ry="5.5" fill="${S.pillow}" stroke="${S.ink}" stroke-width="2.5"/>
        <path d="M32 42 Q50 34 66 44 L66 56 L32 56 Z" fill="${S.blanket}" stroke="${S.ink}" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="48" cy="48" r="2.2" fill="${S.star}"/>
        <circle cx="57" cy="46" r="1.8" fill="${S.star}"/>
      </svg>`;
  }
}

/** Grosse coche SVG pour le bouton de validation d'Arthur. */
export function checkMarkSvg(): string {
  return `<svg viewBox="0 0 80 80" aria-hidden="true">
    <path d="M18 42 L34 58 L64 24" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

/** Lune SVG pour le badge 20h et le bouton « Bonne nuit ». */
export function moonSvg(): string {
  return `<svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M34 7A25 25 0 1 0 57 40C35 49 19 22 34 7Z" fill="${S.moon}" stroke="${S.ink}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M46 16L49 8L52 16L60 19L52 22L49 30L46 22L38 19Z" fill="${S.moonGlow}"/>
  </svg>`;
}

/** Décor fixe, indépendant des pièces animées du dragon. */
export function nightSkySvg(): string {
  const stars = [
    [6, 24, 9], [13, 36, 4], [23, 19, 5], [37, 26, 3], [52, 18, 8], [62, 33, 4],
    [77, 21, 5], [92, 29, 11], [88, 52, 4], [56, 55, 7], [9, 56, 6], [46, 65, 4],
    [83, 66, 7], [28, 54, 4], [71, 47, 3], [19, 68, 3], [41, 43, 6],
  ];
  return `<svg width="100%" height="100%" aria-hidden="true">
    <defs>
      <path id="glint" d="M0 -1Q.12 -.1 .85 0Q.12 .1 0 1Q-.12 .1 -.85 0Q-.12 -.1 0 -1Z"/>
      <pattern id="dust" width="207" height="167" patternUnits="userSpaceOnUse" fill="var(--soir-text-light)">
        <circle cx="23" cy="58" r="1.7"/><circle cx="148" cy="101" r="1.3"/><circle cx="106" cy="27" r="1"/>
        <circle cx="65" cy="143" r="1.2"/><circle cx="182" cy="38" r="1.6"/>
      </pattern>
    </defs>
    <rect width="100%" height="78%" fill="url(#dust)" opacity=".55"/>
    ${stars.map(([x, y, r]) => `<svg x="${x}%" y="${y}%" overflow="visible"><use href="#glint" transform="scale(${r})" fill="var(--soir-moon)"/></svg>`).join('')}
  </svg>
  <svg class="soir-valley" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <path id="fir" d="M0 0Q-7 24 -17 34L-10 33Q-18 50 -25 55L-15 54L-32 78Q0 86 32 78L15 54L25 55Q18 50 10 33L17 34Q7 24 0 0" />
      <g id="cabin">
        <path d="M0 55V20L23 0L46 20V55Z M34 19V2H41V19Z"/>
        <path d="M-5 24L23 0L51 24" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
        <path d="M15 24H22V32H15Z M24 24H31V32H24Z M15 34H22V42H15Z M24 34H31V42H24Z" fill="var(--soir-moon)"/>
      </g>
    </defs>
    <path d="M0 53Q115 34 295 118T660 113T1000 49V300H0Z" fill="var(--soir-hill)"/>
    <g fill="var(--soir-hill-mid)" color="var(--soir-hill-mid)">
      <use href="#fir" transform="translate(0 10) scale(1.3)"/><use href="#fir" transform="translate(45 46) scale(.8)"/>
      <use href="#cabin" transform="translate(92 65) scale(.9)"/><use href="#fir" transform="translate(154 76) scale(.56)"/>
      <use href="#fir" transform="translate(885 57) scale(.8)"/><use href="#fir" transform="translate(929 25) scale(1.1)"/>
      <use href="#fir" transform="translate(984 0) scale(1.5)"/>
      <path d="M0 94C168 81 269 174 491 124S767 63 1000 105V300H0Z"/>
    </g>
    <path d="M0 110C174 172 270 108 480 136S804 162 1000 74V300H0Z" fill="var(--soir-bg-deep)"/>
  </svg>`;
}

export function speakerSvg(muted: boolean): string {
  return `<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round">
    <path d="M5 15H11L20 7V33L11 25H5Z" fill="currentColor" stroke-linejoin="round"/>
    <path d="${muted ? 'M27 15L36 25M36 15L27 25' : 'M26 14Q31 20 26 26M31 9Q41 20 31 31'}"/>
  </svg>`;
}

function star(x: number, y: number, scale = 1): string {
  return `<path transform="translate(${x} ${y}) scale(${scale})" d="M0 -9L3 -3L10 -2L5 3L6 10L0 6L-6 10L-5 3L-10 -2L-3 -3Z" fill="${S.star}" stroke="${S.star}" stroke-linejoin="round"/>`;
}

function paw(x: number, y: number) {
  return `<ellipse cx="${x}" cy="${y}" rx="9" ry="8" fill="${C.body}" stroke="${C.outline}" stroke-width="3"/>`;
}

function pajamas(dragon: Dragon) {
  dragon.setProp(`
    <path d="M55 126Q99 113 145 126Q159 158 145 193Q100 210 55 193Q41 155 55 126Z" fill="${S.pj}" stroke="${S.ink}" stroke-width="3"/>
    <path d="M56 185Q100 201 144 185L144 193Q100 208 56 193Z" fill="${S.pjDark}"/>
    <path d="M100 133V197" stroke="${S.pjDark}" stroke-width="3"/>
    <path d="M65 120Q73 155 100 130Q127 155 135 120" stroke="${S.pjDark}" stroke-width="2.5" fill="${S.pjTrim}"/>
    ${[147,165,183].map(y => `<circle cx="100" cy="${y}" r="3.6" fill="${S.pjTrim}" stroke="${S.pjDark}" stroke-width="1"/>`).join('')}
    ${star(77, 155, .74)}${star(121, 177, .85)}${star(126, 149, .55)}${star(73, 179, .48)}
  `);
  for (const [arm, x] of [[dragon.parts.armL, 52], [dragon.parts.armR, 148]] as const) {
    const [edge, sleeve] = arm.querySelectorAll('path');
    edge.setAttribute('stroke', S.ink);
    edge.setAttribute('stroke-width', '21');
    sleeve.setAttribute('stroke', S.pj);
    sleeve.setAttribute('stroke-width', '15');
    arm.insertBefore(makeGroup(`<path d="M${x - 6} 154h12" stroke="${S.pjTrim}" stroke-width="5"/>`), arm.lastElementChild);
  }
}

function cap(dragon: Dragon) {
  dragon.parts.head.append(makeGroup(`
    <path d="M51 46C65 2 154 -12 173 50L144 40L143 46Z" fill="${S.pj}" stroke="${S.ink}" stroke-width="3"/>
    <path d="M136 24Q149 29 150 43L142 41Z" fill="${S.pjDark}"/>
    <path d="M52 41Q100 24 146 41Q153 46 145 53Q100 39 53 53Q45 50 52 41Z" fill="${S.pjTrim}" stroke="${S.ink}" stroke-width="3"/>
    <circle cx="170" cy="49" r="11" fill="${S.pjTrim}" stroke="${S.ink}" stroke-width="3"/>
    ${star(106, 20, .8)}${star(80, 28, .4)}${star(132, 22, .39)}
  `));
}

function makeGroup(markup: string): SVGGElement {
  const g = document.createElementNS(NS, 'g');
  g.innerHTML = markup;
  return g;
}

export interface EveningScene {
  react(): void;
  cleanup(): void;
}

/** Quelques pièces mobiles par scène, décor et accessoires fixes le reste du temps. */
export function mountEveningScene(container: HTMLElement, step: StepId | 'done', reduced: boolean): EveningScene {
  const dragon = new Dragon('soir-dragon');
  const { root, head, armL, armR, legL, legR, tail, wingL, wingR } = dragon.parts;
  const sleeping = step === 'done';
  if (sleeping) dragon.sleep();
  dragon.freeze();
  const back = makeGroup('');
  const front = makeGroup('');
  root.before(back);
  root.after(front);
  container.replaceChildren(dragon.el);
  const loops: Animation[] = [];
  function sway(part: SVGElement, from: string, to: string, ms: number) {
    part.style.transform = from;
    if (reduced) return;
    loops.push(part.animate([{ transform: from }, { transform: to }], {
      duration: dur(ms), iterations: Infinity, direction: 'alternate', easing: 'ease-in-out',
    }));
  }
  if (step !== 'pot') pajamas(dragon);
  if (step === 'pyjama' || step === 'dodo' || sleeping) cap(dragon);
  if (step === 'pot') {
    // Pieds de chaque côté du siège, dossier et large rebord bien visibles.
    root.style.transformOrigin = '0 0';
    root.setAttribute('transform', 'translate(18 0) scale(.82)');
    tail.style.display = 'none';
    armL.style.transform = 'rotate(-38deg)';
    armR.style.transform = 'rotate(38deg)';
    back.innerHTML = `
      <path d="M18 146V110Q18 99 30 101L62 131H142L168 103Q182 95 182 111V151Z" fill="${S.pot}" stroke="${S.ink}" stroke-width="4"/>
      <ellipse cx="100" cy="151" rx="83" ry="20" fill="${S.potLight}" stroke="${S.ink}" stroke-width="4"/>
      <ellipse cx="100" cy="151" rx="65" ry="13" fill="${S.potDark}"/>`;
    front.innerHTML = `
      <path d="M26 154Q100 182 174 154L166 188L174 202Q180 216 100 216T26 202L34 188Z" fill="${S.pot}" stroke="${S.ink}" stroke-width="4"/>
      <path d="M34 196Q100 210 166 196" stroke="${S.potDark}" fill="none" stroke-width="4"/>
      <path d="M18 149Q100 178 182 149Q191 166 172 169Q100 187 28 169Q9 166 18 149Z" fill="${S.potLight}" stroke="${S.ink}" stroke-width="4"/>
      <path d="M100 194Q79 181 94 179Q98 179 100 184Q108 174 112 182Q115 187 100 194" fill="${S.cream}"/>
      <path d="M71 151Q40 124 41 172L57 176Q56 162 78 160M129 151Q160 124 159 172L143 176Q144 162 122 160" fill="${C.body}" stroke="${C.outline}" stroke-width="3" stroke-linecap="round"/>`;
    for (const [leg, dx, sign] of [[legL, -30, 1], [legR, 30, -1]] as const) {
      const holder = makeGroup('');
      holder.setAttribute('transform', `translate(${dx} -27)`);
      holder.append(leg);
      front.append(holder);
      sway(leg, `rotate(${sign * 14}deg)`, `rotate(${-sign * 12}deg)`, 800);
    }
    sway(head, 'rotate(-4deg)', 'rotate(4deg)', 1800);
  } else if (step === 'dents') {
    back.innerHTML = `
      <rect x="12" y="7" width="176" height="142" rx="38" fill="${S.mirror}" stroke="${S.sinkEdge}" stroke-width="6"/>
      <path d="M21 43L48 16H67L20 66Z M166 23L182 42L177 53L149 23Z" fill="${S.mirrorShine}"/>`;
    head.querySelector('[data-mouth]')!.innerHTML = `
      <path d="M79 103Q100 105 121 103C120 123 80 123 79 103Z" fill="${S.white}" stroke="${C.mouth}" stroke-width="2.5"/>
      <path d="M94 105V116M105 105V116" stroke="${S.sinkEdge}" stroke-width="1.5"/>`;
    armR.style.display = 'none';
    front.innerHTML = `
      <path d="M15 182H185L170 209Q100 221 30 209Z" fill="${S.sink}" stroke="${S.sinkEdge}" stroke-width="4"/>
      <rect x="9" y="175" width="182" height="13" rx="6" fill="${S.white}" stroke="${S.sinkEdge}" stroke-width="3"/>
      <path d="M23 171V150Q23 136 40 140L47 143V152H33V171Z" fill="${S.sink}" stroke="${S.ink}" stroke-width="3"/>
      <path d="M139 135Q159 146 154 126" fill="none" stroke="${S.ink}" stroke-width="21" stroke-linecap="round"/>
      <path d="M139 135Q159 146 154 126" fill="none" stroke="${S.pj}" stroke-width="15" stroke-linecap="round"/>
      <g class="sc-brush">
        <path d="M87 116V106H113V116Z" fill="${S.white}" stroke="${S.ink}" stroke-width="2.5"/>
        <path d="M92 106V113M99 106V113M106 106V113" stroke="${S.sinkEdge}" stroke-width="2"/>
        <path d="M87 119Q134 115 173 129" fill="none" stroke="${S.ink}" stroke-width="13" stroke-linecap="round"/>
        <path d="M87 119Q134 115 173 129" fill="none" stroke="${S.brush}" stroke-width="8" stroke-linecap="round"/>
        ${paw(154,125)}
      </g>
      <g fill="${S.foam}" stroke="${S.foamEdge}" stroke-width="1.4">
        <circle cx="78" cy="111" r="7"/><circle cx="88" cy="114" r="5"/><circle cx="118" cy="110" r="4"/>
        <circle cx="54" cy="120" r="4"/><circle cx="162" cy="86" r="6"/><circle cx="174" cy="71" r="3"/>
      </g>`;
    sway(front.querySelector<SVGGElement>('.sc-brush')!, 'translateX(-4%)', 'translateX(4%)', 360);
    sway(front.lastElementChild as SVGGElement, 'translateY(0)', 'translateY(-2%)', 950);
  } else if (step === 'visage') {
    // Miroir + lavabo : Petit Dragon se débarbouille doucement les joues avec un gant de toilette humide.
    back.innerHTML = `
      <rect x="12" y="7" width="176" height="142" rx="38" fill="${S.mirror}" stroke="${S.sinkEdge}" stroke-width="6"/>
      <path d="M21 43L48 16H67L20 66Z M166 23L182 42L177 53L149 23Z" fill="${S.mirrorShine}"/>`;
    dragon.setMouth('grin');
    armR.style.display = 'none';
    front.innerHTML = `
      <path d="M15 182H185L170 209Q100 221 30 209Z" fill="${S.sink}" stroke="${S.sinkEdge}" stroke-width="4"/>
      <rect x="9" y="175" width="182" height="13" rx="6" fill="${S.white}" stroke="${S.sinkEdge}" stroke-width="3"/>
      <path d="M23 171V150Q23 136 40 140L47 143V152H33V171Z" fill="${S.sink}" stroke="${S.ink}" stroke-width="3"/>
      <path d="M139 135Q164 138 154 110" fill="none" stroke="${S.ink}" stroke-width="21" stroke-linecap="round"/>
      <path d="M139 135Q164 138 154 110" fill="none" stroke="${S.pj}" stroke-width="15" stroke-linecap="round"/>
      <g class="sc-cloth">
        <path d="M119 82Q120 71 135 71H151Q162 71 161 84L159 112Q159 118 151 118H125Q118 118 119 110Z" fill="${S.cloth}" stroke="${S.ink}" stroke-width="3.5" stroke-linejoin="round"/>
        <rect x="120" y="102" width="38" height="8" fill="${S.clothBand}" stroke="${S.clothEdge}" stroke-width="2"/>
        ${paw(154, 114)}
      </g>
      <g class="sc-drops">
        <path d="M46 68Q52 78 52 82A6 6 0 0 1 40 82Q40 78 46 68Z" fill="${S.water}" stroke="${S.waterDark}" stroke-width="2"/>
        <path d="M168 62Q173 70 173 73A5 5 0 0 1 163 73Q163 70 168 62Z" fill="${S.water}" stroke="${S.waterDark}" stroke-width="2"/>
        <circle cx="62" cy="100" r="6" fill="${S.foam}" stroke="${S.foamEdge}" stroke-width="1.6"/>
        <circle cx="52" cy="112" r="4" fill="${S.foam}" stroke="${S.foamEdge}" stroke-width="1.6"/>
        <circle cx="116" cy="96" r="5" fill="${S.foam}" stroke="${S.foamEdge}" stroke-width="1.6"/>
      </g>`;
    sway(front.querySelector<SVGGElement>('.sc-cloth')!, 'translate(-6%, -2%) rotate(-7deg)', 'translate(2%, 3%) rotate(5deg)', 540);
    sway(front.querySelector<SVGGElement>('.sc-drops')!, 'translateY(0)', 'translateY(-3%)', 900);
    sway(head, 'rotate(-3deg)', 'rotate(3deg)', 1100);
  } else if (step === 'creme') {
    // Miroir + lavabo avec pot/tube de crème : noisettes blanches sur les joues et patte qui étale doucement.
    back.innerHTML = `
      <rect x="12" y="7" width="176" height="142" rx="38" fill="${S.mirror}" stroke="${S.sinkEdge}" stroke-width="6"/>
      <path d="M21 43L48 16H67L20 66Z M166 23L182 42L177 53L149 23Z" fill="${S.mirrorShine}"/>`;
    dragon.setMouth('smile');
    armR.style.display = 'none';
    head.append(makeGroup(`
      <ellipse cx="62" cy="93" rx="10" ry="6.5" fill="${S.creamDot}" stroke="${S.foamEdge}" stroke-width="2"/>
      <ellipse cx="138" cy="93" rx="9" ry="6" fill="${S.creamDot}" stroke="${S.foamEdge}" stroke-width="2"/>
      <circle cx="100" cy="87" r="4.5" fill="${S.creamDot}" stroke="${S.foamEdge}" stroke-width="1.6"/>
    `));
    front.innerHTML = `
      <path d="M15 182H185L170 209Q100 221 30 209Z" fill="${S.sink}" stroke="${S.sinkEdge}" stroke-width="4"/>
      <rect x="9" y="175" width="182" height="13" rx="6" fill="${S.white}" stroke="${S.sinkEdge}" stroke-width="3"/>
      <g transform="translate(22 132) rotate(-14)">
        <path d="M8 10H34L30 42H12Z" fill="${S.tube}" stroke="${S.ink}" stroke-width="3" stroke-linejoin="round"/>
        <rect x="7" y="6" width="28" height="6" rx="2.5" fill="${S.tubeCap}" stroke="${S.ink}" stroke-width="2.5"/>
        <rect x="14" y="41" width="14" height="6" rx="2" fill="${S.tubeCap}" stroke="${S.ink}" stroke-width="2.5"/>
        <path d="M14 23H28" stroke="${S.tubeCap}" stroke-width="3.5" stroke-linecap="round"/>
      </g>
      <path d="M139 135Q164 136 150 103" fill="none" stroke="${S.ink}" stroke-width="21" stroke-linecap="round"/>
      <path d="M139 135Q164 136 150 103" fill="none" stroke="${S.pj}" stroke-width="15" stroke-linecap="round"/>
      <g class="sc-cream-hand">
        ${paw(144, 99)}
        <circle cx="136" cy="94" r="5" fill="${S.creamDot}" stroke="${S.foamEdge}" stroke-width="1.6"/>
      </g>
      <g class="sc-cream-glow">${star(38, 62, .75)}${star(168, 56, .65)}</g>`;
    sway(front.querySelector<SVGGElement>('.sc-cream-hand')!, 'translate(-3%, -3%)', 'translate(3%, 2%)', 700);
    sway(front.querySelector<SVGGElement>('.sc-cream-glow')!, 'translateY(0)', 'translateY(-3%)', 1400);
    sway(head, 'rotate(-3deg)', 'rotate(4deg)', 1600);
  } else if (step === 'pyjama') {
    dragon.setMouth('grin');
    // Il ferme son pyjama, puis écarte les bras pour le montrer.
    sway(armL, 'rotate(-72deg)', 'rotate(56deg)', 1800);
    sway(armR, 'rotate(65deg)', 'rotate(-56deg)', 1800);
    sway(head, 'rotate(-4deg)', 'rotate(4deg)', 1800);
    front.innerHTML = star(26, 53, .9) + star(184, 116, .65);
  } else if (step === 'jouer') {
    dragon.setMouth('grin');
    dragon.look(-.65, .75, reduced ? 0 : 300);
    // Manche repliée derrière le cube. La patte suit le cube dans le même groupe.
    armL.innerHTML = `<path d="M66 126Q42 132 48 151Q55 162 71 151L73 143Q61 144 66 126Z" fill="${S.pj}" stroke="${S.ink}" stroke-width="3"/>`;
    front.innerHTML = `
      <g stroke="${S.ink}" stroke-width="3">
        <rect x="7" y="175" width="38" height="38" rx="6" fill="${S.blockRed}"/>
        <rect x="46" y="175" width="38" height="38" rx="6" fill="${S.blockBlue}"/>
        <circle cx="161" cy="189" r="24" fill="${S.blockRed}"/>
        <path d="M142 174Q166 172 179 205A24 24 0 0 1 165 213Q164 193 137 190Z" fill="${S.star}" stroke="none"/>
      </g>
      <circle cx="26" cy="194" r="8" fill="${S.cream}"/>
      <path d="M65 184L75 202H55Z" fill="${S.cream}"/>
      <g class="sc-block">
        <rect x="26" y="137" width="38" height="38" rx="6" fill="${S.blockYellow}" stroke="${S.ink}" stroke-width="3"/>
        <path d="M45 145L48 152L56 153L50 159L52 167L45 163L38 167L40 159L34 153L42 152Z" fill="${S.blockRed}"/>
        ${paw(65,147)}
      </g>`;
    sway(front.querySelector<SVGGElement>('.sc-block')!, 'translateY(0)', 'translateY(-6%)', 1400);
    sway(head, 'rotate(0)', 'rotate(-6deg)', 1400);
  } else if (step === 'histoire') {
    dragon.look(0, .85, reduced ? 0 : 300);
    front.innerHTML = `
      <path d="M19 141Q60 129 100 147Q140 129 181 141L176 206Q137 197 100 216Q63 197 24 206Z" fill="${S.bookCover}" stroke="${S.ink}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M28 134Q61 126 100 144Q139 126 172 134L168 196Q132 189 100 206Q68 189 32 196Z" fill="${S.bookPage}" stroke="${S.ink}" stroke-width="3"/>
      <path d="M100 144V206" stroke="${S.bookSpine}" stroke-width="3"/>
      <path d="M47 186V159H80V186Z" fill="${S.pj}"/>
      <path d="M42 160L63 142L85 160Z" fill="${S.blockRed}"/>
      <path d="M58 186V173Q64 165 70 173V186" fill="${S.ink}"/>
      <path d="M115 154Q139 147 155 150M115 164Q139 157 150 160M115 174Q139 167 142 170" fill="none" stroke="${S.bookLine}" stroke-width="4" stroke-linecap="round"/>
      ${star(152,180,.7)}${paw(25,168)}${paw(175,168)}`;
    const magic = makeGroup(star(173, 64, .77) + star(186, 47, .45));
    front.append(magic);
    sway(magic, 'translateY(3%)', 'translateY(-7%)', 1800);
    sway(head, 'rotate(-6deg)', 'rotate(6deg)', 2300);
  } else {
    for (const piece of [tail, wingL, wingR, legL, legR, armL, armR]) piece.style.display = 'none';
    back.innerHTML = `
      <rect x="8" y="65" width="184" height="145" rx="22" fill="${S.bedWood}" stroke="${S.ink}" stroke-width="4"/>
      <path d="M20 96Q13 71 40 77Q97 92 159 77Q189 72 180 104L182 158H19Z" fill="${S.pillow}" stroke="${S.ink}" stroke-width="3"/>
      <path d="M31 9A19 19 0 1 0 46 39Q19 37 31 9Z" fill="${S.moon}"/>`;
    const pillow = makeGroup('');
    root.append(pillow);
    pillow.setAttribute('transform', sleeping ? 'translate(-7 20) rotate(-10 100 90)' : 'translate(0 13)');
    pillow.append(head);
    if (!sleeping) dragon.setMouth('o');
    front.innerHTML = `
      <path d="M8 152Q100 135 192 152V203Q100 226 8 203Z" fill="${S.blanket}" stroke="${S.ink}" stroke-width="4"/>
      <path d="M8 148Q100 134 192 148Q202 157 192 168Q100 153 8 168Q-2 157 8 148Z" fill="${S.blanketLight}" stroke="${S.ink}" stroke-width="3.5"/>
      ${star(44,187,.84)}${star(112,190,.65)}${star(166,181,.83)}${star(75,177,.48)}
      ${paw(47,145)}${paw(150,145)}`;
    if (sleeping) {
      const z = makeGroup(`<path d="M166 78H176L166 90H176M177 52H192L177 69H192M170 18H190L170 39H190" fill="none" stroke="${S.moonGlow}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" style="filter:drop-shadow(0 var(--line) 0 ${S.ink})"/>`);
      root.after(z);
      sway(z, 'translateY(2%)', 'translateY(-4%)', 2200);
    }
    sway(head, 'translateY(0)', 'translateY(2%)', 2200);
    sway(front, 'translateY(0)', 'translateY(-1.5%)', 2200);
  }

  let heart: SVGElement | null = null;
  let reaction: Animation | undefined;
  return {
    react() {
      reaction?.cancel();
      heart?.remove();
      if (!sleeping && !reduced) dragon.wink();
      heart = makeGroup(`<path d="M27 64C21 58 3 48 9 37Q16 26 27 38Q38 26 45 37C51 48 33 58 27 64Z" fill="${S.blockRed}" stroke="${S.cream}" stroke-width="3"/>`);
      heart.setAttribute('class', 'sc-heart');
      dragon.el.append(heart);
      reaction = heart.animate([
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: reduced ? 'none' : 'translateY(-13%)' },
      ], { duration: dur(1100), easing: 'ease-in' });
      reaction.onfinish = () => heart?.remove();
    },
    cleanup() {
      reaction?.cancel();
      loops.forEach(a => a.cancel());
      dragon.destroy();
    },
  };
}
