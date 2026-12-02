// L'album d'autocollants, en logique pure : les trois décors, leurs autocollants (contenu de
// content/), le tirage d'une pochette et ce que l'album garde.

import type { Rng } from '../../core/rng';
import { ANIMALS } from '../../content/animals';
import { SCENE_OBJECTS } from '../../content/objects';

export interface Sticker {
  id: string;
  emoji: string;
  /** Avec l'article : « la vache ». */
  name: string;
  /** Cri d'animal (core/sound.animal), s'il y en a un. */
  sound?: string;
}

export type DecorId = 'ferme' | 'espace' | 'mer';

export interface Decor {
  id: DecorId;
  name: string;
  emoji: string;
}

export const DECORS: Decor[] = [
  { id: 'ferme', name: 'la ferme', emoji: '🐮' },
  { id: 'espace', name: "l'espace", emoji: '🚀' },
  { id: 'mer', name: 'la mer', emoji: '🐳' },
];

/** Autocollants par pochette. */
export const PER_POUCH = 3;
/** Autocollants gardés par décor (les plus anciens partent au-delà). */
export const PAGE_MAX = 40;

export function stickerPool(decor: DecorId): Sticker[] {
  const things = (SCENE_OBJECTS[decor] ?? []).map(({ id, emoji, name }) => ({ id, emoji, name }));
  if (decor !== 'ferme') return things;
  return [...ANIMALS.filter((a) => a.farm).map(({ id, emoji, name, sound }) => ({ id, emoji, name, sound })), ...things];
}

/** La pochette : `n` autocollants différents, ceux qui manquent à l'album d'abord. */
export function drawPouch(pool: Sticker[], owned: ReadonlySet<string>, rng: Rng, n = PER_POUCH): Sticker[] {
  const missing = rng.shuffle(pool.filter((s) => !owned.has(s.id)));
  const have = rng.shuffle(pool.filter((s) => owned.has(s.id)));
  return [...missing, ...have].slice(0, n);
}

/** Un autocollant collé : son id et sa place (en % du décor). */
export interface Placed {
  s: string;
  x: number;
  y: number;
}

export type Album = Partial<Record<DecorId, Placed[]>>;

export function addToPage(page: Placed[], p: Placed): Placed[] {
  return [...page, p].slice(-PAGE_MAX);
}

/** Les autocollants différents déjà collés sur une page. */
export function ownedOn(page: Placed[] | undefined): Set<string> {
  return new Set((page ?? []).map((p) => p.s));
}

/** Une place dans le décor, gardée loin des bords (l'autocollant reste entier). */
export function clampPlace(x: number, y: number): [number, number] {
  const c = (v: number, lo: number, hi: number) => Math.round(Math.max(lo, Math.min(hi, v)) * 10) / 10;
  return [c(x, 6, 94), c(y, 8, 92)];
}
