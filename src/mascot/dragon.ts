// Le dragon, mascotte du projet : petit, rond, orange (il ressort sur le lagon turquoise).
// Dessiné en SVG en PIÈCES SÉPARÉES (queue, ailes, pattes, corps, bras, tête, yeux, paupières,
// pupilles, bouche) animées par le code (Web Animations API). Jamais de suite d'images.
//
// Poses : idle (respire, cligne), listen (écoute), happy (saute), hmm (penche la tête), point (montre).
// Les poses tenues (listen, point) se combinent aux boucles (composite 'add').

import { dur } from '../core/time';

// ---- Palette du dragon (seul endroit des couleurs du dessin) ----
export const DRAGON_COLORS = {
  body: '#ff8a3d',
  bodyLight: '#ffb070',
  outline: '#7a3412',
  belly: '#ffe08a',
  bellyLine: '#f2b84b',
  wing: '#ffc93c',
  wingVein: '#e2662a',
  horn: '#fff3d6',
  spike: '#ffc93c',
  eyeWhite: '#ffffff',
  pupil: '#2b1a12',
  cheek: '#ff8fa3',
  mouth: '#7a1f12',
  tongue: '#ff6f7d',
};
// FIN-PALETTE : sous cette ligne, aucune couleur littérale (tools/check-style).

const C = DRAGON_COLORS;
const NS = 'http://www.w3.org/2000/svg';

export type PartName =
  | 'root'
  | 'tail'
  | 'wingL'
  | 'wingR'
  | 'legL'
  | 'legR'
  | 'body'
  | 'prop'
  | 'armL'
  | 'armR'
  | 'head'
  | 'pupils'
  | 'lidL'
  | 'lidR';

export type MouthShape = 'smile' | 'open' | 'o' | 'kiss' | 'grin';

/** Le point de pivot de chaque pièce, en unités du viewBox (0 0 200 220). */
const ORIGINS: Record<PartName, string> = {
  root: '100px 212px',
  tail: '140px 176px',
  wingL: '72px 120px',
  wingR: '128px 120px',
  legL: '78px 192px',
  legR: '122px 192px',
  body: '100px 204px',
  prop: '100px 160px',
  armL: '64px 134px',
  armR: '136px 134px',
  head: '100px 124px',
  pupils: '100px 72px',
  lidL: '76px 55px',
  lidR: '124px 55px',
};

/** Un membre « dessin animé » : trait épais de contour puis trait de couleur par-dessus. */
function limb(d: string, w: number, color: string): string {
  return `<path d="${d}" fill="none" stroke="${C.outline}" stroke-width="${w + 5}" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

const MOUTHS: Record<MouthShape, string> = {
  smile: `<path d="M89 107 Q100 116 111 107" fill="none" stroke="${C.mouth}" stroke-width="3.2" stroke-linecap="round"/>`,
  grin: `<path d="M86 104 Q100 120 114 104 Z" fill="${C.mouth}" stroke="${C.mouth}" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M93 111 Q100 116 107 111 Q100 108 93 111Z" fill="${C.tongue}"/>`,
  open: `<ellipse cx="100" cy="109" rx="9" ry="8" fill="${C.mouth}"/><ellipse cx="100" cy="113" rx="5.5" ry="3" fill="${C.tongue}"/>`,
  o: `<ellipse cx="100" cy="109" rx="4.5" ry="5" fill="${C.mouth}"/>`,
  kiss: `<path d="M96 104 Q103 106 99 109 Q104 111 96 114" fill="none" stroke="${C.mouth}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
};

function svgMarkup(): string {
  const wingR = 'M128 116 Q150 70 184 80 Q176 92 180 104 Q166 102 162 116 Q150 110 140 128 Z';
  const wingL = 'M72 116 Q50 70 16 80 Q24 92 20 104 Q34 102 38 116 Q50 110 60 128 Z';
  return `
<ellipse cx="100" cy="212" rx="54" ry="8" fill="var(--shadow)"/>
<g data-part="root">
  <g data-part="tail">
    ${limb('M138 182 Q172 190 176 162 Q178 146 166 140', 12, C.body)}
    <path d="M166 140 L158 124 L176 128 L174 146 Z" fill="${C.spike}" stroke="${C.outline}" stroke-width="3" stroke-linejoin="round"/>
  </g>
  <g data-part="wingL">
    <path d="${wingL}" fill="${C.wing}" stroke="${C.outline}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M62 118 Q40 92 24 84 M56 122 Q42 106 34 104" fill="none" stroke="${C.wingVein}" stroke-width="2.5" stroke-linecap="round"/>
  </g>
  <g data-part="wingR">
    <path d="${wingR}" fill="${C.wing}" stroke="${C.outline}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M138 118 Q160 92 176 84 M144 122 Q158 106 166 104" fill="none" stroke="${C.wingVein}" stroke-width="2.5" stroke-linecap="round"/>
  </g>
  <g data-part="legL">
    <ellipse cx="78" cy="202" rx="17" ry="11" fill="${C.body}" stroke="${C.outline}" stroke-width="3.5"/>
    <circle cx="70" cy="206" r="2.4" fill="${C.belly}"/><circle cx="78" cy="208" r="2.4" fill="${C.belly}"/><circle cx="86" cy="206" r="2.4" fill="${C.belly}"/>
  </g>
  <g data-part="legR">
    <ellipse cx="122" cy="202" rx="17" ry="11" fill="${C.body}" stroke="${C.outline}" stroke-width="3.5"/>
    <circle cx="114" cy="206" r="2.4" fill="${C.belly}"/><circle cx="122" cy="208" r="2.4" fill="${C.belly}"/><circle cx="130" cy="206" r="2.4" fill="${C.belly}"/>
  </g>
  <g data-part="body">
    <ellipse cx="100" cy="152" rx="50" ry="51" fill="${C.body}" stroke="${C.outline}" stroke-width="3.5"/>
    <ellipse cx="100" cy="162" rx="33" ry="36" fill="${C.belly}"/>
    <path d="M78 150 Q100 158 122 150 M74 166 Q100 175 126 166 M80 182 Q100 190 120 182" fill="none" stroke="${C.bellyLine}" stroke-width="2.5" stroke-linecap="round"/>
  </g>
  <g data-part="prop"></g>
  <g data-part="armL">
    ${limb('M66 134 Q54 146 52 160', 11, C.body)}
    <circle cx="52" cy="162" r="7" fill="${C.body}" stroke="${C.outline}" stroke-width="3"/>
  </g>
  <g data-part="armR">
    ${limb('M134 134 Q146 146 148 160', 11, C.body)}
    <circle cx="148" cy="162" r="7" fill="${C.body}" stroke="${C.outline}" stroke-width="3"/>
  </g>
  <g data-part="head">
    <path d="M62 44 Q48 18 64 12 Q66 30 78 38 Z" fill="${C.horn}" stroke="${C.outline}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M138 44 Q152 18 136 12 Q134 30 122 38 Z" fill="${C.horn}" stroke="${C.outline}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M90 34 L100 14 L110 34 Z M78 38 L84 24 L92 36 Z M122 38 L116 24 L108 36 Z" fill="${C.spike}" stroke="${C.outline}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="100" cy="78" rx="60" ry="50" fill="${C.body}" stroke="${C.outline}" stroke-width="3.5"/>
    <ellipse cx="100" cy="99" rx="31" ry="20" fill="${C.bodyLight}"/>
    <ellipse cx="91" cy="92" rx="3" ry="2.2" fill="${C.outline}"/><ellipse cx="109" cy="92" rx="3" ry="2.2" fill="${C.outline}"/>
    <ellipse cx="58" cy="94" rx="9" ry="6" fill="${C.cheek}" opacity=".75"/>
    <ellipse cx="142" cy="94" rx="9" ry="6" fill="${C.cheek}" opacity=".75"/>
    <circle cx="76" cy="70" r="15" fill="${C.eyeWhite}" stroke="${C.outline}" stroke-width="3"/>
    <circle cx="124" cy="70" r="15" fill="${C.eyeWhite}" stroke="${C.outline}" stroke-width="3"/>
    <g data-part="pupils">
      <circle cx="78" cy="72" r="9" fill="${C.pupil}"/><circle cx="122" cy="72" r="9" fill="${C.pupil}"/>
      <circle cx="81.5" cy="68" r="3.2" fill="${C.eyeWhite}"/><circle cx="125.5" cy="68" r="3.2" fill="${C.eyeWhite}"/>
    </g>
    <g data-part="lidL"><ellipse cx="76" cy="70" rx="16.5" ry="16.5" fill="${C.body}" stroke="${C.outline}" stroke-width="3"/></g>
    <g data-part="lidR"><ellipse cx="124" cy="70" rx="16.5" ry="16.5" fill="${C.body}" stroke="${C.outline}" stroke-width="3"/></g>
    <g data-mouth>${MOUTHS.smile}</g>
  </g>
</g>`;
}

type KF = Keyframe[];

export class Dragon {
  readonly el: SVGSVGElement;
  readonly parts: Record<PartName, SVGGElement>;
  private mouthEl: SVGGElement;
  private loops: Animation[] = [];
  private held: Animation[] = [];
  private blinkTimer = 0;
  private detachedTicks = 0;
  private asleep = false;
  private gaze = 'translate(0px, 0px)';
  private lookAnim: Animation | null = null;
  private destroyed = false;

  constructor(className = 'dragon') {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 200 220');
    svg.setAttribute('class', className);
    svg.setAttribute('aria-hidden', 'true');
    svg.style.overflow = 'visible';
    svg.innerHTML = svgMarkup();
    this.el = svg;
    const parts = {} as Record<PartName, SVGGElement>;
    for (const name of Object.keys(ORIGINS) as PartName[]) {
      const g = svg.querySelector<SVGGElement>(`[data-part="${name}"]`)!;
      g.style.transformBox = 'view-box';
      g.style.transformOrigin = ORIGINS[name];
      parts[name] = g;
    }
    parts.lidL.style.transform = 'scaleY(0)';
    parts.lidR.style.transform = 'scaleY(0)';
    this.parts = parts;
    this.mouthEl = svg.querySelector<SVGGElement>('[data-mouth]')!;
    this.idle();
  }

  /** Anime une pièce. Durées en ms (mises à l'échelle du mode test). */
  anim(part: PartName, keyframes: KF, opts: KeyframeAnimationOptions & { duration: number }): Animation {
    const o: KeyframeAnimationOptions = { ...opts, duration: dur(opts.duration) };
    if (typeof opts.delay === 'number') o.delay = dur(opts.delay);
    return this.parts[part].animate(keyframes, o);
  }

  /** Anime une pièce par-dessus ses boucles (les transformations s'additionnent). */
  add(part: PartName, keyframes: KF, opts: KeyframeAnimationOptions & { duration: number }): Animation {
    return this.anim(part, keyframes, { ...opts, composite: 'add' });
  }

  setMouth(shape: MouthShape): void {
    this.mouthEl.innerHTML = MOUTHS[shape];
  }

  /** Les yeux regardent vers (dx, dy), chacun entre -1 et 1. */
  look(dx: number, dy: number, ms = 250): void {
    if (this.destroyed) return;
    const next = `translate(${dx * 4}px, ${dy * 4}px)`;
    this.lookAnim?.cancel();
    this.lookAnim = this.anim('pupils', [{ transform: this.gaze }, { transform: next }], { duration: ms, fill: 'forwards' });
    this.gaze = next;
  }

  blink(): void {
    for (const lid of ['lidL', 'lidR'] as const) {
      this.anim(lid, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], {
        duration: 220,
        easing: 'ease-in-out',
      });
    }
  }

  wink(): void {
    this.anim('lidR', [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }, { transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], {
      duration: 600,
    });
  }

  private scheduleBlink(): void {
    clearTimeout(this.blinkTimer);
    if (this.destroyed) return;
    this.blinkTimer = window.setTimeout(() => {
      if (this.destroyed) return;
      if (!this.el.isConnected) {
        if (++this.detachedTicks >= 2) {
          this.destroy();
          return;
        }
        return this.scheduleBlink();
      }
      this.detachedTicks = 0;
      this.blink();
      this.scheduleBlink();
    }, 2200 + Math.random() * 2600);
  }

  private clearHeld(): void {
    this.held.forEach((a) => a.cancel());
    this.held = [];
  }

  private clearLoops(): void {
    this.loops.forEach((a) => a.cancel());
    this.loops = [];
  }

  /** Repos : respire, bat doucement des ailes, remue la queue, cligne des yeux. */
  idle(): void {
    if (this.destroyed) return;
    if (this.asleep) {
      this.asleep = false;
      for (const [lid, x] of [['lidL', 76], ['lidR', 124]] as const) {
        const g = this.parts[lid];
        g.getAnimations().forEach((a) => a.cancel());
        g.innerHTML = `<ellipse cx="${x}" cy="70" rx="16.5" ry="16.5" fill="${C.body}" stroke="${C.outline}" stroke-width="3"/>`;
        g.style.transform = 'scaleY(0)';
      }
    }
    this.clearHeld();
    this.clearLoops();
    this.setMouth('smile');
    this.look(0, 0);
    const loop = { duration: 2600, iterations: Infinity, easing: 'ease-in-out' };
    this.loops.push(
      this.anim('body', [{ transform: 'scale(1,1)' }, { transform: 'scale(1.03,.97)' }, { transform: 'scale(1,1)' }], loop),
      this.anim('head', [{ transform: 'translateY(0)' }, { transform: 'translateY(3px)' }, { transform: 'translateY(0)' }], loop),
      this.anim('armL', [{ transform: 'rotate(0)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(0)' }], loop),
      this.anim('armR', [{ transform: 'rotate(0)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(0)' }], loop),
      this.anim('wingL', [{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(0)' }], { ...loop, duration: 1800 }),
      this.anim('wingR', [{ transform: 'rotate(0)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(0)' }], { ...loop, duration: 1800 }),
      this.anim('tail', [{ transform: 'rotate(-4deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-4deg)' }], { ...loop, duration: 2000 }),
    );
    this.scheduleBlink();
  }

  /** Dort : respire, yeux fermés pour de bon (une courbe par œil). */
  sleep(): void {
    if (this.destroyed) return;
    this.idle();
    this.asleep = true;
    clearTimeout(this.blinkTimer);
    for (const [lid, x] of [['lidL', 76], ['lidR', 124]] as const) {
      const g = this.parts[lid];
      g.getAnimations().forEach((a) => a.cancel());
      g.style.transform = 'none';
      g.innerHTML = `<circle cx="${x}" cy="70" r="17.5" fill="${DRAGON_COLORS.body}"/><path d="M${x - 12} 70 q12 11 24 0" fill="none" stroke="${DRAGON_COLORS.outline}" stroke-width="3.5" stroke-linecap="round"/>`;
    }
  }

  /** Écoute : tête penchée, une main à l'oreille, yeux vers le haut. */
  listen(): void {
    if (this.destroyed) return;
    this.clearHeld();
    this.setMouth('smile');
    const hold = { duration: 400, fill: 'forwards' as const, easing: 'ease-out' };
    this.held.push(
      this.add('head', [{ transform: 'rotate(0)' }, { transform: 'rotate(-10deg)' }], hold),
      this.add('armL', [{ transform: 'rotate(0)' }, { transform: 'rotate(118deg)' }], hold),
    );
    this.look(-0.4, -0.5);
  }

  /** Montre du bras vers la gauche ou la droite (de l'écran). */
  point(side: 'left' | 'right' = 'right'): void {
    if (this.destroyed) return;
    this.clearHeld();
    this.setMouth('grin');
    const hold = { duration: 350, fill: 'forwards' as const, easing: 'cubic-bezier(.3,1.4,.5,1)' };
    if (side === 'right') {
      this.held.push(
        this.add('armR', [{ transform: 'rotate(0)' }, { transform: 'rotate(-62deg)' }], hold),
        this.add('head', [{ transform: 'rotate(0)' }, { transform: 'rotate(6deg)' }], hold),
      );
      this.look(1, 0.1);
    } else {
      this.held.push(
        this.add('armL', [{ transform: 'rotate(0)' }, { transform: 'rotate(62deg)' }], hold),
        this.add('head', [{ transform: 'rotate(0)' }, { transform: 'rotate(-6deg)' }], hold),
      );
      this.look(-1, 0.1);
    }
  }

  /** Réussite : petit saut, bras en l'air, grand sourire. */
  happy(): Promise<void> {
    if (this.destroyed) return Promise.resolve();
    this.clearHeld();
    this.setMouth('grin');
    const d = 700;
    this.add('root', [
      { transform: 'translateY(0) scale(1,1)' },
      { transform: 'translateY(4px) scale(1.08,.9)', offset: 0.15 },
      { transform: 'translateY(-34px) scale(.95,1.06)', offset: 0.5 },
      { transform: 'translateY(2px) scale(1.06,.94)', offset: 0.85 },
      { transform: 'translateY(0) scale(1,1)' },
    ], { duration: d, easing: 'ease-in-out' });
    this.add('armL', [{ transform: 'rotate(0)' }, { transform: 'rotate(120deg)', offset: 0.4 }, { transform: 'rotate(120deg)', offset: 0.7 }, { transform: 'rotate(0)' }], { duration: d });
    this.add('armR', [{ transform: 'rotate(0)' }, { transform: 'rotate(-120deg)', offset: 0.4 }, { transform: 'rotate(-120deg)', offset: 0.7 }, { transform: 'rotate(0)' }], { duration: d });
    this.add('wingL', [{ transform: 'rotate(0)' }, { transform: 'rotate(-25deg)' }, { transform: 'rotate(0)' }, { transform: 'rotate(-25deg)' }, { transform: 'rotate(0)' }], { duration: d });
    this.add('wingR', [{ transform: 'rotate(0)' }, { transform: 'rotate(25deg)' }, { transform: 'rotate(0)' }, { transform: 'rotate(25deg)' }, { transform: 'rotate(0)' }], { duration: d });
    const tail = this.add('tail', [{ transform: 'rotate(0)' }, { transform: 'rotate(18deg)' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(0)' }], { duration: d });
    return tail.finished.then(() => {
      if (!this.destroyed) this.setMouth('smile');
    }, () => undefined);
  }

  /** Erreur douce : « hmm », penche la tête, regarde en l'air, puis revient. */
  hmm(): Promise<void> {
    if (this.destroyed) return Promise.resolve();
    this.clearHeld();
    this.setMouth('o');
    this.look(0.6, -0.7);
    const d = 1300;
    this.add('head', [{ transform: 'rotate(0)' }, { transform: 'rotate(12deg)', offset: 0.3 }, { transform: 'rotate(12deg)', offset: 0.75 }, { transform: 'rotate(0)' }], { duration: d, easing: 'ease-in-out' });
    const arm = this.add('armR', [{ transform: 'rotate(0)' }, { transform: 'rotate(-140deg)', offset: 0.3 }, { transform: 'rotate(-140deg)', offset: 0.75 }, { transform: 'rotate(0)' }], { duration: d, easing: 'ease-in-out' });
    return arm.finished.then(() => {
      if (this.destroyed) return;
      this.setMouth('smile');
      this.look(0, 0);
    }, () => undefined);
  }

  /** Pose une pièce de décor (guitare…) devant le ventre, sous les bras. */
  setProp(markup: string): SVGGElement {
    this.parts.prop.innerHTML = markup;
    return this.parts.prop;
  }

  /** Arrête toutes les animations (avant un numéro de fête qui pilote tout lui-même). */
  freeze(): void {
    this.clearHeld();
    this.clearLoops();
    for (const g of Object.values(this.parts)) g.getAnimations().forEach((a) => a.cancel());
  }

  destroy(): void {
    this.destroyed = true;
    clearTimeout(this.blinkTimer);
    this.freeze();
    this.el.remove();
  }
}
