// La boue, en logique pure (testable sans navigateur) : des taches rondes dans un espace
// logique de LW × LH unités, et une grille qui retient ce qui reste à nettoyer.
// Le canvas dessine les mêmes taches et efface les mêmes cercles : la grille dit le pourcentage.

import type { Rng } from '../../core/rng';

export const LW = 400;
export const LH = 260;
/** Taille d'une case de la grille (unités logiques). */
export const CELL = 8;
/** Rayon de l'éponge (unités logiques) : large, c'est un doigt de 2 ans. */
export const BRUSH = 30;
/** Propre à partir de cette part nettoyée. */
export const CLEAN_AT = 0.9;

export interface Blob {
  x: number;
  y: number;
  r: number;
}

export type Variant = 'voiture' | 'chien' | 'tresor';
export const VARIANTS: Variant[] = ['voiture', 'chien', 'tresor'];

/** Les taches de boue (ou de sable) d'une variante. */
export function makeBlobs(variant: Variant, rng: Rng): Blob[] {
  const out: Blob[] = [];
  const splat = (x: number, y: number, r: number) => {
    out.push({ x, y, r });
    // quelques bosses au bord : une tache irrégulière, pas un rond parfait
    const n = rng.int(3, 5);
    for (let i = 0; i < n; i++) {
      const a = rng.next() * Math.PI * 2;
      out.push({ x: x + Math.cos(a) * r * 0.85, y: y + Math.sin(a) * r * 0.85, r: r * (0.3 + rng.next() * 0.25) });
    }
  };
  if (variant === 'tresor') {
    // le sable couvre tout
    for (let y = 20; y <= LH + 30; y += 55) for (let x = 20; x <= LW + 30; x += 55) splat(x + rng.int(-8, 8), y + rng.int(-8, 8), 46);
    return out;
  }
  // voiture : la carrosserie (x 50–370, y 80–215) ; chien : le corps au centre
  const [x0, x1, y0, y1, n, rMin, rMax] = variant === 'voiture' ? [70, 350, 95, 205, 16, 26, 44] : [110, 290, 50, 220, 14, 26, 42];
  // une grille lâche avec du jeu : la boue est répartie, pas entassée d'un côté
  const cols = Math.ceil(Math.sqrt((n * (x1 - x0)) / (y1 - y0)));
  const rows = Math.ceil(n / cols);
  for (let i = 0; i < n; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const x = x0 + ((c + 0.5) / cols) * (x1 - x0) + rng.int(-14, 14);
    const y = y0 + ((r + 0.5) / rows) * (y1 - y0) + rng.int(-12, 12);
    splat(x, y, rng.int(rMin, rMax));
  }
  return out;
}

export class Mud {
  readonly cols = Math.ceil(LW / CELL);
  readonly rows = Math.ceil(LH / CELL);
  readonly cells: Uint8Array;
  readonly total: number;
  left: number;

  constructor(blobs: Blob[]) {
    this.cells = new Uint8Array(this.cols * this.rows);
    let n = 0;
    for (let j = 0; j < this.rows; j++)
      for (let i = 0; i < this.cols; i++) {
        const cx = (i + 0.5) * CELL;
        const cy = (j + 0.5) * CELL;
        if (blobs.some((b) => (cx - b.x) ** 2 + (cy - b.y) ** 2 <= b.r * b.r)) {
          this.cells[j * this.cols + i] = 1;
          n++;
        }
      }
    this.total = n;
    this.left = n;
  }

  /** Frotte un disque ; rend le nombre de cases nettoyées à l'instant. */
  rub(x: number, y: number, r = BRUSH): number {
    let got = 0;
    const i0 = Math.max(0, Math.floor((x - r) / CELL));
    const i1 = Math.min(this.cols - 1, Math.floor((x + r) / CELL));
    const j0 = Math.max(0, Math.floor((y - r) / CELL));
    const j1 = Math.min(this.rows - 1, Math.floor((y + r) / CELL));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const k = j * this.cols + i;
        if (!this.cells[k]) continue;
        const cx = (i + 0.5) * CELL;
        const cy = (j + 0.5) * CELL;
        if ((cx - x) ** 2 + (cy - y) ** 2 <= r * r) {
          this.cells[k] = 0;
          got++;
        }
      }
    this.left -= got;
    return got;
  }

  /** Frotte le long d'un trait (le doigt qui glisse vite ne laisse pas de trous). */
  rubLine(ax: number, ay: number, bx: number, by: number, r = BRUSH): number {
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (r / 2)));
    let got = 0;
    for (let s = 0; s <= steps; s++) got += this.rub(ax + ((bx - ax) * s) / steps, ay + ((by - ay) * s) / steps, r);
    return got;
  }

  /** Part nettoyée, de 0 à 1. */
  get clean(): number {
    return this.total ? 1 - this.left / this.total : 1;
  }
}
