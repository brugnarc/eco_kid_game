// L'arrivée : une petite scène d'une dizaine de secondes par destination, jouée par le dragon
// (pièces animées et choix facultatifs, rien à lire).

import type { WalkIn } from './direction';
import { ask } from './activities';
import type { classics } from '../../content/voiture';
import type { GameContext } from '../../core/types';
import { OBJECTS } from '../../content/objects';
import { dur, wait } from '../../core/time';
import { Dragon, DRAGON_COLORS as D } from '../../mascot/dragon';
import { confetti, heartSvg, spawn, svgGroup } from '../../mascot/celebrations/fx';
import { h } from '../../ui/tap';
import { PLACES, SCENERY, inline } from './art';
import { UNICORN_HEAD, Unicorn } from './licorne';
import type { PlaceId } from './trip';

type Stop = () => void;
interface Stage {
  ctx: GameContext;
  el: HTMLElement;
  layer: HTMLElement;
  actor(cls: string): Dragon;
  walkIn: WalkIn;
}

const DINK = `stroke="${D.outline}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
const INK = 'stroke="var(--road-ink)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';

export function anim(el: Element, frames: Keyframe[], ms: number, o: KeyframeAnimationOptions = {}): Animation {
  return el.animate(frames, { fill: 'both', easing: 'ease-in-out', ...o, duration: dur(ms), delay: dur((o.delay as number) ?? 0) });
}

const pop = (el: Element, ms = 450) => anim(el, [{ transform: 'scale(0)' }, { transform: 'scale(1.15)', offset: 0.7 }, { transform: 'scale(1)' }], ms);

/** Une pièce ajoutée au dessin d'un personnage, qui grandit depuis (x, y) du viewBox 200×220. */
function part(parent: SVGElement, markup: string, x: number, y: number): SVGGElement {
  const g = svgGroup(parent, markup);
  g.style.transformBox = 'view-box';
  g.style.transformOrigin = `${x / 2}% ${y / 2.2}%`;
  return g;
}

// ---------- Le coiffeur ----------

const thick = (d: string, color: string, w = 12) =>
  `<path d="${d}" fill="none" stroke="${D.outline}" stroke-width="${w + 6}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;

/** Un point du crâne : angle (degrés, 0 = sommet), distance (1 = au bord). */
const onHead = (a: number, k: number): [number, number] => [100 + Math.sin((a * Math.PI) / 180) * 58 * k, 80 - Math.cos((a * Math.PI) / 180) * 50 * k];

/** Une mèche pointue et recourbée, plantée sur le crâne. */
function lock(a: number, len: number, bend: number, color: string): string {
  const p = (da: number, k: number) => onHead(a + da, k).map((v) => v.toFixed(1)).join(' ');
  return `<path d="M${p(-21, 0.82)} Q${p(-20 + bend * 0.2, 1 + len * 0.6)} ${p(bend, 1 + len)} Q${p(14 + bend * 0.4, 1 + len * 0.45)} ${p(21, 0.82)} Z" fill="var(${color})" ${DINK}/>`;
}

/** La tignasse : [angle, longueur, courbure] ; les mèches du dessous d'abord. */
const LOCKS: [number, number, number][] = [
  [-112, 0.9, -34], [112, 0.9, 34], [-88, 1.15, -22], [88, 1.15, 26], [-66, 0.95, 24], [66, 1, -22],
  [-46, 1.25, -20], [46, 1.2, 24], [-26, 1, 20], [28, 1.05, -18], [-8, 1.35, -14], [12, 1.1, 22],
];

const RAINBOW = ['--road-car', '--road-lamp', '--road-yellow', '--road-green', '--road-blue', '--road-violet', '--road-pink'];
const ball = (x: number, y: number, r: number, color: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(${color})" ${DINK}/>`;

export const HAIRDOS: { id: string; svg: string }[] = [
  {
    id: 'crete', // une crête arc-en-ciel
    svg: RAINBOW.map((col, i) => {
      const a = ((i - 3) * 17 * Math.PI) / 180;
      const p = (r: number, da = 0) => `${(100 + Math.sin(a + da) * r).toFixed(1)} ${(82 - Math.cos(a + da) * r).toFixed(1)}`;
      return `<path d="M${p(48, -0.17)} L${p(112 - Math.abs(i - 3) * 7)} L${p(48, 0.17)} Z" fill="var(${col})" ${DINK}/>`;
    }).join(''),
  },
  {
    id: 'boule', // une énorme boule rose et son nœud
    svg: [[46, 52, 25], [154, 52, 25], [42, 22, 28], [158, 22, 28], [62, -6, 30], [138, -6, 30], [100, -16, 34]].map(([x, y, r]) => ball(x, y, r, '--road-pink')).join('') +
      `<path d="M48 34 Q50 -22 100 -24 Q150 -22 152 34 Q126 22 100 32 Q74 22 48 34Z" fill="var(--road-pink)"/>` +
      `<path d="M128 -4 L106 -20 V14 Z M128 -4 L150 -20 V14 Z" fill="var(--road-blue)" ${DINK}/>` + ball(128, -4, 8, '--road-yellow'),
  },
  {
    id: 'palmier', // un palmier sur la tête
    svg: ['M100 20 Q60 -40 14 -8', 'M100 20 Q140 -40 186 -8', 'M100 20 Q62 -66 34 -54', 'M100 20 Q138 -66 166 -54', 'M100 20 Q96 -50 100 -78'].map((d) => thick(d, 'var(--road-green)', 15)).join('') +
      `<rect x="80" y="10" width="40" height="18" rx="9" fill="var(--road-car)" ${DINK}/>` + ball(100, 19, 7, '--road-yellow'),
  },
  {
    id: 'banane', // la banane du rockeur
    svg: `<path d="M42 58 Q34 20 70 8 Q60 -44 122 -42 Q178 -38 172 2 Q170 22 148 18 Q158 2 142 -4 Q126 -6 126 12 Q126 32 152 40 Q158 46 158 58 Q130 34 100 36 Q68 34 42 58Z" fill="var(--road-blue-dark)" ${DINK}/>
<path d="M80 4 Q80 -26 116 -28 M60 34 Q72 18 96 18" fill="none" stroke="var(--road-blue)" stroke-width="7" stroke-linecap="round"/>`,
  },
];

const CISEAUX = `<svg viewBox="0 0 120 120"><g class="vo-blade" fill="none"><path d="M24 12 L74 78" stroke="var(--road-ink)" stroke-width="17" stroke-linecap="round"/><path d="M24 12 L74 78" stroke="var(--road-metal)" stroke-width="9" stroke-linecap="round"/><circle cx="84" cy="92" r="14" stroke="var(--road-ink)" stroke-width="15"/><circle cx="84" cy="92" r="14" stroke="var(--road-car)" stroke-width="8"/></g>
<g class="vo-blade is-b" fill="none"><path d="M96 12 L46 78" stroke="var(--road-ink)" stroke-width="17" stroke-linecap="round"/><path d="M96 12 L46 78" stroke="var(--road-metal)" stroke-width="9" stroke-linecap="round"/><circle cx="36" cy="92" r="14" stroke="var(--road-ink)" stroke-width="15"/><circle cx="36" cy="92" r="14" stroke="var(--road-car)" stroke-width="8"/></g>
<circle cx="60" cy="59" r="5" fill="var(--road-yellow)" ${INK}/></svg>`;

async function coiffeur({ ctx, el, layer, actor, walkIn }: Stage): Promise<void> {
  const shelf = h('div', 'vo-shelf');
  for (const [col, tall] of [['--road-blue', 1], ['--road-pink', 0.7], ['--road-green', 0.9], ['--road-yellow', 0.6], ['--road-violet', 1]] as const) {
    const b = h('span', 'vo-bottle');
    b.style.background = `var(${col})`;
    b.style.height = `${tall * 100}%`;
    shelf.append(b);
  }
  el.prepend(shelf);
  const dragon = actor('is-middle');
  dragon.setMouth('grin');
  await walkIn(el, dragon);
  if (ctx.over) return;
  const hair = dragon.parts.head;
  const locks = LOCKS.map(([a, len, bend], i) => {
    const [x, y] = onHead(a, 1);
    return part(hair, lock(a, len, bend, i % 2 ? '--road-violet' : '--road-violet-dark'), x, y);
  });
  locks.forEach((g) => (g.style.transform = 'scale(0)'));
  void ctx.voice.say('Oh là là, tous ces cheveux !');
  dragon.setMouth('o');
  locks.forEach((g, i) => {
    anim(g, [{ transform: 'scale(0) rotate(-40deg)' }, { transform: 'scale(1.12)', offset: 0.7 }, { transform: 'scale(1)' }], 600, { delay: 200 + i * 110 });
    setTimeout(() => !ctx.over && ctx.sound.tone(380 + i * 55, 0.12, 'triangle', 0.1, 620 + i * 60), dur(200 + i * 110));
  });
  dragon.look(0, -1);
  await wait(2100);
  if (ctx.over) return;

  // clic, clac : les ciseaux passent au-dessus de sa tête, les mèches tombent
  const cut = h('div', 'vo-scissors', CISEAUX);
  el.append(cut);
  void ctx.voice.say('Clic, clac, clic, clac !');
  cut.querySelectorAll('.vo-blade').forEach((b, i) =>
    anim(b, [{ transform: 'rotate(0)' }, { transform: `rotate(${i ? -24 : 24}deg)` }], 150, { iterations: 16, direction: 'alternate' }),
  );
  anim(cut, [
    { transform: 'translate(-210%, -30%) rotate(70deg)' },
    { transform: 'translate(-110%, 20%) rotate(60deg)', offset: 0.2 },
    { transform: 'translate(-50%, -50%) rotate(95deg)', offset: 0.5 },
    { transform: 'translate(30%, 10%) rotate(120deg)', offset: 0.8 },
    { transform: 'translate(150%, -60%) rotate(140deg)' },
  ], 2400);
  dragon.add('head', [{ transform: 'rotate(-5deg)' }, { transform: 'rotate(5deg)' }], { duration: 300, iterations: 8, direction: 'alternate' });
  [...locks].sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left).forEach((g, i) => {
    anim(g, [{ transform: 'none', opacity: 1 }, { transform: `translate(${i % 2 ? 12 : -12}%, 75%) rotate(${i % 2 ? 160 : -160}deg)`, opacity: 0 }], 800, { delay: 420 + i * 125, easing: 'ease-in', fill: 'forwards' });
    if (i % 2) setTimeout(() => !ctx.over && ctx.sound.tone(2100, 0.05, 'square', 0.03, 1500), dur(420 + i * 125));
  });
  await wait(2500);
  if (ctx.over) return;
  cut.remove();
  locks.forEach((g) => g.remove());

  // la nouvelle coiffure, devant le miroir
  const choice=await ask(ctx,el,'Quelle coiffure veux-tu ?',HAIRDOS.map(a=>`<svg viewBox="0 -90 200 200">${a.svg}</svg>`));
  if(ctx.over)return;
  const style = HAIRDOS[choice];
  el.dataset.hair = style.id;
  anim(dragon.el, [{ transform: 'translateX(0)' }, { transform: 'translateX(-46%)' }], 600);
  const mirror = h('div', 'vo-mirror');
  el.append(mirror);
  const twin = actor('vo-twin');
  mirror.append(twin.el);
  anim(mirror, [{ transform: 'translateX(150%)' }, { transform: 'translateX(0)' }], 600, { easing: 'ease-out' });
  for (const d of [dragon, twin]) {
    pop(part(d.parts.head, style.svg, 100, 40), 600);
    d.setMouth('grin');
  }
  ctx.sound.play('sparkle');
  confetti(layer, 26, () => ctx.rng.next());
  void ctx.voice.say('Oh ! La belle coiffure !');
  dragon.look(1, -0.1);
  await wait(700);
  for (const d of [dragon, twin]) void d.happy().then(() => d.setMouth('grin'));
  await wait(1000);
  for (const d of [dragon, twin]) {
    d.add('head', [{ transform: 'rotate(-9deg)' }, { transform: 'rotate(9deg)' }], { duration: 380, iterations: 5, direction: 'alternate', easing: 'ease-in-out' });
  }
  await wait(2000);
}

// ---------- Les courses ----------

const CADDIE = `<svg viewBox="0 0 240 210">
<path d="M8 20 H40 L66 136 H206" fill="none" stroke="var(--road-ink)" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 20 H40 L66 136 H206" fill="none" stroke="var(--road-car)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M44 46 H228 L206 122 H62 Z" fill="var(--road-metal)" ${INK}/>
<path d="M54 70 H220 M58 96 H212 M86 48 L94 120 M122 48 L126 120 M158 48 L156 120 M194 48 L184 120" ${INK} fill="none" stroke-opacity=".45"/>
<path d="M66 136 L58 168 H204" fill="none" stroke="var(--road-ink)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="82" cy="184" r="17" fill="var(--road-tyre)" ${INK}/><circle cx="188" cy="184" r="17" fill="var(--road-tyre)" ${INK}/><circle cx="82" cy="184" r="6" fill="var(--road-metal)"/><circle cx="188" cy="184" r="6" fill="var(--road-metal)"/></svg>`;

/** Un sac plus gros que lui, dans ses bras (repère du dragon), les articles qui dépassent. */
const sac = (things: string[]) => `
${things.map((e, i) => `<text x="${[8, 100, 192][i]}" y="${[112, 148, 112][i]}" font-size="${[64, 46, 64][i]}" text-anchor="middle">${e}</text>`).join('')}
<path d="M6 110 Q100 124 194 110 L204 206 Q100 224 -4 206 Z" fill="var(--road-fur-cat)" ${INK}/>
<path d="M6 110 l14 14 l14 -11 l14 13 l14 -12 l14 13 l14 -12 l14 12 l14 -12 l14 12 l14 -13 l14 11 l14 -13 l14 10 l12 -12" fill="none" ${INK}/>
<path d="M100 194 C66 172 56 158 64 146 Q80 132 100 152 Q120 132 136 146 C144 158 134 172 100 194Z" fill="var(--road-car)" ${INK}/>`;

async function courses({ ctx, el, actor, walkIn }: Stage): Promise<void> {
  const things = ctx.rng.sample(OBJECTS.fruits, 3);
  const rack = h('div', 'vo-rack');
  for (let i = 0; i < 16; i++) rack.append(h('span', '', OBJECTS.fruits[(i * 3) % OBJECTS.fruits.length].emoji));
  el.prepend(rack);
  const dragon = actor('is-left');
  dragon.setMouth('grin');
  await walkIn(el, dragon);
  if (ctx.over) return;
  const cart = h('div', 'vo-cart');
  const load = h('div', 'vo-load');
  cart.append(load);
  cart.insertAdjacentHTML('beforeend', CADDIE);
  el.append(cart);
  anim(cart, [{ transform: 'translateX(160%)' }, { transform: 'translateX(-4%)', offset: 0.8 }, { transform: 'translateX(0)' }], 900, { easing: 'ease-out' });
  void ctx.voice.say('On remplit le caddie !');
  await wait(1700);
  if (ctx.over) return;

  const first=await ask(ctx,el,'Quel fruit veux-tu acheter en premier ?',things.map(t=>t.emoji));
  if(ctx.over)return;
  [things[0],things[first]]=[things[first],things[0]];
  await ctx.voice.count(3, (i) => {
    if (ctx.over) return;
    const it = h('span', 'vo-item', things[i - 1].emoji);
    load.append(it);
    dragon.add('armR', [{ transform: 'rotate(0)' }, { transform: 'rotate(-130deg)' }, { transform: 'rotate(0)' }], { duration: 600 });
    anim(it, [
      { transform: 'translate(-260%, -40%) scale(.5) rotate(-120deg)' },
      { transform: 'translate(-120%, -95%) scale(1.3) rotate(-40deg)', offset: 0.5 },
      { transform: 'translate(0, 12%) scale(1)', offset: 0.88 },
      { transform: 'none' },
    ], 720);
    ctx.sound.play('jump');
    setTimeout(() => {
      if (ctx.over) return;
      ctx.sound.play('pop');
      anim(cart, [{ transform: 'none' }, { transform: 'scale(1.05, .93)' }, { transform: 'none' }], 240);
    }, dur(640));
  }, 1150);
  if (ctx.over) return;

  // il sort du magasin avec un sac plus gros que lui
  anim(cart, [{ transform: 'none' }, { transform: 'translateX(220%)' }], 700, { easing: 'ease-in' });
  await wait(450);
  const bag = part(dragon.el, sac(things.map((t) => t.emoji)), 100, 212);
  pop(bag, 520);
  dragon.parts.root.append(bag);
  ctx.sound.play('drum');
  dragon.setMouth('o');
  void ctx.voice.say('Oh ! Quel gros sac !');
  await wait(1300);
  dragon.setMouth('grin');
  const step = 260;
  dragon.add('root', [{ transform: 'rotate(-7deg)' }, { transform: 'rotate(7deg)' }], { duration: step, iterations: 12, direction: 'alternate', easing: 'ease-in-out' });
  for (let i = 0; i < 8; i++) setTimeout(() => !ctx.over && ctx.sound.tone(i % 2 ? 180 : 150, 0.12, 'sine', 0.14, 110), dur(i * step));
  anim(dragon.el, [{ transform: 'translateX(0)' }, { transform: 'translateX(125%)' }], step * 11, { easing: 'linear' });
  await wait(step * 11);
}

// ---------- Monsieur Licorne ----------

const BALLON = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="var(--road-line)" ${INK}/><path d="M50 4 Q22 50 50 96 Q4 94 4 50 Q4 6 50 4Z" fill="var(--road-car)" ${INK}/><path d="M50 4 Q78 50 50 96 Q96 94 96 50 Q96 6 50 4Z" fill="var(--road-blue)" ${INK}/><circle cx="50" cy="50" r="10" fill="var(--road-yellow)" ${INK}/></svg>`;

async function licorne({ ctx, el, layer, actor, walkIn }: Stage): Promise<void> {
  const dragon = actor('is-left');
  for (const [cls, a] of [['is-house', { ...PLACES.licorne.art, svg: PLACES.licorne.art.svg.replace(UNICORN_HEAD, '') }], ['is-tree1', SCENERY.arbre], ['is-tree2', SCENERY.sapin], ['is-bush', SCENERY.buisson]] as const) {
    el.insertBefore(h('div', `vo-decor ${cls}`, inline(a)), dragon.el);
  }
  dragon.setMouth('grin');
  await walkIn(el, dragon);
  if (ctx.over) return;
  const uni = new Unicorn('vo-actor is-right');
  el.append(uni.el);
  const run = (who: Element, from: number, to: number, ms: number) =>
    anim(who, Array.from({ length: 9 }, (_, i) => ({ transform: `translate(${from + ((to - from) * i) / 8}%, ${i % 2 ? -7 : 0}%)` })), ms, { easing: 'linear' });
  void ctx.voice.say('Coucou, Monsieur Licorne !');
  uni.wave();
  run(uni.el, 70, 0, 900);
  await wait(1700);
  if (ctx.over) return;

  // le câlin
  run(dragon.el, 0, 36, 700);
  run(uni.el, 0, -36, 700);
  await wait(600);
  ctx.sound.play('kiss');
  void ctx.voice.say('Un gros câlin !');
  dragon.add('armR', [{ transform: 'rotate(0)' }, { transform: 'rotate(-78deg)' }], { duration: 250, fill: 'forwards' });
  dragon.add('armL', [{ transform: 'rotate(0)' }, { transform: 'rotate(-60deg)' }], { duration: 250, fill: 'forwards' });
  const lids = part(dragon.parts.head, [76, 124].map((x) => `<circle cx="${x}" cy="70" r="17.5" fill="${D.body}"/><path d="M${x - 11} 74 q11 -12 22 0" fill="none" ${DINK}/>`).join(''), 100, 70);
  const squeeze = [
    dragon.add('root', [{ transform: 'rotate(5deg)' }, { transform: 'rotate(11deg)' }], { duration: 450, iterations: 4, direction: 'alternate', fill: 'both', easing: 'ease-in-out' }),
    uni.hug(),
  ];
  for (let i = 0; i < 9; i++) {
    const heart = spawn(layer, 'fx-heart-small', 50 + (ctx.rng.next() - 0.5) * 12, 46, heartSvg());
    anim(heart, [
      { transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 },
      { transform: 'translate(-50%,-90%) scale(1)', opacity: 1, offset: 0.25 },
      { transform: `translate(${-50 + (ctx.rng.next() - 0.5) * 500}%, -420%) scale(1.1)`, opacity: 0 },
    ], 1500, { delay: i * 130 }).finished.then(() => heart.remove(), () => undefined);
  }
  await wait(2000);
  if (ctx.over) return;
  squeeze.forEach((a) => a.cancel());
  lids.remove();
  dragon.idle();
  dragon.parts.armL.getAnimations().forEach((a) => a.cancel());
  dragon.parts.armR.getAnimations().forEach((a) => a.cancel());
  dragon.setMouth('grin');
  run(dragon.el, 36, -14, 700);
  run(uni.el, -36, 14, 700);
  await wait(500);

  // le ballon passe de l'un à l'autre
  const ballEl = h('div', 'vo-ball', BALLON);
  el.append(ballEl);
  await ask(ctx,el,'Lance le ballon à Monsieur Licorne !',['⚽']);
  const spot = [-230, 230];
  const fly = 780;
  for (let i = 0; i < 5; i++) {
    if (ctx.over) return;
    const [a, b] = i % 2 ? [spot[1], spot[0]] : [spot[0], spot[1]];
    anim(ballEl, Array.from({ length: 9 }, (_, n) => {
      const t = n / 8;
      return { transform: `translate(${-50 + a + (b - a) * t}%, ${-4 * 190 * t * (1 - t)}%) rotate(${(b > a ? 1 : -1) * 300 * t}deg)` };
    }), fly, { easing: 'linear' });
    ctx.sound.tone(i % 2 ? 420 : 340, 0.18, 'sine', 0.16, 760);
    if (i % 2) uni.kick();
    else {
      dragon.add('armR', [{ transform: 'rotate(0)' }, { transform: 'rotate(-110deg)' }, { transform: 'rotate(0)' }], { duration: 420 });
      dragon.add('root', [{ transform: 'translateY(0)' }, { transform: 'translateY(-7%)' }, { transform: 'translateY(0)' }], { duration: 420 });
    }
    dragon.look(i % 2 ? 0.6 : 1, -0.7);
    await wait(fly);
  }
}


const SCENES: Record<keyof typeof classics, (set: Stage) => Promise<void>> = { coiffeur, courses, licorne };

/** Joue la scène ; `cleanup` reçoit de quoi tout arrêter si l'enfant quitte le jeu. */
export async function playScene(
  place: PlaceId,
  host: HTMLElement,
  ctx: GameContext,
  cleanup: (stop: Stop) => void,
  walkIn: WalkIn,
): Promise<void> {
  const el = h('div', `vo-scene is-${place}`);
  el.append(h('div', 'vo-floor'));
  const layer = h('div', 'vo-layer');
  host.append(el);
  const cast: Dragon[] = [];
  // à la fin de la partie, les acteurs restent en scène jusqu’à l’écran de fin
  cleanup(() => void wait(3000).then(() => cast.forEach((d) => d.destroy())));
  const actor = (cls: string) => {
    const d = new Dragon(cls === 'vo-twin' ? cls : `vo-actor ${cls}`);
    cast.push(d);
    el.append(d.el);
    return d;
  };
  el.append(layer);
  await SCENES[place as keyof typeof classics]({ ctx, el, layer, actor, walkIn });
}
