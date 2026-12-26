// Scènes illustrées de Petit Dragon (et Papa Dragon) et icônes visuelles pour la routine du matin d'Arthur.
// Les couleurs du dessin sont regroupées en tête de fichier (règle check-style).

import { Dragon, DRAGON_COLORS as C } from './dragon';
import { dur } from '../core/time';

const M = {
  ink: '#2d3748',
  cream: '#fff8ea',
  white: '#ffffff',
  pot: '#4ac6c9',
  potLight: '#8be8ea',
  potDark: '#2a8f96',
  shirt: '#32b8b0',
  shirtDark: '#1f8a84',
  shirtTrim: '#ffe066',
  shorts: '#4a86e8',
  shortsDark: '#2b5db5',
  sink: '#e6f5ff',
  sinkEdge: '#9ec8e6',
  mirror: '#bde7ff',
  mirrorShine: '#ffffffaa',
  cloth: '#ff8fb8',
  clothBand: '#fff1f7',
  clothEdge: '#c95c8a',
  foam: '#ffffff',
  foamEdge: '#cfe8ff',
  water: '#5bc4ff',
  waterDark: '#2a8bd4',
  pipette: '#e8f7ff',
  pipetteLiquid: '#88dcff',
  pipetteEdge: '#2b7bb9',
  papaBody: '#e86e28',
  papaLight: '#ff9b5e',
  papaBelly: '#ffd573',
  papaShirt: '#3e7cc2',
  papaShirtDark: '#275791',
  papaOutline: '#66280c',
  heart: '#ff6b7d',
  bottle: '#d97724',
  bottleDark: '#9e4c0e',
  bottleCap: '#2e9e6f',
  bottleLabel: '#fff8e2',
  vitGold: '#ffcb2b',
  vitGlow: '#fff29c',
  vitEdge: '#d48200',
  spoon: '#e2ebf4',
  spoonEdge: '#7d93ab',
  sun: '#ffd23c',
  sunGlow: '#fff4b8',
  sunRay: '#ff9f1c',
  houseWall: '#fff3d6',
  houseRoof: '#e86a4a',
  houseDoor: '#a86438',
  windowSky: '#8fe0ff',
};
// FIN-PALETTE : sous cette ligne, aucune couleur littérale (tools/check-style).

const NS = 'http://www.w3.org/2000/svg';

export const MORNING_STEP_IDS = ['pot', 'habiller', 'debarbouiller', 'nez', 'vitamine'] as const;
export type MorningStepId = (typeof MORNING_STEP_IDS)[number];

/** Icône SVG claire et lisible sans texte pour la frise des 5 étapes du matin. */
export function morningStepIconSvg(id: MorningStepId): string {
  switch (id) {
    case 'pot':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M8 35V16Q11 7 19 12L27 29H56L64 25Q73 22 72 37L67 54L72 63Q43 75 9 63L14 54Z" fill="${M.pot}" stroke="${M.ink}" stroke-width="4" stroke-linejoin="round"/>
        <ellipse cx="40" cy="36" rx="33" ry="12" fill="${M.potLight}" stroke="${M.ink}" stroke-width="4"/>
        <ellipse cx="40" cy="36" rx="22" ry="6" fill="${M.potDark}"/>
        <path d="M40 63Q24 54 35 52Q38 52 40 55Q47 47 49 55Q49 59 40 63" fill="${M.cream}"/>
      </svg>`;
    case 'habiller':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M25 14L10 26L18 36L25 30V48H55V30L62 36L70 26L55 14Q40 23 25 14Z" fill="${M.shirt}" stroke="${M.ink}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M31 16Q40 24 49 16" fill="none" stroke="${M.shirtTrim}" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="40" cy="33" r="6.5" fill="${M.sun}" stroke="${M.vitEdge}" stroke-width="2"/>
        <path d="M24 48H56L59 68H44L40 58L36 68H21Z" fill="${M.shorts}" stroke="${M.ink}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M26 53H54" stroke="${M.shortsDark}" stroke-width="2.5"/>
      </svg>`;
    case 'debarbouiller':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M18 30Q18 18 32 18H46Q58 18 58 30V58Q58 64 52 64H24Q18 64 18 58Z" fill="${M.cloth}" stroke="${M.ink}" stroke-width="3.5" stroke-linejoin="round"/>
        <rect x="19" y="48" width="38" height="9" fill="${M.clothBand}" stroke="${M.clothEdge}" stroke-width="2"/>
        <path d="M58 38Q67 36 66 47Q65 55 58 54" fill="${M.cloth}" stroke="${M.ink}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M62 14Q69 24 69 28A7 7 0 0 1 55 28Q55 24 62 14Z" fill="${M.water}" stroke="${M.waterDark}" stroke-width="2.5"/>
        <path d="M16 14Q21 21 21 24A5 5 0 0 1 11 24Q11 21 16 14Z" fill="${M.water}" stroke="${M.waterDark}" stroke-width="2"/>
        <circle cx="34" cy="34" r="4.5" fill="${M.foam}" stroke="${M.foamEdge}" stroke-width="1.8"/>
        <circle cx="44" cy="30" r="3" fill="${M.foam}" stroke="${M.foamEdge}" stroke-width="1.6"/>
      </svg>`;
    case 'nez':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <g transform="rotate(-38 40 42)">
          <path d="M35 12H45L47 26H52Q55 26 55 31V50Q55 58 47 58H33Q25 58 25 50V31Q25 26 28 26H33Z" fill="${M.pipette}" stroke="${M.pipetteEdge}" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M28 38H52V49Q52 55 46 55H34Q28 55 28 49Z" fill="${M.pipetteLiquid}"/>
          <path d="M28 58H52L55 66Q40 69 25 66Z" fill="${M.pipette}" stroke="${M.pipetteEdge}" stroke-width="3" stroke-linejoin="round"/>
          <path d="M36 12H44V16H36Z" fill="${M.pipetteLiquid}"/>
        </g>
        <path d="M18 14Q24 23 24 27A6 6 0 0 1 12 27Q12 23 18 14Z" fill="${M.water}" stroke="${M.waterDark}" stroke-width="2.2"/>
        <path d="M62 20L64 14L66 20L72 22L66 24L64 30L62 24L56 22Z" fill="${M.sun}"/>
      </svg>`;
    case 'vitamine':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <g transform="translate(-4 0)">
          <rect x="16" y="30" width="24" height="36" rx="6" fill="${M.bottle}" stroke="${M.ink}" stroke-width="3.2"/>
          <rect x="21" y="20" width="14" height="11" rx="3" fill="${M.bottleCap}" stroke="${M.ink}" stroke-width="3"/>
          <rect x="19" y="40" width="18" height="16" rx="2" fill="${M.bottleLabel}"/>
          <circle cx="28" cy="48" r="5" fill="${M.vitGold}" stroke="${M.vitEdge}" stroke-width="1.6"/>
        </g>
        <path d="M56 14Q67 30 67 37A11 11 0 0 1 45 37Q45 30 56 14Z" fill="${M.vitGold}" stroke="${M.vitEdge}" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="53" cy="34" r="3" fill="${M.vitGlow}"/>
        <path d="M40 60Q53 56 64 59Q70 61 68 65Q65 69 54 67L40 64Z" fill="${M.spoon}" stroke="${M.spoonEdge}" stroke-width="2.8" stroke-linejoin="round"/>
      </svg>`;
  }
}

/** Grosse coche SVG pour le bouton de validation d'Arthur. */
export function checkMarkSvg(): string {
  return `<svg viewBox="0 0 80 80" aria-hidden="true">
    <path d="M18 42 L34 58 L64 24" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

export function speakerSvg(muted: boolean): string {
  return `<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round">
    <path d="M5 15H11L20 7V33L11 25H5Z" fill="currentColor" stroke-linejoin="round"/>
    <path d="${muted ? 'M27 15L36 25M36 15L27 25' : 'M26 14Q31 20 26 26M31 9Q41 20 31 31'}"/>
  </svg>`;
}

/** Soleil radieux SVG pour le badge du haut et l'écran d'accueil du matin. */
export function sunSvg(): string {
  return `<svg viewBox="0 0 64 64" aria-hidden="true">
    <g stroke="${M.sunRay}" stroke-width="4.5" stroke-linecap="round">
      <line x1="32" y1="5" x2="32" y2="12"/>
      <line x1="32" y1="52" x2="32" y2="59"/>
      <line x1="5" y1="32" x2="12" y2="32"/>
      <line x1="52" y1="32" x2="59" y2="32"/>
      <line x1="13" y1="13" x2="18" y2="18"/>
      <line x1="46" y1="46" x2="51" y2="51"/>
      <line x1="51" y1="13" x2="46" y2="18"/>
      <line x1="18" y1="46" x2="13" y2="51"/>
    </g>
    <circle cx="32" cy="32" r="16" fill="${M.sun}" stroke="${M.vitEdge}" stroke-width="3"/>
    <circle cx="27" cy="27" r="4.5" fill="${M.sunGlow}" opacity=".85"/>
  </svg>`;
}

/** Décor fixe du matin : nuages doux et collines vertes ensoleillées, zéro animation. */
export function morningSkySvg(): string {
  return `<svg width="100%" height="100%" aria-hidden="true">
    <defs>
      <g id="cloud" fill="var(--matin-cloud)">
        <ellipse cx="0" cy="0" rx="44" ry="18"/>
        <ellipse cx="-24" cy="4" rx="26" ry="14"/>
        <ellipse cx="26" cy="5" rx="28" ry="13"/>
        <ellipse cx="2" cy="-10" rx="24" ry="16"/>
      </g>
    </defs>
    <svg x="14%" y="18%" overflow="visible"><use href="#cloud" transform="scale(.95)"/></svg>
    <svg x="52%" y="13%" overflow="visible"><use href="#cloud" transform="scale(.72)"/></svg>
    <svg x="85%" y="22%" overflow="visible"><use href="#cloud" transform="scale(1.08)"/></svg>
    <svg x="31%" y="32%" overflow="visible"><use href="#cloud" transform="scale(.56)" opacity=".7"/></svg>
  </svg>
  <svg class="matin-valley" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <g id="tree">
        <rect x="-5" y="28" width="10" height="24" rx="3" fill="${M.houseDoor}"/>
        <circle cx="0" cy="18" r="22" fill="var(--matin-hill-mid)"/>
        <circle cx="-13" cy="25" r="15" fill="var(--matin-hill-mid)"/>
        <circle cx="13" cy="25" r="15" fill="var(--matin-hill-mid)"/>
      </g>
      <g id="morning-house">
        <rect x="0" y="22" width="48" height="34" rx="3" fill="${M.houseWall}"/>
        <path d="M-6 24L24 0L54 24Z" fill="${M.houseRoof}"/>
        <rect x="19" y="36" width="10" height="20" rx="2" fill="${M.houseDoor}"/>
        <rect x="7" y="29" width="8" height="9" rx="1.5" fill="${M.windowSky}"/>
        <rect x="33" y="29" width="8" height="9" rx="1.5" fill="${M.windowSky}"/>
      </g>
    </defs>
    <path d="M0 64Q140 28 330 112T700 104T1000 52V300H0Z" fill="var(--matin-hill)"/>
    <g>
      <use href="#tree" transform="translate(36 42) scale(1.1)"/>
      <use href="#morning-house" transform="translate(88 58) scale(.92)"/>
      <use href="#tree" transform="translate(154 66) scale(.72)"/>
      <use href="#tree" transform="translate(876 58) scale(.85)"/>
      <use href="#tree" transform="translate(944 36) scale(1.15)"/>
      <path d="M0 98C178 82 280 166 496 122S780 68 1000 106V300H0Z" fill="var(--matin-hill-mid)"/>
    </g>
    <path d="M0 118C185 168 286 112 490 138S810 158 1000 84V300H0Z" fill="var(--matin-bg-deep)"/>
  </svg>`;
}

function star(x: number, y: number, scale = 1): string {
  return `<path transform="translate(${x} ${y}) scale(${scale})" d="M0 -9L3 -3L10 -2L5 3L6 10L0 6L-6 10L-5 3L-10 -2L-3 -3Z" fill="${M.sun}" stroke="${M.vitEdge}" stroke-width="1.2" stroke-linejoin="round"/>`;
}

function paw(x: number, y: number) {
  return `<ellipse cx="${x}" cy="${y}" rx="9" ry="8" fill="${C.body}" stroke="${C.outline}" stroke-width="3"/>`;
}

function makeGroup(markup: string): SVGGElement {
  const g = document.createElementNS(NS, 'g');
  g.innerHTML = markup;
  return g;
}

/** Tenue de jour de Petit Dragon : tee-shirt turquoise à soleil + short bleu. */
function dayOutfit(dragon: Dragon) {
  dragon.setProp(`
    <path d="M55 126Q100 113 145 126Q157 150 148 171H52Q43 150 55 126Z" fill="${M.shirt}" stroke="${M.ink}" stroke-width="3"/>
    <path d="M72 121Q100 136 128 121" fill="none" stroke="${M.shirtTrim}" stroke-width="5" stroke-linecap="round"/>
    <path d="M53 166H147" stroke="${M.shirtDark}" stroke-width="3"/>
    <circle cx="100" cy="148" r="10" fill="${M.sun}" stroke="${M.vitEdge}" stroke-width="2"/>
    <circle cx="97" cy="145" r="3" fill="${M.sunGlow}"/>
    <path d="M52 170H148Q152 186 144 196Q122 204 104 196L100 185L96 196Q78 204 56 196Q48 186 52 170Z" fill="${M.shorts}" stroke="${M.ink}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M54 176H146" stroke="${M.shortsDark}" stroke-width="2.5"/>
  `);
  for (const [arm, d] of [
    [dragon.parts.armL, 'M66 134Q59 141 56 149'],
    [dragon.parts.armR, 'M134 134Q141 141 144 149'],
  ] as const) {
    arm.insertBefore(
      makeGroup(`
        <path d="${d}" fill="none" stroke="${M.ink}" stroke-width="20" stroke-linecap="round"/>
        <path d="${d}" fill="none" stroke="${M.shirt}" stroke-width="14" stroke-linecap="round"/>
      `),
      arm.lastElementChild,
    );
  }
}

export interface MorningScene {
  react(): void;
  cleanup(): void;
}

/** Scène animée de Petit Dragon pour chaque étape du matin (et Papa Dragon pour le nez). */
export function mountMorningScene(container: HTMLElement, step: MorningStepId | 'done', reduced: boolean): MorningScene {
  const dragon = new Dragon('matin-dragon');
  const { root, head, armL, armR, legL, legR, tail, wingL, wingR } = dragon.parts;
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

  if (step !== 'pot') dayOutfit(dragon);

  if (step === 'pot') {
    root.style.transformOrigin = '0 0';
    root.setAttribute('transform', 'translate(18 0) scale(.82)');
    tail.style.display = 'none';
    armL.style.transform = 'rotate(-38deg)';
    armR.style.transform = 'rotate(38deg)';
    back.innerHTML = `
      <path d="M18 146V110Q18 99 30 101L62 131H142L168 103Q182 95 182 111V151Z" fill="${M.pot}" stroke="${M.ink}" stroke-width="4"/>
      <ellipse cx="100" cy="151" rx="83" ry="20" fill="${M.potLight}" stroke="${M.ink}" stroke-width="4"/>
      <ellipse cx="100" cy="151" rx="65" ry="13" fill="${M.potDark}"/>`;
    front.innerHTML = `
      <path d="M26 154Q100 182 174 154L166 188L174 202Q180 216 100 216T26 202L34 188Z" fill="${M.pot}" stroke="${M.ink}" stroke-width="4"/>
      <path d="M34 196Q100 210 166 196" stroke="${M.potDark}" fill="none" stroke-width="4"/>
      <path d="M18 149Q100 178 182 149Q191 166 172 169Q100 187 28 169Q9 166 18 149Z" fill="${M.potLight}" stroke="${M.ink}" stroke-width="4"/>
      <path d="M100 194Q79 181 94 179Q98 179 100 184Q108 174 112 182Q115 187 100 194" fill="${M.cream}"/>
      <path d="M71 151Q40 124 41 172L57 176Q56 162 78 160M129 151Q160 124 159 172L143 176Q144 162 122 160" fill="${C.body}" stroke="${C.outline}" stroke-width="3" stroke-linecap="round"/>`;
    for (const [leg, dx, sign] of [[legL, -30, 1], [legR, 30, -1]] as const) {
      const holder = makeGroup('');
      holder.setAttribute('transform', `translate(${dx} -27)`);
      holder.append(leg);
      front.append(holder);
      sway(leg, `rotate(${sign * 14}deg)`, `rotate(${-sign * 12}deg)`, 800);
    }
    sway(head, 'rotate(-4deg)', 'rotate(4deg)', 1800);
  } else if (step === 'habiller') {
    dragon.setMouth('grin');
    sway(armL, 'rotate(-68deg)', 'rotate(54deg)', 1600);
    sway(armR, 'rotate(64deg)', 'rotate(-54deg)', 1600);
    sway(head, 'rotate(-4deg)', 'rotate(4deg)', 1600);
    front.innerHTML = star(24, 52, .92) + star(180, 108, .72) + star(172, 42, .55);
  } else if (step === 'debarbouiller') {
    back.innerHTML = `
      <rect x="12" y="7" width="176" height="142" rx="38" fill="${M.mirror}" stroke="${M.sinkEdge}" stroke-width="6"/>
      <path d="M21 43L48 16H67L20 66Z M166 23L182 42L177 53L149 23Z" fill="${M.mirrorShine}"/>`;
    dragon.setMouth('grin');
    armR.style.display = 'none';
    front.innerHTML = `
      <path d="M15 182H185L170 209Q100 221 30 209Z" fill="${M.sink}" stroke="${M.sinkEdge}" stroke-width="4"/>
      <rect x="9" y="175" width="182" height="13" rx="6" fill="${M.white}" stroke="${M.sinkEdge}" stroke-width="3"/>
      <path d="M23 171V150Q23 136 40 140L47 143V152H33V171Z" fill="${M.sink}" stroke="${M.ink}" stroke-width="3"/>
      <path d="M139 135Q164 138 154 110" fill="none" stroke="${C.outline}" stroke-width="19" stroke-linecap="round"/>
      <path d="M139 135Q164 138 154 110" fill="none" stroke="${C.body}" stroke-width="13" stroke-linecap="round"/>
      <path d="M136 135Q148 138 151 131" fill="none" stroke="${M.ink}" stroke-width="20" stroke-linecap="round"/>
      <path d="M136 135Q148 138 151 131" fill="none" stroke="${M.shirt}" stroke-width="14" stroke-linecap="round"/>
      <g class="mc-cloth">
        <path d="M119 82Q120 71 135 71H151Q162 71 161 84L159 112Q159 118 151 118H125Q118 118 119 110Z" fill="${M.cloth}" stroke="${M.ink}" stroke-width="3.5" stroke-linejoin="round"/>
        <rect x="120" y="102" width="38" height="8" fill="${M.clothBand}" stroke="${M.clothEdge}" stroke-width="2"/>
        ${paw(154, 114)}
      </g>
      <g class="mc-drops">
        <path d="M46 68Q52 78 52 82A6 6 0 0 1 40 82Q40 78 46 68Z" fill="${M.water}" stroke="${M.waterDark}" stroke-width="2"/>
        <path d="M168 62Q173 70 173 73A5 5 0 0 1 163 73Q163 70 168 62Z" fill="${M.water}" stroke="${M.waterDark}" stroke-width="2"/>
        <circle cx="62" cy="100" r="6" fill="${M.foam}" stroke="${M.foamEdge}" stroke-width="1.6"/>
        <circle cx="52" cy="112" r="4" fill="${M.foam}" stroke="${M.foamEdge}" stroke-width="1.6"/>
        <circle cx="116" cy="96" r="5" fill="${M.foam}" stroke="${M.foamEdge}" stroke-width="1.6"/>
      </g>`;
    sway(front.querySelector<SVGGElement>('.mc-cloth')!, 'translate(-6%, -2%) rotate(-7deg)', 'translate(2%, 3%) rotate(5deg)', 540);
    sway(front.querySelector<SVGGElement>('.mc-drops')!, 'translateY(0)', 'translateY(-3%)', 900);
    sway(head, 'rotate(-3deg)', 'rotate(3deg)', 1100);
  } else if (step === 'nez') {
    // Papa Dragon à droite tient doucement une pipette de sérum physiologique à la narine de Petit Dragon.
    dragon.el.setAttribute('viewBox', '-14 0 242 220');
    const shadow = dragon.el.querySelector('ellipse');
    if (shadow) {
      shadow.setAttribute('cx', '104');
      shadow.setAttribute('rx', '98');
    }
    root.style.transformOrigin = '0 0';
    root.setAttribute('transform', 'translate(-12 46) scale(.72)');
    tail.style.display = 'none';
    wingR.style.display = 'none';
    dragon.setMouth('smile');
    dragon.look(0.85, -0.15, 0);

    // Papa Dragon (plus grand, rassurant, souriant, penché tendrement vers Petit Dragon)
    back.innerHTML = `
      <g class="mc-papa">
        <path d="M180 120Q210 92 222 104Q216 116 218 128Q204 126 196 138Z" fill="${C.wing}" stroke="${M.papaOutline}" stroke-width="3.2" stroke-linejoin="round"/>
        <ellipse cx="156" cy="204" rx="18" ry="10" fill="${M.papaBody}" stroke="${M.papaOutline}" stroke-width="3.2"/>
        <ellipse cx="192" cy="204" rx="18" ry="10" fill="${M.papaBody}" stroke="${M.papaOutline}" stroke-width="3.2"/>
        <ellipse cx="174" cy="156" rx="44" ry="50" fill="${M.papaBody}" stroke="${M.papaOutline}" stroke-width="3.5"/>
        <path d="M135 128Q174 116 212 130Q221 158 212 192Q174 205 136 192Q126 158 135 128Z" fill="${M.papaShirt}" stroke="${M.ink}" stroke-width="3.2"/>
        <path d="M150 125Q174 139 198 125" fill="none" stroke="${M.cream}" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M174 134V197" stroke="${M.papaShirtDark}" stroke-width="2.6"/>
        <g transform="translate(168 68) rotate(-8)">
          <path d="M-32 -28Q-46 -60 -24 -64Q-22 -42 -12 -34Z" fill="${C.horn}" stroke="${M.papaOutline}" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M24 -32Q38 -62 20 -64Q18 -44 10 -36Z" fill="${C.horn}" stroke="${M.papaOutline}" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M-6 -38L2 -54L10 -38Z" fill="${C.spike}" stroke="${M.papaOutline}" stroke-width="3" stroke-linejoin="round"/>
          <ellipse cx="0" cy="0" rx="52" ry="44" fill="${M.papaBody}" stroke="${M.papaOutline}" stroke-width="3.5"/>
          <ellipse cx="-16" cy="16" rx="28" ry="17" fill="${M.papaLight}"/>
          <ellipse cx="-26" cy="10" rx="3.2" ry="2.2" fill="${M.papaOutline}"/>
          <ellipse cx="-12" cy="11" rx="3" ry="2.2" fill="${M.papaOutline}"/>
          <ellipse cx="-34" cy="18" rx="7.5" ry="5" fill="${C.cheek}" opacity=".65"/>
          <ellipse cx="14" cy="16" rx="7.5" ry="5" fill="${C.cheek}" opacity=".65"/>
          <circle cx="-22" cy="-7" r="11.5" fill="${C.eyeWhite}" stroke="${M.papaOutline}" stroke-width="2.8"/>
          <circle cx="8" cy="-8" r="11.5" fill="${C.eyeWhite}" stroke="${M.papaOutline}" stroke-width="2.8"/>
          <circle cx="-25" cy="-5" r="6.5" fill="${C.pupil}"/>
          <circle cx="5" cy="-6" r="6.5" fill="${C.pupil}"/>
          <circle cx="-23" cy="-8" r="2.2" fill="${C.eyeWhite}"/>
          <circle cx="7" cy="-9" r="2.2" fill="${C.eyeWhite}"/>
          <path d="M-32 -21Q-22 -26 -13 -21M-2 -22Q8 -27 18 -21" fill="none" stroke="${M.papaOutline}" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M-24 23Q-10 32 4 23" fill="none" stroke="${C.mouth}" stroke-width="3.2" stroke-linecap="round"/>
        </g>
      </g>`;

    // Bras de Papa Dragon + pipette de sérum physiologique dirigée tout doux vers la narine de Petit Dragon (~66, 112)
    front.innerHTML = `
      <g class="mc-pipette-hand">
        <path d="M144 142Q122 146 106 128" fill="none" stroke="${M.papaOutline}" stroke-width="22" stroke-linecap="round"/>
        <path d="M144 142Q122 146 106 128" fill="none" stroke="${M.papaBody}" stroke-width="16" stroke-linecap="round"/>
        <path d="M145 142Q132 146 124 140" fill="none" stroke="${M.ink}" stroke-width="22" stroke-linecap="round"/>
        <path d="M145 142Q132 146 124 140" fill="none" stroke="${M.papaShirt}" stroke-width="16" stroke-linecap="round"/>
        <g transform="translate(88 122) rotate(-62)">
          <path d="M-4 -24H4L6 -10H10Q13 -10 13 -5V13Q13 20 6 20H-6Q-13 20 -13 13V-5Q-13 -10 -10 -10H-6Z" fill="${M.pipette}" stroke="${M.pipetteEdge}" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M-10 2H10V12Q10 17 5 17H-5Q-10 17 -10 12Z" fill="${M.pipetteLiquid}"/>
          <path d="M-10 20H10L13 27Q0 30 -13 27Z" fill="${M.pipette}" stroke="${M.pipetteEdge}" stroke-width="2.5" stroke-linejoin="round"/>
        </g>
        <ellipse cx="104" cy="128" rx="11" ry="9" fill="${M.papaBody}" stroke="${M.papaOutline}" stroke-width="3"/>
      </g>
      <g class="mc-saline-drop">
        <path d="M68 113Q71 118 71 120A3.2 3.2 0 0 1 64.6 120Q64.6 118 68 113Z" fill="${M.water}" stroke="${M.waterDark}" stroke-width="1.6"/>
        <circle cx="75" cy="117" r="2" fill="${M.foam}" stroke="${M.waterDark}" stroke-width="1.1"/>
      </g>
      <g class="mc-love">
        <path d="M106 54C102 50 92 44 96 38Q100 32 106 39Q112 32 116 38C120 44 110 50 106 54Z" fill="${M.heart}" stroke="${M.cream}" stroke-width="2"/>
      </g>`;

    sway(front.querySelector<SVGGElement>('.mc-pipette-hand')!, 'translate(2%, 1%) rotate(2deg)', 'translate(-1.5%, -1%) rotate(-2deg)', 1200);
    sway(front.querySelector<SVGGElement>('.mc-saline-drop')!, 'translate(0, 0) scale(.85)', 'translate(-2%, -2%) scale(1.1)', 1200);
    sway(front.querySelector<SVGGElement>('.mc-love')!, 'translateY(3%)', 'translateY(-6%)', 1600);
    sway(head, 'rotate(-5deg)', 'rotate(-1deg)', 1800);
  } else if (step === 'vitamine') {
    dragon.setMouth('open');
    dragon.look(0.35, 0.25, 0);
    armR.style.display = 'none';
    front.innerHTML = `
      <g class="mc-dropper">
        <g transform="translate(172 60) rotate(-120)">
          <rect x="-12" y="10" width="24" height="36" rx="6" fill="${M.bottle}" stroke="${M.ink}" stroke-width="3"/>
          <rect x="-7" y="0" width="14" height="11" rx="3" fill="${M.bottleCap}" stroke="${M.ink}" stroke-width="2.8"/>
          <path d="M-3 -10H3L5 0H-5Z" fill="${M.pipette}" stroke="${M.ink}" stroke-width="2.2"/>
          <rect x="-9" y="20" width="18" height="16" rx="2" fill="${M.bottleLabel}"/>
          <circle cx="0" cy="28" r="5" fill="${M.vitGold}" stroke="${M.vitEdge}" stroke-width="1.6"/>
        </g>
      </g>
      <path d="M139 135Q166 144 152 119" fill="none" stroke="${C.outline}" stroke-width="19" stroke-linecap="round"/>
      <path d="M139 135Q166 144 152 119" fill="none" stroke="${C.body}" stroke-width="13" stroke-linecap="round"/>
      <path d="M136 135Q148 139 152 133" fill="none" stroke="${M.ink}" stroke-width="20" stroke-linecap="round"/>
      <path d="M136 135Q148 139 152 133" fill="none" stroke="${M.shirt}" stroke-width="14" stroke-linecap="round"/>
      <g class="mc-spoon">
        <path d="M105 117Q120 112 132 116L154 120L153 125L131 122Q118 128 106 123Q101 120 105 117Z" fill="${M.spoon}" stroke="${M.spoonEdge}" stroke-width="2.8" stroke-linejoin="round"/>
        ${paw(154, 121)}
      </g>
      <g class="mc-vit-drop">
        <circle cx="118" cy="96" r="14" fill="${M.vitGlow}" opacity=".55"/>
        <path d="M118 82Q127 94 127 99A9 9 0 0 1 109 99Q109 94 118 82Z" fill="${M.vitGold}" stroke="${M.vitEdge}" stroke-width="2.6" stroke-linejoin="round"/>
        <circle cx="115" cy="97" r="2.6" fill="${M.vitGlow}"/>
      </g>
      <g class="mc-vit-glow">${star(30, 56, .8)}${star(180, 108, .65)}${star(46, 134, .5)}</g>`;
    sway(front.querySelector<SVGGElement>('.mc-vit-drop')!, 'translateY(-4%)', 'translateY(8%)', 950);
    sway(front.querySelector<SVGGElement>('.mc-dropper')!, 'rotate(-3deg)', 'rotate(3deg)', 1400);
    sway(front.querySelector<SVGGElement>('.mc-vit-glow')!, 'translateY(0)', 'translateY(-4%)', 1400);
    sway(head, 'rotate(-3deg)', 'rotate(3deg)', 1500);
  } else {
    // Routine du matin terminée : Petit Dragon rayonne, prêt pour une super journée !
    dragon.setMouth('grin');
    back.innerHTML = `
      <g class="mc-done-sun">
        <g stroke="${M.sunRay}" stroke-width="5" stroke-linecap="round">
          <line x1="36" y1="6" x2="36" y2="15"/>
          <line x1="36" y1="57" x2="36" y2="66"/>
          <line x1="6" y1="36" x2="15" y2="36"/>
          <line x1="57" y1="36" x2="66" y2="36"/>
          <line x1="15" y1="15" x2="21" y2="21"/>
          <line x1="51" y1="51" x2="57" y2="57"/>
          <line x1="57" y1="15" x2="51" y2="21"/>
          <line x1="21" y1="51" x2="15" y2="57"/>
        </g>
        <circle cx="36" cy="36" r="18" fill="${M.sun}" stroke="${M.vitEdge}" stroke-width="3"/>
        <circle cx="30" cy="30" r="5" fill="${M.sunGlow}" opacity=".85"/>
      </g>`;
    front.innerHTML = `<g class="mc-done-stars">${star(174, 38, .95)}${star(186, 118, .7)}${star(22, 128, .65)}</g>`;
    sway(armL, 'rotate(102deg)', 'rotate(124deg)', 900);
    sway(armR, 'rotate(-102deg)', 'rotate(-124deg)', 900);
    sway(wingL, 'rotate(-14deg)', 'rotate(6deg)', 1100);
    sway(wingR, 'rotate(14deg)', 'rotate(-6deg)', 1100);
    sway(head, 'rotate(-4deg)', 'rotate(4deg)', 1400);
    sway(front.querySelector<SVGGElement>('.mc-done-stars')!, 'translateY(2%)', 'translateY(-5%)', 1300);
  }

  let heart: SVGElement | null = null;
  let reaction: Animation | undefined;
  return {
    react() {
      reaction?.cancel();
      heart?.remove();
      if (!reduced) dragon.wink();
      heart = makeGroup(`<path d="M27 64C21 58 3 48 9 37Q16 26 27 38Q38 26 45 37C51 48 33 58 27 64Z" fill="${M.heart}" stroke="${M.cream}" stroke-width="3"/>`);
      heart.setAttribute('class', 'mc-heart');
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
