// Finesse d'un canvas qui s'adapte à l'appareil : une vieille tablette qui n'arrive pas à
// suivre reçoit une image moins fine (agrandie par le navigateur) plutôt que saccadée.
// Le jugement se fait par fenêtres de temps, pas par nombre d'images : à 3 images/s, attendre
// 15 images lentes prenait 5 s par palier.
// Mesure : `node tools/perf.mjs` (processeur ralenti ×6) ; la voiture passe de 15 à 35 images/s.

const SLOW_MS = 22; // une image plus longue que ça manque le rythme de 60 images/s
const WINDOW_MS = 600;
const STEP = 0.75;
const FLOOR = 0.5;

export class Pacer {
  /** Pixels du canvas par pixel CSS. */
  dpr: number;
  private finest: number;
  private last = -Infinity;
  private start = 0;
  private frames = 0;
  private slow = 0;

  constructor(finest = 1.5) {
    this.finest = finest;
    this.dpr = Math.min(finest, (globalThis as { devicePixelRatio?: number }).devicePixelRatio || 1);
  }

  /** Vrai quand l'appareil a dû baisser la finesse : les jeux allègent leurs effets cosmétiques. */
  get low(): boolean {
    return this.dpr < this.finest * 0.8 || this.dpr <= 0.75;
  }

  /** À appeler à chaque image ; vrai quand la finesse vient de baisser (refaire la taille). */
  tick(now: number): boolean {
    const gap = now - this.last;
    this.last = now;
    if (gap > 1500) return this.reset(now); // onglet caché, pause : rien à conclure
    this.frames++;
    if (gap > SLOW_MS) this.slow++;
    if (now - this.start < WINDOW_MS || this.frames < 3) return false;
    const lower = this.slow * 2 > this.frames && this.dpr > FLOOR;
    this.reset(now);
    if (lower) this.dpr = Math.max(FLOOR, this.dpr * STEP);
    return lower;
  }

  private reset(now: number): false {
    this.start = now;
    this.frames = this.slow = 0;
    return false;
  }
}
