// Les trois postes de cuisine : plaque (burger), friteuse (frites), bar (boisson).
// Un poste est un SVG de 480 × 312 ; ses pièces se déplacent par transform. `act(action)` joue
// l'effet d'une étape de logic.ts ; le plat fini se trouve à PLATE (voir dishRect).

import type { GameContext } from '../../core/types';
import { dur, wait } from '../../core/time';
import { BASKET_FRIES, BUN, BUN_TOP, CHEESE, drink, bottle, FLOOR, FRAME, fries, POTATOES, SALAD, squeezer, STEAK, STRAW } from './art';
import type { Dish, Kind } from './logic';

const W = 480;
const H = 312;

const group = (cls = '', html = ''): SVGGElement => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  if (cls) el.setAttribute('class', cls);
  el.innerHTML = html;
  return el;
};

/** Joue une animation (durée au temps du jeu) ; se résout aussi si l'élément disparaît. */
export async function play(el: Element, frames: Keyframe[], ms: number, easing = 'ease-in-out'): Promise<void> {
  const a = el.animate(frames, { duration: dur(ms), easing });
  await Promise.race([a.finished.catch(() => undefined), wait(ms + 100)]);
}

interface Spot {
  x: number;
  y: number;
  /** Échelle. */
  s?: number;
  /** Étirement vertical : > 1, la pièce est vue plus de dessus (dans le bac). */
  k?: number;
  /** Rotation en degrés. */
  r?: number;
}

const css = ({ x, y, s = 1, k = 1, r = 0 }: Spot) => `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s}, ${s * k})`;

/** Une pièce : un groupe placé, une zone de toucher, et un corps qui tremble ou rebondit. */
class Piece {
  readonly el = group('ft-piece');
  readonly body: SVGGElement;
  spot!: Spot;

  /** `hit` = [x, y, largeur, hauteur] de la zone de toucher, dans le repère de la pièce. */
  constructor(art: string, spot: Spot, hit: number[]) {
    const [x, y, w, hh] = hit;
    this.el.innerHTML = `<rect class="ft-hit" x="${x}" y="${y}" width="${w}" height="${hh}" rx="24"/>`;
    this.body = group('ft-body', art);
    this.el.append(this.body);
    this.put(spot);
  }

  put(spot: Spot): void {
    this.spot = spot;
    this.el.style.transform = css(spot);
  }

  /** Va à `spot` en arc, par-dessus les autres pièces. */
  async go(spot: Spot, ms = 480, arc = 50): Promise<void> {
    const from = this.spot;
    this.el.parentNode?.append(this.el);
    this.put(spot);
    const top = { x: (from.x + spot.x) / 2, y: Math.min(from.y, spot.y) - arc, s: Math.max(from.s ?? 1, spot.s ?? 1), r: ((from.r ?? 0) + (spot.r ?? 0)) / 2 };
    await play(this.el, [{ transform: css(from) }, { transform: css(top), offset: 0.55 }, { transform: css(spot) }], ms);
  }

  squash(): Promise<void> {
    return play(this.body, [{ transform: 'scale(1)' }, { transform: 'scale(1.1, .84)' }, { transform: 'scale(.96, 1.07)' }, { transform: 'scale(1)' }], 380, 'ease-out');
  }

  shake(): void {
    void play(this.body, [0, -8, 8, -5, 4, 0].map((r) => ({ transform: `rotate(${r}deg)` })), 500);
  }
}

// ---------- décor ----------

/** Mur carrelé, étagère (visible sur tablette) et plan de travail ; débordent largement du cadre. */
const BACKDROP = `
  <defs>
    <pattern id="ft-tiles" width="60" height="40" patternUnits="userSpaceOnUse">
      <rect class="ftc-wall" width="60" height="40"/><path class="ftc-grout" d="M0 0 H60 M0 20 H60 M0 0 V20 M30 20 V40"/>
    </pattern>
    <radialGradient id="ft-halo"><stop class="ftc-halo-in" offset=".45"/><stop class="ftc-halo-out" offset="1"/></radialGradient>
  </defs>
  <rect x="-600" y="-800" width="1800" height="1000" fill="url(#ft-tiles)"/>
  <g class="ft-shelf" transform="translate(0 -84)">
    <rect class="ftc-wood ftc-line" x="10" y="0" width="460" height="14" rx="5"/>
    <text class="ftc-emoji" x="60" y="-5" font-size="54">🍅</text><text class="ftc-emoji" x="150" y="-5" font-size="54">🥔</text>
    <text class="ftc-emoji" x="240" y="-5" font-size="54">🧀</text><text class="ftc-emoji" x="330" y="-5" font-size="54">🥬</text>
    <text class="ftc-emoji" x="420" y="-5" font-size="54">🍓</text>
  </g>
  <rect class="ftc-top" x="-600" y="88" width="1800" height="1000"/>
  <rect class="ftc-top-edge" x="-600" y="88" width="1800" height="7"/>
  <rect class="ftc-front" x="-600" y="${H + 14}" width="1800" height="900"/>
  <rect class="ftc-front-edge" x="-600" y="${H + 14}" width="1800" height="9"/>`;

/** Le bac en inox du bas : un compartiment par ingrédient. */
const tray = (xs: number[], w: number) =>
  xs.map((x) => `<rect class="ftc-well" x="${x - w / 2}" y="208" width="${w}" height="100" rx="16"/>`).join('');

/** L'assiette (ou la planche) où se monte le plat. */
const PLATE = { x: 360, y: 150 };
const shadow = (x: number, y: number, rx: number) => `<ellipse class="ftc-shadow" cx="${x}" cy="${y}" rx="${rx}" ry="${rx * 0.28}"/>`;
const plate = (x: number, y: number) => `
  ${shadow(x, y + 26, 112)}
  <ellipse class="ftc-plate" cx="${x}" cy="${y + 18}" rx="110" ry="31"/>
  <ellipse class="ftc-plate-in" cx="${x}" cy="${y + 15}" rx="84" ry="21"/>`;

// ---------- un poste ----------

export interface Station {
  el: SVGSVGElement;
  /** Ce qui vole quand on touche pendant une cuisson. */
  fun: string;
  /** Les cibles de l'étape (les autres pièces ne répondent plus). */
  setTargets(ids: string[]): void;
  /** Montre la bonne cible (elle brille) et rend sa zone, pour y poser la main. */
  hint(id: string | null): DOMRect | null;
  shake(id: string): void;
  act(action: string): Promise<void>;
  /** Le plat fini à l'écran : sa place, au cadre de dishSvg(). Le cache sur le poste. */
  takeDish(): DOMRect;
}

interface Kit {
  decor: string;
  fun: string;
  pieces: Record<string, Piece>;
  /** Là où se monte le plat, et son échelle. */
  plate: Required<Pick<Spot, 'x' | 'y' | 's'>>;
  actions: Record<string, () => Promise<void>>;
  /** Les pièces qui forment le plat fini. */
  dish: Piece[];
  /** Les pièces derrière la façade (le panier de la friteuse), et cette façade. */
  behind?: Piece[];
  front?: string;
}

type Builder = (dish: Dish, ctx: GameContext, fx: Fx) => Kit;

/** Petits ronds qui montent : vapeur, bulles. */
type Fx = (cls: 'is-steam' | 'is-bubble', x: number, y: number, w: number, n: number, ms: number) => void;

/** Le grésillement : des souffles courts pendant toute la cuisson. */
async function sizzle(ctx: GameContext, ms: number, sound: 'whoosh' | 'bubble'): Promise<void> {
  for (let t = 0; t < ms && !ctx.over; t += 260) {
    ctx.sound.play(sound);
    await wait(260);
  }
}

const burger: Builder = (dish, ctx, fx) => {
  const S = 1.06;
  const on = (floor: number): Spot => ({ x: PLATE.x, y: PLATE.y + floor * S, s: S });
  const hit = [-74, -68, 148, 136];
  const row = (i: number, y: number, k: number): Spot => ({ x: 48 + i * 96, y, s: 0.6, k });
  const steak = new Piece(STEAK, row(0, 252, 1.6), hit);
  const pain = new Piece(BUN, row(1, 250, 1.6), hit);
  const fromage = new Piece(CHEESE, row(2, 250, 1.6), hit);
  const salade = new Piece(SALAD, row(3, 255, 1.6), hit);
  const chapeau = new Piece(BUN_TOP, row(4, 276, 1.15), [-74, -100, 148, 148]);
  const garnish = dish.option === 'fromage' ? fromage : salade;
  const grill: Spot = { x: 118, y: 128, s: 1.14 };
  const cook = async (cls: string) => {
    fx('is-steam', grill.x, grill.y - 12, 100, 9, 1300);
    steak.el.classList.add(cls);
    await sizzle(ctx, 1300, 'whoosh');
  };
  return {
    fun: '✨',
    plate: { ...PLATE, s: S },
    pieces: { steak, pain, fromage, salade, chapeau },
    dish: [pain, steak, garnish, chapeau],
    decor: `
      <rect class="ftc-steel ftc-line" x="8" y="84" width="220" height="112" rx="18"/>
      <rect class="ftc-grill" x="20" y="94" width="196" height="82" rx="12"/>
      <path class="ftc-grill-lines" d="M34 108 H202 M34 122 H202 M34 136 H202 M34 150 H202 M34 164 H202"/>
      <circle class="ftc-knob" cx="44" cy="186" r="6"/><circle class="ftc-knob" cx="192" cy="186" r="6"/>
      ${plate(PLATE.x, PLATE.y)}${tray([48, 144, 240, 336, 432], 90)}`,
    actions: {
      async cuire() {
        await steak.go(grill);
        await cook('is-cooking');
      },
      async retourner() {
        ctx.sound.play('jump');
        steak.el.classList.add('is-cooked');
        await play(
          steak.body,
          [
            { transform: `${css({ x: 0, y: 0 })} scaleY(1)` },
            { transform: `${css({ x: 0, y: -60 })} scaleY(-1.3)`, offset: 0.4 },
            { transform: `${css({ x: 0, y: -40 })} scaleY(1.2)`, offset: 0.7 },
            { transform: `${css({ x: 0, y: 0 })} scaleY(1)` },
          ],
          600,
        );
        await cook('is-done');
      },
      async pain() {
        await pain.go(on(FLOOR.pain));
        await pain.squash();
      },
      async poser() {
        await steak.go(on(FLOOR.steak));
        await steak.squash();
      },
      async garnir() {
        await garnish.go(on(FLOOR.garniture));
        await garnish.squash();
      },
      async fermer() {
        await chapeau.go(on(FLOOR.chapeau), 560, 80);
        ctx.sound.play('jump');
        await Promise.all([chapeau, garnish, steak, pain].map((p) => p.squash()));
      },
    },
  };
};

const friteuse: Builder = (dish, ctx, fx) => {
  const S = 1.08;
  const at: Spot = { x: 372, y: 148, s: S };
  const patates = new Piece(POTATOES, { x: 88, y: 258, s: 1 }, [-82, -52, 164, 102]);
  const ketchup = new Piece(squeezer('ketchup', '🍅'), { x: 270, y: 257, s: 0.98 }, [-54, -54, 108, 106]);
  const mayo = new Piece(squeezer('mayo', '🥚'), { x: 400, y: 257, s: 0.98 }, [-54, -54, 108, 106]);
  const up: Spot = { x: 120, y: 84, s: 1 };
  const down: Spot = { x: 120, y: 118, s: 1 };
  const panier = new Piece(
    `<path class="ftc-basket-back" d="M-70 -10 H70 L60 40 H-60 Z"/>
     <g class="ft-load is-raw">${BASKET_FRIES}</g>
     <path class="ftc-basket" d="M-72 -8 H72 M-66 10 H66 M-62 26 H62 M-70 -8 L-60 42 H60 L70 -8 M-44 -8 L-38 42 M-16 -8 L-14 42 M16 -8 L14 42 M44 -8 L38 42"/>
     <path class="ftc-handle-line" d="M70 -8 L112 -30"/><path class="ftc-handle" d="M84 -15 L114 -31"/>`,
    up,
    [-84, -56, 190, 126],
  );
  panier.body.classList.add('is-empty');
  const cornet = new Piece(fries(dish.option), at, [0, 0, 0, 0]);
  cornet.body.classList.add('no-sticks', 'no-sauce');
  const load = panier.body.querySelector('.ft-load')!;
  const squeezed = dish.option === 'ketchup' ? ketchup : mayo;
  return {
    fun: '🫧',
    plate: { x: at.x, y: at.y, s: S },
    pieces: { panier, cornet, patates, ketchup, mayo },
    dish: [cornet],
    behind: [panier],
    decor: `
      <rect class="ftc-steel-in ftc-line" x="18" y="76" width="204" height="70" rx="12"/>
      <rect class="ftc-oil" x="28" y="92" width="184" height="60"/>
      ${plate(at.x, at.y + 4)}${tray([88], 172)}${tray([270, 400], 120)}`,
    front: `
      <path class="ftc-oil-front" d="M28 118 Q44 112 60 118 T92 118 T124 118 T156 118 T188 118 T212 118 V160 H28 Z"/>
      <path class="ftc-steel ftc-line" d="M18 146 H222 V184 Q222 198 208 198 H32 Q18 198 18 184 Z"/>
      <circle class="ftc-knob" cx="52" cy="172" r="9"/><circle class="ftc-lamp" cx="188" cy="172" r="8"/>`,
    actions: {
      async couper() {
        ctx.sound.play('drum');
        // trois petits coups, puis les frites sautent dans le panier
        for (let i = 0; i < 3 && !ctx.over; i++) {
          await play(patates.body, [{ transform: 'scale(1)' }, { transform: 'scale(1.12, .7)' }, { transform: 'scale(1)' }], 190);
          if (ctx.over) return;
          ctx.sound.play('flip');
        }
        if (ctx.over) return;
        patates.body.innerHTML = `<g class="is-raw" transform="translate(0 -6)">${BASKET_FRIES}</g>`;
        await patates.squash();
        if (ctx.over) return;
        await patates.go({ ...up, s: 0.9 }, 560, 70);
        if (ctx.over) return;
        patates.el.remove();
        panier.body.classList.remove('is-empty');
        ctx.sound.play('pop');
        await panier.squash();
      },
      async plonger() {
        await panier.go(down, 420, 0);
        if (ctx.over) return;
        fx('is-bubble', 120, 138, 170, 10, 1400);
        fx('is-steam', 120, 96, 120, 4, 1400);
        load.classList.remove('is-raw');
        await sizzle(ctx, 1400, 'bubble');
        if (!ctx.over) ctx.sound.play('sparkle');
      },
      async sortir() {
        await panier.go(up, 380, 10);
        if (ctx.over) return;
        await panier.go({ x: 262, y: 34, s: 0.9, r: 32 }, 460, 10);
        if (ctx.over) return;
        panier.body.classList.add('is-empty');
        cornet.body.classList.remove('no-sticks');
        ctx.sound.play('pop');
        void cornet.squash();
        await panier.go(up, 420, 10);
      },
      async saucer() {
        const back = squeezed.spot;
        await squeezed.go({ x: at.x - 26, y: 12, s: 0.98, r: 152 }, 480, 10);
        if (ctx.over) return;
        ctx.sound.play('bubble');
        cornet.body.classList.remove('no-sauce');
        void play(cornet.body.querySelector('.ft-sauce')!, [{ transform: css({ x: 0, y: -50, s: 0.2 }) }, { transform: css({ x: 0, y: 0, s: 1.1 }), offset: 0.8 }, { transform: css({ x: 0, y: 0 }) }], 500);
        await squeezed.squash();
        if (ctx.over) return;
        await squeezed.go(back, 420, 10);
      },
    },
  };
};

const bar: Builder = (dish, ctx, fx) => {
  const S = 1.08;
  const at: Spot = { x: 240, y: 152, s: S };
  const hit = [-58, -88, 116, 174];
  const orange = new Piece(bottle('orange', '🍊'), { x: 70, y: 200, s: 1.08 }, hit);
  const fraise = new Piece(bottle('fraise', '🍓'), { x: 410, y: 200, s: 1.08 }, hit);
  const gobelet = new Piece(drink(dish.option), { x: 184, y: 266, s: 0.78 }, [-62, -70, 124, 116]);
  gobelet.body.classList.add('no-straw', 'no-level');
  const paille = new Piece(`<g transform="translate(-18 36)">${STRAW}</g>`, { x: 296, y: 258, s: 0.86, r: 38 }, [-58, -58, 116, 116]);
  const poured = dish.option === 'orange' ? orange : fraise;
  const side = dish.option === 'orange' ? 1 : -1;
  const stream = group(`ft-stream is-${dish.option}`, '<rect class="ftc-liquid" x="-6" width="12" height="118" rx="6"/>');
  return {
    fun: '🫧',
    plate: { x: at.x, y: at.y, s: S },
    pieces: { orange, fraise, gobelet, paille },
    dish: [gobelet],
    decor: `${shadow(70, 284, 58)}${shadow(410, 284, 58)}${shadow(at.x, at.y + 34, 78)}
      <ellipse class="ftc-wood ftc-line" cx="${at.x}" cy="${at.y + 28}" rx="76" ry="20"/>${tray([184, 296], 104)}`,
    actions: {
      async gobelet() {
        await gobelet.go(at);
        await gobelet.squash();
      },
      async verser() {
        const back = poured.spot;
        // le goulot (86 au-dessus du centre) arrive juste au-dessus du gobelet
        await poured.go({ x: at.x - side * 84, y: 6, s: 1.08, r: side * 112 }, 560, 0);
        stream.style.transform = css({ x: at.x, y: 44 });
        poured.el.before(stream);
        const level = gobelet.body.querySelector('.ft-level')!;
        gobelet.body.classList.remove('no-level');
        void sizzle(ctx, 1200, 'bubble');
        await play(level, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], 1300, 'linear');
        stream.remove();
        fx('is-bubble', at.x, at.y - 50, 50, 5, 500);
        await poured.go(back, 460, 0);
      },
      async paille() {
        await paille.go({ x: at.x + 18 * S, y: at.y - 36 * S - 60, s: S }, 420, 20);
        paille.el.remove();
        gobelet.body.classList.remove('no-straw');
        ctx.sound.play('jump');
        await play(gobelet.body.querySelector('.ft-straw')!, [{ transform: css({ x: 0, y: -60 }) }, { transform: css({ x: 0, y: 4 }), offset: 0.7 }, { transform: css({ x: 0, y: 0 }) }], 350);
        await gobelet.squash();
      },
    },
  };
};

const BUILDERS: Record<Kind, Builder> = { burger, frites: friteuse, boisson: bar };

export function createStation(dish: Dish, ctx: GameContext): Station {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', `0 0 ${W} ${H}`);
  el.setAttribute('class', 'ft-station');
  const fxLayer = group('ft-fx');
  const fx: Fx = (cls, x, y, w, n, ms) => {
    for (let i = 0; i < n; i++) {
      const c = group(cls, `<circle r="${cls === 'is-steam' ? 11 + 7 * ctx.rng.next() : 4 + 5 * ctx.rng.next()}"/>`);
      fxLayer.append(c);
      const px = x + (ctx.rng.next() - 0.5) * w;
      const rise = cls === 'is-steam' ? 80 : 34;
      const a = c.animate(
        [
          { transform: css({ x: px, y, s: 0.3 }), opacity: 0 },
          { transform: css({ x: px, y: y - rise * 0.3 }), opacity: 1, offset: 0.3 },
          { transform: css({ x: px + (ctx.rng.next() - 0.5) * 20, y: y - rise, s: 1.2 }), opacity: 0 },
        ],
        { duration: dur(700), delay: dur((i / n) * ms), easing: 'ease-out', fill: 'both' },
      );
      const gone = () => c.remove();
      a.finished.then(gone, gone);
    }
  };
  const kit = BUILDERS[dish.kind](dish, ctx, fx);
  el.innerHTML = BACKDROP + kit.decor;
  const behind = group();
  const pieces = group();
  for (const p of Object.values(kit.pieces)) (kit.behind?.includes(p) ? behind : pieces).append(p.el);
  el.append(behind, group('ft-front', kit.front), pieces);
  el.append(fxLayer);

  return {
    el,
    fun: kit.fun,
    setTargets(ids) {
      for (const [id, p] of Object.entries(kit.pieces)) {
        if (ids.includes(id)) p.el.dataset.id = id;
        else delete p.el.dataset.id;
      }
    },
    hint(id) {
      for (const [k, p] of Object.entries(kit.pieces)) p.el.classList.toggle('is-hint', k === id);
      return id ? kit.pieces[id].el.querySelector('.ft-hit')!.getBoundingClientRect() : null;
    },
    shake: (id) => kit.pieces[id].shake(),
    act: (action) => kit.actions[action](),
    takeDish() {
      const { x, y, s } = kit.plate;
      const m = el.getScreenCTM()!;
      const f = FRAME[dish.kind];
      const r = new DOMRect(m.e + (x + f.x * s) * m.a, m.f + (y + f.y * s) * m.d, f.w * s * m.a, f.w * s * m.d);
      kit.dish.forEach((p) => p.el.remove());
      return r;
    },
  };
}
