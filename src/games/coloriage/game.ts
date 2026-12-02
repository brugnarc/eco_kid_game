// Coloriage magique, jeu pour s'amuser (1 pièce par dessin).
// Arthur choisit un des six dessins, touche une couleur de la palette (la voix la nomme), puis
// une zone : la couleur s'y répand depuis le doigt avec quelques étincelles. Fini quand toutes
// les zones sont coloriées (ou par le bouton cadre, qui apparaît à mi-chemin) : le dessin
// rejoint la galerie, gardée dans la sauvegarde du socle.

import type { CustomGame, GameContext } from '../../core/types';
import { COLORS, colorById } from '../../content/colors';
import { createChoices } from '../../ui/choices';
import { onTap, h } from '../../ui/tap';
import { dur, wait } from '../../core/time';
import { DRAWINGS, VIEWBOX, addToGallery, isComplete, type Artwork, type Drawing } from './drawings';
import './coloriage.css';

const SVGNS = 'http://www.w3.org/2000/svg';
const ID = 'coloriage';
let uid = 0;

function cssOf(colorId: string | undefined): string {
  return colorId ? colorById(colorId)?.css ?? 'var(--white)' : 'var(--white)';
}

/** Le dessin en SVG. Avec `paint`, chaque zone a son calque de peinture (clip) pour l'effet. */
export function drawingSvg(dr: Drawing, colors: Record<string, string>, paint = false): SVGSVGElement {
  const k = `col${++uid}`;
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', VIEWBOX);
  svg.setAttribute('class', 'col-svg');
  let html = '';
  if (paint) html += `<defs>${dr.zones.map((z) => `<clipPath id="${k}-${z.id}"><path d="${z.d}"/></clipPath>`).join('')}</defs>`;
  for (const z of dr.zones) {
    html += `<g class="col-zone" data-zone="${z.id}">`;
    html += `<path class="col-base" d="${z.d}" style="fill:${cssOf(colors[z.id])}"/>`;
    if (paint) html += `<g class="col-paint" clip-path="url(#${k}-${z.id})"></g>`;
    html += `<path class="col-line" d="${z.d}"/></g>`;
  }
  for (const d of dr.deco) html += `<path class="col-deco is-${d.kind}" d="${d.d}"/>`;
  svg.innerHTML = html;
  return svg;
}

const game: CustomGame = {
  type: 'custom',
  id: ID,
  title: 'Coloriage magique',
  icon: '🖍️',
  kind: 'fun',
  price: 1,

  start(ctx: GameContext) {
    const wrap = h('div', 'col-wrap');
    ctx.stage.append(wrap);
    const cleanups: (() => void)[] = [];
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, dur(ms)));

    // ---- 1. le choix du dessin ----
    const pickArea = h('div', 'col-pick');
    wrap.append(pickArea);
    const board = createChoices(
      DRAWINGS.map((dr) => ({ id: dr.id, name: dr.name, visual: { render: (el: HTMLElement) => el.append(drawingSvg(dr, {})) } })),
      'card',
      (id) => {
        if (ctx.over) return;
        board.setEnabled(false);
        board.win(id);
        ctx.sound.play('pop');
        const dr = DRAWINGS.find((d) => d.id === id)!;
        void ctx.voice.say(`${dr.name.charAt(0).toUpperCase()}${dr.name.slice(1)} !`);
        later(() => {
          board.destroy();
          pickArea.remove();
          color(dr);
        }, 700);
      },
    );
    pickArea.append(board.el);
    cleanups.push(() => board.destroy());
    ctx.setPrompt('Quel dessin ?');
    later(() => void ctx.voice.say('Quel dessin ?'), 300);

    // ---- 2. colorier ----
    const color = (dr: Drawing) => {
      wrap.dataset.drawing = dr.id;
      const painted: Record<string, string> = {};
      const paper = h('div', 'col-paper');
      const svg = drawingSvg(dr, {}, true);
      paper.append(svg);
      const palette = h('div', 'col-palette');
      wrap.append(paper, palette);

      let current = COLORS[0].id;
      const swatches = COLORS.map((c, i) => {
        const b = h('button', 'col-swatch');
        b.type = 'button';
        b.dataset.color = c.id;
        b.setAttribute('aria-label', c.name);
        b.style.setProperty('--sw-color', c.css);
        b.style.setProperty('--i', String(i));
        palette.append(b);
        onTap(b, () => {
          if (ctx.over) return;
          current = c.id;
          swatches.forEach((s) => s.classList.toggle('is-on', s === b));
          ctx.sound.play('tap');
          void ctx.voice.say(c.name);
        });
        return b;
      });
      swatches[0].classList.add('is-on');

      const done = h('button', 'col-done', '<span>🖼️</span>');
      done.type = 'button';
      done.setAttribute('aria-label', "C'est fini");
      palette.append(done);
      onTap(done, () => void finishDrawing());

      const toSvg = (ev: Event, zone: SVGGraphicsElement): [number, number] => {
        const p = ev as PointerEvent;
        const m = svg.getScreenCTM();
        if (m && typeof p.clientX === 'number' && (p.clientX || p.clientY)) {
          const pt = new DOMPoint(p.clientX, p.clientY).matrixTransform(m.inverse());
          return [pt.x, pt.y];
        }
        const b = zone.getBBox();
        return [b.x + b.width / 2, b.y + b.height / 2];
      };

      const spark = (x: number, y: number) => {
        for (let i = 0; i < 7; i++) {
          const s = document.createElementNS(SVGNS, 'circle');
          s.setAttribute('cx', String(x));
          s.setAttribute('cy', String(y));
          s.setAttribute('r', String(2 + (i % 3)));
          s.setAttribute('class', i % 2 ? 'col-spark is-sun' : 'col-spark');
          svg.append(s);
          const a = (i / 7) * Math.PI * 2 + ctx.rng.next();
          const d = 16 + ctx.rng.next() * 14;
          s.animate(
            [{ transform: 'translate(0, 0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) scale(.2)`, opacity: 0 }],
            { duration: 550, easing: 'ease-out' },
          ).onfinish = () => s.remove();
        }
      };

      let finishing = false;
      for (const z of dr.zones) {
        const g = svg.querySelector<SVGGElement>(`.col-zone[data-zone="${z.id}"]`)!;
        const base = g.querySelector<SVGPathElement>('.col-base')!;
        const layer = g.querySelector<SVGGElement>('.col-paint')!;
        onTap(g, (ev) => {
          if (ctx.over || finishing) return;
          const [x, y] = toSvg(ev, base);
          const c = current;
          const css = cssOf(c);
          const bb = base.getBBox();
          const r = Math.max(...[[bb.x, bb.y], [bb.x + bb.width, bb.y], [bb.x, bb.y + bb.height], [bb.x + bb.width, bb.y + bb.height]].map(([px, py]) => Math.hypot(px - x, py - y))) + 2;
          const blob = document.createElementNS(SVGNS, 'circle');
          blob.setAttribute('cx', String(x));
          blob.setAttribute('cy', String(y));
          blob.setAttribute('r', String(r));
          blob.setAttribute('class', 'col-blob');
          blob.style.fill = css;
          layer.append(blob);
          blob.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3, .9, .4, 1)' }).onfinish = () => {
            if (painted[z.id] === c) base.style.fill = css;
            blob.remove();
          };
          const first = !painted[z.id];
          painted[z.id] = c;
          g.dataset.color = c;
          spark(x, y);
          ctx.sound.play('bubble');
          const n = Object.keys(painted).length;
          wrap.dataset.painted = String(n);
          if (n * 2 >= dr.zones.length) done.classList.add('is-on');
          if (first && isComplete(dr, painted)) {
            finishing = true;
            later(() => void finishDrawing(), 600);
          }
        }, { cooldown: 120 });
      }

      ctx.setPrompt('Choisis une couleur, et touche le dessin !');
      later(() => void ctx.voice.say('Choisis une couleur, et touche le dessin !'), 200);

      // ---- 3. fini : le dessin rejoint la galerie ----
      let ended = false;
      const finishDrawing = async () => {
        if (ended || ctx.over) return;
        ended = true;
        finishing = true;
        const art: Artwork = { d: dr.id, c: { ...painted } };
        const gallery = addToGallery(ctx.store.read<Artwork[]>([]), art);
        ctx.store.write(gallery);
        paper.classList.add('is-done');
        ctx.sound.play('sparkle');
        void ctx.dragon.happy();
        await ctx.voice.say('Bravo ! Il est magnifique !');
        await wait(300);
        if (ctx.over) return;
        showGallery(gallery);
        await wait(3200);
        ctx.finish();
      };

      const showGallery = (gallery: Artwork[]) => {
        paper.remove();
        palette.remove();
        const wall = h('div', 'col-gallery');
        const shown = gallery.slice(-8);
        shown.forEach((a, i) => {
          const d = DRAWINGS.find((x) => x.id === a.d);
          if (!d) return;
          const frame = h('div', i === shown.length - 1 ? 'col-frame is-new' : 'col-frame');
          frame.style.setProperty('--i', String(i));
          frame.append(drawingSvg(d, a.c));
          wall.append(frame);
        });
        // des cadres vides : la galerie a de la place pour les prochains dessins
        for (let i = shown.length; i < 6; i++) {
          const empty = h('div', 'col-frame is-empty');
          empty.style.setProperty('--i', String(i));
          wall.append(empty);
        }
        wall.style.setProperty('--cols', shown.length > 6 ? '4' : '3');
        wall.dataset.count = String(gallery.length);
        wrap.append(wall);
        ctx.sound.play('whoosh');
        void ctx.voice.say('Ton dessin va dans la galerie !');
      };
    };

    return () => {
      timers.forEach(clearTimeout);
      cleanups.forEach((f) => f());
    };
  },
};

export default game;
