// Effets partagés par les numéros de fête : notes qui s'envolent, cœurs, confettis.
// Couleurs : uniquement des variables de theme.css.

import { dur } from '../../core/time';

const CONFETTI = ['--bubble-1', '--bubble-2', '--bubble-3', '--bubble-4', '--bubble-5', '--bubble-6', '--coin'];

/** Pose un élément dans le calque, centré sur (x, y) en % de l'écran. */
export function spawn(layer: HTMLElement, cls: string, x: number, y: number, html = ''): HTMLElement {
  const el = document.createElement('div');
  el.className = `fx ${cls}`;
  el.style.left = `${x}%`;
  el.style.top = `${y}%`;
  el.innerHTML = html;
  layer.append(el);
  return el;
}

/** Une note de musique qui monte en ondulant puis disparaît. */
export function flyNote(layer: HTMLElement, x: number, y: number, rand: () => number): void {
  const el = spawn(layer, 'fx-note', x, y, rand() < 0.5 ? '♪' : '♫');
  el.style.color = `var(${CONFETTI[Math.floor(rand() * 6)]})`;
  const dx = (rand() - 0.5) * 30;
  el.animate(
    [
      { transform: 'translate(-50%,-50%) scale(.4) rotate(0)', opacity: 0 },
      { transform: `translate(calc(-50% + ${dx * 0.5}vmin), -120%) scale(1) rotate(-10deg)`, opacity: 1, offset: 0.25 },
      { transform: `translate(calc(-50% + ${dx}vmin), -420%) scale(1.2) rotate(12deg)`, opacity: 0 },
    ],
    { duration: dur(1500), easing: 'ease-out', fill: 'forwards' },
  ).finished.then(() => el.remove(), () => el.remove());
}

/** Une pluie de confettis depuis le haut de l'écran. */
export function confetti(layer: HTMLElement, n: number, rand: () => number): void {
  for (let i = 0; i < n; i++) {
    const el = spawn(layer, 'fx-confetti', rand() * 100, -5);
    el.style.background = `var(${CONFETTI[Math.floor(rand() * CONFETTI.length)]})`;
    const rot = 360 + rand() * 540;
    el.animate(
      [
        { transform: 'translate(-50%,0) rotate(0)' },
        { transform: `translate(calc(-50% + ${(rand() - 0.5) * 30}vw), 115vh) rotate(${rot}deg)` },
      ],
      { duration: dur(1800 + rand() * 1600), delay: dur(rand() * 600), easing: 'cubic-bezier(.3,.1,.6,1)', fill: 'both' },
    ).finished.then(() => el.remove(), () => el.remove());
  }
}

/** Un cœur dessiné (SVG) dont la couleur vient de --c-rouge / --bubble-1. */
export function heartSvg(): string {
  return `<svg viewBox="0 0 100 90" width="100%" height="100%"><path d="M50 86 C20 64 2 46 2 26 C2 10 14 2 27 2 C38 2 46 9 50 18 C54 9 62 2 73 2 C86 2 98 10 98 26 C98 46 80 64 50 86 Z" fill="var(--bubble-1)" stroke="var(--white)" stroke-width="5"/><ellipse cx="28" cy="24" rx="10" ry="7" fill="var(--shine)" transform="rotate(-30 28 24)"/></svg>`;
}

// ---- Outils des numéros du lot 07 : repères du dessin du dragon à l'écran ----

function vbFrame(svg: SVGSVGElement): { s: number; ox: number; oy: number } {
  const r = svg.getBoundingClientRect();
  const s = Math.min(r.width / 200, r.height / 220) || 1;
  return { s, ox: r.left + (r.width - 200 * s) / 2, oy: r.top + (r.height - 220 * s) / 2 };
}

/** Un point du dessin du dragon (unités du viewBox 0 0 200 220), en % du calque (pour `spawn`). */
export function vbToLayer(svg: SVGSVGElement, layer: HTMLElement, x: number, y: number): { x: number; y: number } {
  const { s, ox, oy } = vbFrame(svg);
  const l = layer.getBoundingClientRect();
  return { x: ((ox + x * s - l.left) / (l.width || 1)) * 100, y: ((oy + y * s - l.top) / (l.height || 1)) * 100 };
}

/** Les bords de l'écran exprimés en unités du dessin du dragon. */
export function screenInVb(svg: SVGSVGElement): { left: number; right: number; top: number; bottom: number } {
  const { s, ox, oy } = vbFrame(svg);
  return { left: -ox / s, right: (window.innerWidth - ox) / s, top: -oy / s, bottom: (window.innerHeight - oy) / s };
}

/**
 * Transformation de `root` (pivot aux pieds, 100 212) qui tourne le dragon autour de son
 * ventre (100 130), le déplace de (tx, ty) et le met à l'échelle `s`.
 */
export function spinAt(a: number, tx = 0, ty = 0, s = 1): string {
  return `translate(${tx}px, ${ty}px) translate(0px, -82px) rotate(${a}deg) scale(${s}) translate(0px, 82px)`;
}

/** Ajoute un groupe SVG au dessin du dragon (par-dessus), en coordonnées du viewBox. */
export function svgGroup(parent: SVGElement, markup = ''): SVGGElement {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.innerHTML = markup;
  parent.append(g);
  return g;
}

/** Couleurs vives des étincelles (variables de theme.css). */
export const SPARK = ['--bubble-1', '--bubble-2', '--bubble-3', '--bubble-4', '--bubble-5', '--bubble-6', '--glow'];

/** Un feu d'artifice : une gerbe de points colorés qui jaillit de (x, y) en % du calque. */
export function burst(layer: HTMLElement, x: number, y: number, rand: () => number, n = 16, radius = 22): void {
  const color = SPARK[Math.floor(rand() * SPARK.length)];
  for (let i = 0; i < n; i++) {
    const el = spawn(layer, 'fx-spark', x, y);
    el.style.width = '3.6vmin';
    el.style.height = '3.6vmin';
    el.style.borderRadius = '50%';
    el.style.background = `var(${i % 3 === 0 ? '--white' : color})`;
    el.style.border = `0.4vmin solid var(${color})`;
    const a = (i / n) * Math.PI * 2 + rand() * 0.2;
    const r = radius * (0.8 + rand() * 0.3);
    el.animate(
      [
        { transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * r}vmin), calc(-50% + ${Math.sin(a) * r}vmin)) scale(1)`, opacity: 1, offset: 0.6 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * r * 1.1}vmin), calc(-50% + ${Math.sin(a) * r * 1.1 + 8}vmin)) scale(.3)`, opacity: 0 },
      ],
      { duration: dur(1600), easing: 'cubic-bezier(.15,.8,.4,1)', fill: 'forwards' },
    ).finished.then(() => el.remove(), () => el.remove());
  }
}

/** Une petite étoile (emoji) qui apparaît en (x, y) % et s'éteint en tournant. */
export function twinkle(layer: HTMLElement, x: number, y: number, rand: () => number, glyph = '✨'): void {
  const el = spawn(layer, 'fx-note', x, y, glyph);
  el.animate(
    [
      { transform: 'translate(-50%,-50%) scale(.2) rotate(0)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(1) rotate(40deg)', opacity: 1, offset: 0.3 },
      { transform: `translate(-50%,-50%) scale(.4) rotate(${90 + rand() * 90}deg)`, opacity: 0 },
    ],
    { duration: dur(800), easing: 'ease-out', fill: 'forwards' },
  ).finished.then(() => el.remove(), () => el.remove());
}
