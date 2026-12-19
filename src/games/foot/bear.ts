// L'ours gardien, copain du dragon et de Monsieur Licorne : même gabarit (viewBox 0 0 200 220,
// pieds en 100 212), mêmes rondeurs, même contour brun. Maillot violet au « 1 », gros gants jaunes.
// Dessiné en pièces animées séparément : il se balance, plonge, attrape, tombe, tape dans la main.

import { dur } from '../../core/time';
import { DRAGON_COLORS as D } from '../../mascot/dragon';
import { ballMarkup, u } from './art';

type Part = 'root' | 'legL' | 'legR' | 'body' | 'armL' | 'armR' | 'head' | 'lids' | 'hugged' | 'dizzy';
export type BearMouth = 'smile' | 'open' | 'grin' | 'o';

/** Pivot de chaque pièce, en unités du dessin. */
const PIVOT: Record<Part, [number, number]> = {
  root: [100, 212], legL: [80, 192], legR: [120, 192], body: [100, 204], armL: [66, 134], armR: [134, 134],
  head: [100, 126], lids: [100, 72], hugged: [100, 178], dizzy: [100, 22],
};

const INK = `stroke="${D.outline}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
const v = (name: string) => `var(--foot-${name})`;
const limb = (d: string, color: string, w = 13) =>
  `<path d="${d}" fill="none" stroke="${D.outline}" stroke-width="${w + 5}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
const eye = (x: number) =>
  `<circle cx="${x}" cy="72" r="15" fill="${D.eyeWhite}" ${INK}/><circle cx="${x + (x < 100 ? 1.5 : -1.5)}" cy="73.5" r="9.5" fill="${D.pupil}"/><circle cx="${x + 3}" cy="69" r="3.6" fill="${D.eyeWhite}"/>`;
/** Un gros gant de gardien : la paume, le pouce, le poignet. `side` : -1 à gauche, 1 à droite. */
const glove = (x: number, y: number, side: number) => `
    <ellipse cx="${x}" cy="${y}" rx="17" ry="18" fill="${v('glove')}" ${INK}/>
    <ellipse cx="${x - side * 14}" cy="${y - 4}" rx="7" ry="9" fill="${v('glove')}" ${INK} transform="rotate(${side * 25} ${x - side * 14} ${y - 4})"/>
    <path d="M${x - 13} ${y - 11} Q${x} ${y - 17} ${x + 13} ${y - 11}" fill="none" stroke="${v('glove-edge')}" stroke-width="5" stroke-linecap="round"/>
    <path d="M${x - 6} ${y + 2} v8 M${x} ${y + 3} v9 M${x + 6} ${y + 2} v8" fill="none" stroke="${v('glove-edge')}" stroke-width="2.5" stroke-linecap="round"/>`;

const MOUTHS: Record<BearMouth, string> = {
  smile: `<path d="M100 101 V106 M88 105 Q94 113 100 106 Q106 113 112 105" fill="none" stroke="${D.mouth}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  grin: `<path d="M100 101 V104 M86 104 Q100 124 114 104 Z" fill="${D.mouth}" stroke="${D.mouth}" stroke-width="2.5" stroke-linejoin="round"/><path d="M93 112 Q100 118 107 112 Q100 109 93 112Z" fill="${D.tongue}"/>`,
  open: `<path d="M100 101 V104" stroke="${D.mouth}" stroke-width="3" stroke-linecap="round"/><ellipse cx="100" cy="111" rx="9" ry="8" fill="${D.mouth}"/><ellipse cx="100" cy="115" rx="5.5" ry="3" fill="${D.tongue}"/>`,
  o: `<path d="M100 101 V105" stroke="${D.mouth}" stroke-width="3" stroke-linecap="round"/><ellipse cx="100" cy="111" rx="5" ry="6" fill="${D.mouth}"/>`,
};

const dizzyStar = (x: number, y: number) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const k = i % 2 ? 5 : 11;
    return `${(x + Math.cos(a) * k).toFixed(1)} ${(y + Math.sin(a) * k).toFixed(1)}`;
  });
  return `<path d="M${pts.join(' L')} Z" fill="${v('gold')}" stroke="${D.outline}" stroke-width="2.5" stroke-linejoin="round"/>`;
};

const MARKUP = `
<g data-p="root">
  <ellipse cx="100" cy="212" rx="62" ry="8" fill="var(--shadow)"/>
  <g data-p="body">
    <ellipse cx="100" cy="154" rx="50" ry="49" fill="${v('jersey')}" ${INK}/>
    <path d="M58 132 Q100 150 142 132" fill="none" stroke="${v('jersey-dark')}" stroke-width="6" stroke-linecap="round"/>
    <ellipse cx="100" cy="168" rx="28" ry="26" fill="${v('jersey-dark')}" opacity=".35"/>
    <path d="M94 156 L104 148 V184 M94 184 H114" fill="none" stroke="${v('gold')}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M60 186 Q100 210 140 186" fill="none" stroke="${D.outline}" stroke-width="3" stroke-linecap="round" opacity=".35"/>
  </g>
  <g data-p="legL"><ellipse cx="78" cy="201" rx="18" ry="12" fill="${v('bear')}" ${INK}/>
    <ellipse cx="78" cy="204" rx="9" ry="5" fill="${v('bear-light')}"/></g>
  <g data-p="legR"><ellipse cx="122" cy="201" rx="18" ry="12" fill="${v('bear')}" ${INK}/>
    <ellipse cx="122" cy="204" rx="9" ry="5" fill="${v('bear-light')}"/></g>
  <g data-p="head">
    <circle cx="52" cy="40" r="21" fill="${v('bear')}" ${INK}/><circle cx="52" cy="40" r="11" fill="${v('bear-ear')}"/>
    <circle cx="148" cy="40" r="21" fill="${v('bear')}" ${INK}/><circle cx="148" cy="40" r="11" fill="${v('bear-ear')}"/>
    <ellipse cx="100" cy="80" rx="60" ry="51" fill="${v('bear')}" ${INK}/>
    <path d="M90 32 q5 -12 10 -1 q5 -12 10 1" fill="${v('bear')}" ${INK}/>
    <path d="M58 58 Q66 40 86 34" fill="none" stroke="${v('bear-light')}" stroke-width="7" stroke-linecap="round" opacity=".55"/>
    <ellipse cx="100" cy="104" rx="31" ry="22" fill="${v('bear-light')}"/>
    <path d="M89 93 Q100 86 111 93 Q108 102 100 103 Q92 102 89 93Z" fill="${v('nose')}" stroke="${v('nose')}" stroke-width="2" stroke-linejoin="round"/>
    <ellipse cx="96" cy="91.5" rx="3.5" ry="2" fill="${D.eyeWhite}" opacity=".7"/>
    <g data-mouth>${MOUTHS.smile}</g>
    <ellipse cx="54" cy="98" rx="9" ry="6" fill="${D.cheek}" opacity=".75"/><ellipse cx="146" cy="98" rx="9" ry="6" fill="${D.cheek}" opacity=".75"/>
    ${eye(74)}${eye(126)}
    <g data-p="lids">${[74, 126].map((x) => `<circle cx="${x}" cy="72" r="17" fill="${v('bear')}"/><path d="M${x - 11} 72 q11 10 22 0" fill="none" ${INK}/>`).join('')}</g>
    <g data-p="dizzy">${dizzyStar(60, 14)}${dizzyStar(140, 8)}${dizzyStar(100, -4)}</g>
  </g>
  <g data-p="hugged"><g transform="translate(100 178) scale(.56)">${ballMarkup()}</g></g>
  <g data-p="armL">${limb('M66 134 Q46 152 37 178', v('bear'))}${glove(35, 184, -1)}</g>
  <g data-p="armR">${limb('M134 134 Q154 152 163 178', v('bear'))}${glove(165, 184, 1)}</g>
</g>`;

/** Angles des bras (degrés, bras gauche ; le droit en miroir) pour chaque geste. */
const ARMS = { down: 0, ready: 38, reach: 118, hug: -34, flail: 128, five: 100 };

export class Bear {
  readonly el: SVGSVGElement;
  private parts = {} as Record<Part, SVGGElement>;
  private mouthEl: SVGGElement;
  private blinkTimer = 0;
  private alive = true;
  private rand: () => number;

  constructor(cls: string, rand: () => number = () => 0.5) {
    this.rand = rand;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 200 220');
    svg.setAttribute('class', cls);
    svg.setAttribute('aria-hidden', 'true');
    svg.style.overflow = 'visible';
    svg.innerHTML = MARKUP;
    this.el = svg;
    for (const name of Object.keys(PIVOT) as Part[]) {
      const g = svg.querySelector<SVGGElement>(`[data-p="${name}"]`)!;
      g.style.transformBox = 'view-box';
      g.style.transformOrigin = `${PIVOT[name][0]}px ${PIVOT[name][1]}px`;
      this.parts[name] = g;
    }
    this.mouthEl = svg.querySelector<SVGGElement>('[data-mouth]')!;
    for (const p of ['lids', 'hugged', 'dizzy'] as const) this.parts[p].style.opacity = '0';
    const loop = { iterations: Infinity, direction: 'alternate' as const };
    this.anim('body', [{ transform: 'scale(1)' }, { transform: 'scale(1.03, .97)' }], 1200, loop);
    this.anim('head', [{ transform: 'translateY(0)' }, { transform: `translateY(${u(2.5)})` }], 1200, loop);
    this.arms('ready', 0);
    this.blinkLater();
  }

  private anim(part: Part, frames: Keyframe[], ms: number, o: KeyframeAnimationOptions = {}): Animation {
    return this.parts[part].animate(frames, { easing: 'ease-in-out', ...o, duration: dur(ms) });
  }

  /** Amène une pièce à une pose et l'y laisse. */
  private pose(part: Part, transform: string, ms: number, easing = 'cubic-bezier(.3,1.3,.5,1)'): Animation {
    return this.anim(part, [{ transform }], Math.max(1, ms), { fill: 'forwards', easing, composite: 'replace' });
  }

  private blinkLater(): void {
    clearTimeout(this.blinkTimer);
    if (!this.alive) return;
    this.blinkTimer = window.setTimeout(() => {
      if (this.el.isConnected && this.parts.lids.style.opacity === '0') {
        this.anim('lids', [{ opacity: 0 }, { opacity: 1, offset: 0.05 }, { opacity: 1, offset: 0.95 }, { opacity: 0 }], 180, { easing: 'linear' });
      }
      this.blinkLater();
    }, 2000 + this.rand() * 2500);
  }

  mouth(shape: BearMouth): void {
    this.mouthEl.innerHTML = MOUTHS[shape];
  }

  /** Les deux bras dans un geste (le droit en miroir du gauche). */
  arms(kind: keyof typeof ARMS, ms = 250, easing?: string): void {
    this.pose('armL', `rotate(${ARMS[kind]}deg)`, ms, easing);
    this.pose('armR', `rotate(${-ARMS[kind]}deg)`, ms, easing);
  }

  private show(part: Part, on: boolean): void {
    this.parts[part].style.opacity = on ? '1' : '0';
  }

  /** Prêt à plonger : genoux pliés, gants ouverts. */
  ready(ms = 300): void {
    this.mouth('smile');
    this.show('lids', false);
    this.show('dizzy', false);
    this.parts.dizzy.getAnimations().forEach((a) => a.cancel());
    this.arms('ready', ms);
    this.pose('root', 'none', ms);
    this.pose('legL', 'none', ms);
    this.pose('legR', 'none', ms);
  }

  /** Il se concentre : s'accroupit un peu, regarde le ballon. */
  crouch(): void {
    this.mouth('o');
    this.pose('root', `translateY(${u(6)}) scale(1.06, .93)`, 220);
    this.arms('ready', 220);
  }

  /** En vol : bras tendus devant lui, vers le ballon. */
  reach(ms = 200): void {
    this.mouth('open');
    this.pose('root', 'none', ms);
    this.arms('reach', ms, 'ease-out');
    this.pose('legL', 'rotate(18deg)', ms);
    this.pose('legR', 'rotate(-18deg)', ms);
  }

  /** Il attrape le ballon contre son ventre (ou le lâche). */
  holding(on: boolean): void {
    this.show('hugged', on);
    if (on) this.arms('hug', 120, 'ease-out');
  }

  /** Attrapé ! Il serre le ballon contre lui, les yeux fermés de bonheur, en se dandinant. */
  async hug(): Promise<void> {
    this.holding(true);
    this.pose('legL', 'none', 250);
    this.pose('legR', 'none', 250);
    this.mouth('grin');
    this.show('lids', true);
    await this.anim('root', [{ transform: 'rotate(0)' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(0)' }], 1300).finished.catch(() => undefined);
    this.show('lids', false);
  }

  /** Il bascule en arrière, assis, le ballon serré, et se relève d'un coup de rein. */
  async rollBack(): Promise<void> {
    this.pose('legL', `translate(${u(-4)}, ${u(-10)}) rotate(-30deg)`, 250);
    this.pose('legR', `translate(${u(4)}, ${u(-10)}) rotate(30deg)`, 250);
    await this.anim('root', [
      { transform: 'none' },
      { transform: `translateY(${u(14)}) rotate(-16deg) scale(1.05, .92)`, offset: 0.35 },
      { transform: `translateY(${u(12)}) rotate(10deg) scale(1.05, .92)`, offset: 0.7 },
      { transform: 'none' },
    ], 1100).finished.catch(() => undefined);
    this.pose('legL', 'none', 200);
    this.pose('legR', 'none', 200);
  }

  /** Il renvoie le ballon (le ballon du dessin disparaît, le jeu le fait rouler). */
  toss(): Promise<unknown> {
    this.show('hugged', false);
    this.arms('ready', 200);
    this.mouth('grin');
    return this.anim('root', [{ transform: 'none' }, { transform: `translateY(${u(4)}) scale(1.06, .94)` }, { transform: `translateY(${u(-6)})` }, { transform: 'none' }], 400).finished.catch(() => undefined);
  }

  /** Raté ! Il tombe sur les fesses, les jambes en l'air, des étoiles autour de la tête. */
  async plop(): Promise<void> {
    this.holding(false);
    this.mouth('o');
    this.arms('flail', 200);
    this.pose('legL', `translate(${u(-12)}, ${u(-26)}) rotate(-35deg)`, 220);
    this.pose('legR', `translate(${u(12)}, ${u(-26)}) rotate(35deg)`, 220);
    this.pose('root', `translateY(${u(16)}) scale(1.08, .88)`, 220, 'cubic-bezier(.3,1.8,.5,1)');
    this.show('dizzy', true);
    this.anim('dizzy', [{ transform: 'rotate(-12deg) scale(1)' }, { transform: 'rotate(12deg) scale(1.15)' }], 380, { iterations: Infinity, direction: 'alternate' });
    // les bras moulinent un peu
    this.anim('armL', [{ transform: `rotate(${ARMS.flail}deg)` }, { transform: `rotate(${ARMS.flail - 35}deg)` }], 180, { iterations: 6, direction: 'alternate' });
    this.anim('armR', [{ transform: `rotate(${-ARMS.flail}deg)` }, { transform: `rotate(${35 - ARMS.flail}deg)` }], 180, { iterations: 6, direction: 'alternate' });
    this.anim('head', [{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(0)' }], 700, { iterations: 2, composite: 'add' });
    await new Promise((r) => setTimeout(r, dur(1500)));
    this.mouth('grin');
  }

  /** Il lève la main pour taper dans celle du dragon (à sa gauche). */
  five(): void {
    this.mouth('grin');
    this.pose('armL', `rotate(${ARMS.five}deg)`, 300);
    this.pose('armR', 'rotate(-20deg)', 300);
  }

  /** Il applaudit, gants devant le ventre, pendant `ms`. */
  clap(ms: number): void {
    const n = Math.max(2, Math.round(ms / 300));
    this.mouth('grin');
    this.anim('armL', [{ transform: 'rotate(-8deg)' }, { transform: 'rotate(-46deg)' }], 150, { iterations: n, direction: 'alternate', fill: 'forwards' });
    this.anim('armR', [{ transform: 'rotate(8deg)' }, { transform: 'rotate(46deg)' }], 150, { iterations: n, direction: 'alternate', fill: 'forwards' });
    this.anim('root', [{ transform: 'translateY(0)' }, { transform: `translateY(${u(-5)})` }], 300, { iterations: Math.ceil(n / 2), direction: 'alternate', composite: 'add' });
  }

  /** Une petite marche sur place (pendant qu'on le déplace). */
  walk(ms: number): void {
    const n = Math.max(1, Math.round(ms / 260));
    this.anim('legL', [{ transform: 'translateY(0)' }, { transform: `translateY(${u(-9)})` }, { transform: 'translateY(0)' }], 260, { iterations: n, composite: 'add' });
    this.anim('legR', [{ transform: 'translateY(0)' }, { transform: 'translateY(0)' }, { transform: `translateY(${u(-9)})` }, { transform: 'translateY(0)' }], 260, { iterations: n, composite: 'add' });
  }

  destroy(): void {
    this.alive = false;
    clearTimeout(this.blinkTimer);
  }
}
