// Les tirs au but, sans dessin : la géométrie du terrain (unités du dessin, viewBox 0 0 1000 460),
// le balancement de l'ours et la chance qu'il arrête un tir. Rudy règle les constantes en jouant.

import type { Rng } from '../../core/rng';

// ---- Réglages (Rudy) ----
/** Chance d'arrêt quand on vise l'ours en plein. */
export const SAVE_MAX = 0.8;
/** Chance d'arrêt dans les coins et contre les poteaux. */
export const SAVE_MIN = 0.05;
/** Jusqu'à cette distance du centre de l'ours (unités du dessin), on vise l'ours : SAVE_MAX. */
export const SAVE_BODY = 45;
/** À partir de cette distance, l'ours n'y arrive presque jamais : SAVE_MIN. */
export const SAVE_FAR = 250;
/** L'ours se balance de tant d'unités de part et d'autre du milieu du but… */
export const SWAY = 100;
/** …en tant de millisecondes pour un aller-retour. */
export const SWAY_MS = 3600;
/** Nombre de tirs d'une partie, et buts qu'il faut pour gagner la coupe. */
export const SHOTS = 5;
export const GOALS_TO_WIN = 3;

// ---- Le terrain ----
export const VIEW = { w: 1000, h: 460 };
/** L'intérieur du but (entre les poteaux, sous la barre, jusqu'à la ligne). */
export const GOAL = { left: 138, right: 862, top: 94, bottom: 262 };
/** Un toucher un peu à côté du cadre compte encore comme un tir (doigt d'enfant). */
export const GOAL_SLOP = 26;
/** Le ballon arrivé au fond garde ce rayon : la cible reste à cette distance du cadre. */
export const BALL_FAR_R = 14;
export const GOAL_MID = (GOAL.left + GOAL.right) / 2;
/** Hauteur (dessin) du centre de l'ours debout sur sa ligne. */
export const BEAR_CENTER_Y = 198;

export interface Point {
  x: number;
  y: number;
}

/**
 * La chance que l'ours arrête un tir visé à `distance` (unités du dessin) du centre de l'ours :
 * SAVE_MAX sur l'ours, puis une pente douce jusqu'à SAVE_MIN à SAVE_FAR et au-delà.
 */
export function saveChance(distance: number): number {
  const t = Math.min(1, Math.max(0, (distance - SAVE_BODY) / (SAVE_FAR - SAVE_BODY)));
  const smooth = t * t * (3 - 2 * t);
  return SAVE_MAX - (SAVE_MAX - SAVE_MIN) * smooth;
}

/** Le centre de l'ours à l'instant `ms` de son balancement. */
export function bearAt(ms: number): Point {
  return { x: GOAL_MID + SWAY * Math.sin((ms / SWAY_MS) * Math.PI * 2), y: BEAR_CENTER_Y };
}

/** Le point visé si `p` est dans le but (un peu de marge), sinon null. */
export function aimAt(p: Point): Point | null {
  const { left, right, top, bottom } = GOAL;
  if (p.x < left - GOAL_SLOP || p.x > right + GOAL_SLOP || p.y < top - GOAL_SLOP || p.y > bottom + GOAL_SLOP / 2) return null;
  const m = BALL_FAR_R;
  return {
    x: Math.min(right - m, Math.max(left + m, p.x)),
    y: Math.min(bottom - m, Math.max(top + m, p.y)),
  };
}

/** L'ours arrête-t-il ce tir ? Tirage par le hasard du jeu. */
export function isSaved(target: Point, bear: Point, rng: Rng): boolean {
  return rng.next() < saveChance(Math.hypot(target.x - bear.x, target.y - bear.y));
}

/** Le coin du but le plus loin de l'ours (pour la main d'aide). */
export function farCorner(bear: Point): Point {
  const m = BALL_FAR_R + 30;
  return { x: bear.x < GOAL_MID ? GOAL.right - m : GOAL.left + m, y: GOAL.top + m };
}
