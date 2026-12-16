// Le trajet : 4 tronçons tirés au hasard, reliés par 3 virages. Pur (testé sans écran).
// Distances en mètres le long du tronçon ; une voie est numérotée depuis le milieu de la route
// (0 = près du milieu, la dernière = près du trottoir). La voiture du dragon roule à droite.

import type { Rng } from '../../core/rng';

export type Side = 'left' | 'right';
export type PlaceId = keyof typeof import('../../content/voiture').destinations;
export type SlowKind = 'tracteur' | 'poubelle' | 'bus';

export const herds = {
  herisson: { count: 4, spacing: 1.65, speed: 3.15 },
  moutons: { count: 3, spacing: 2.45, speed: 3.35 },
  vache: { count: 1, spacing: 3, speed: 2.35 },
  tortue: { count: 3, spacing: 1.75, speed: 2.55 },
} as const;
export type Herd = keyof typeof herds;

export type Item =
  | { type: 'slow'; s: number; lane: number; kind: SlowKind }
  | { type: 'star'; s: number; lane: number }
  | { type: 'rainbow'; s: number }
  | { type: 'ducks'; s: number; herd?: Herd }
  | { type: 'fire'; s: number };

export const JUNCTION = 87;
export const RED_TIME = 7.1;
export interface Leg {
  /** Centres des aires aménagées à droite, dans l'ordre de passage. */
  bays?: number[];
  junction?: 'feuVert' | 'train';
  works?: number;
  parking?: number;
  length: number;
  /** Voies par sens : 2, ou 3 pour le passage en 3×3. */
  lanes: number;
  /** La voie où la voiture arrive dans ce tronçon. */
  startLane: number;
  /** Le virage au bout ; null = la destination est là. */
  turn: Side | null;
  items: Item[];
}

export interface Trip {
  legs: Leg[];
}

export const LANE = 3.5;
/** Vitesse de croisière (m/s) et durée d'un virage (s). */
export const CRUISE = 11;
export const TURN_S = 2.6;
/** Deux véhicules lents plus proches que ça se gênent. */
export const SLOW_SPAN = 45;

const half = (lanes: number): number => lanes * LANE;

/** Où la voiture s'arrête au bout d'un tronçon (ligne du carrefour ou parking). */
export function stopAt(trip: Trip, i: number): number {
  const next = trip.legs[i + 1];
  return trip.legs[i].length - (next ? half(next.lanes) + 4 : 15);
}

/** Où la voiture entre dans le tronçon i après le virage. */
export function entryOf(trip: Trip, i: number): number {
  return i === 0 ? 0 : half(trip.legs[i - 1].lanes) + 5;
}

/** Durée de route sans aucun arrêt ni ralentissement, en secondes. */
export function driveSeconds(trip: Trip): number {
  const road = trip.legs.reduce((sum, _, i) => sum + stopAt(trip, i) - entryOf(trip, i), 0);
  return road / CRUISE + (trip.legs.length - 1) * TURN_S;
}

export function makeTrip(rng: Rng): Trip {
  const all: SlowKind[] = ['tracteur', 'poubelle', 'bus'];
  const kinds = rng.shuffle(all);
  const calm = rng.int(0, 3); // le tronçon sans véhicule lent, pour les grandes surprises
  const wide = rng.pick([1, 2, 3].filter((i) => i !== calm));
  // les trois virages ne vont pas tous du même côté
  const first = rng.pick<Side>(['left', 'right']);
  const turns = rng.shuffle<Side>([first, 'left', 'right']);
  const starLegs = rng.sample(
    [0, 1, 2, 3].filter((i) => i !== calm),
    2,
  );

  const legs = [0, 1, 2, 3].map((i): Leg => {
    const lanes = i === wide ? 3 : 2;
    const startLane = i === wide ? rng.pick([0, 2]) : i === 0 ? 1 : rng.int(0, 1);
    const items: Item[] = [];
    const stars = (from: number) => {
      const lane = rng.int(0, lanes - 1);
      for (let n = 0; n < 3; n++) items.push({ type: 'star', s: from + n * 11, lane });
    };
    if (i === calm) {
      const picked = rng.sample(['fire', 'rainbow', 'ducks'], 2);
      if (picked.includes('fire')) items.push({ type: 'fire', s: 26 });
      if (picked.includes('rainbow')) items.push({ type: 'rainbow', s: 72 });
      else stars(62);
      if (picked.includes('ducks')) items.push({ type: 'ducks', s: 122 });
    } else {
      const s = rng.int(66, 74);
      const kind = kinds.pop()!;
      items.push({ type: 'slow', s, lane: startLane, kind });
      // en 3×3, un deuxième véhicule lent de l'autre côté : la voie libre est celle du milieu
      if (i === wide) items.push({ type: 'slow', s: s + 1, lane: 2 - startLane, kind: rng.pick(all.filter((k) => k !== kind)) });
      if (starLegs.includes(i)) stars(rng.pick([28, 112]));
    }
    return { length: 168 + rng.int(-4, 4), lanes, startLane, turn: turns[i] ?? null, items };
  });
  return { legs };
}

// Un seul axe transversal sur la troisième ligne droite. La zone d'arrêt,
// les deux passages piétons et les sorties doivent rester libres.
export function installJunction(leg: Leg, id: 'feuVert' | 'train' | 'chantier') {
  if (id === 'chantier') leg.works = leg.startLane;
  else leg.junction = id;
  for (const it of leg.items) {
    if (it.type === 'slow') it.s += 48;
    else if (it.type === 'fire') it.s = 105;
    else if (it.type === 'rainbow') it.s = 110;
    else if (it.type === 'star' && it.s >= 58 && it.s < 110) it.s += 48;
    else if (it.type === 'ducks' && !it.herd) it.s = 135;
  }
}
export function sideTraffic(t: number, n: number) {
  const direction = n % 2 ? -1 : 1;
  return { x: direction * (t - 2.25 - n * 0.85) * 15, s: JUNCTION - direction * 2.35, flip: direction < 0 };
}

/** Après un dépassement tardif, garder le champ libre derrière les places
 * quand la caméra recule et que Petit Dragon sort de la voiture. */
export function installParking(leg: Leg, lane: number) {
  leg.parking = lane;
  for (const item of leg.items) if (item.type === 'slow') leg.length = Math.max(leg.length, item.s + 124);
}

export const BAY_WIDTH = 4.8;
export const DOCK = 76;
export const SECOND_DOCK = 132;
export const BAY_IN = 26;
export const BAY_OUT = 20;
export const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** Insérer une aire avant les véhicules à doubler. Les passages protégés,
 * les rangées d'étoiles et les départs de camions restent hors des bretelles. */
export function addBay(leg: Leg, s: number) {
  (leg.bays ??= []).push(s);
  for (const item of leg.items) {
    if (item.s > s - BAY_IN - 2) item.s += 50;
  }
  // Garder de la place pour doubler et pour le prochain virage.
  leg.length = Math.max(leg.length, s + 55, ...leg.items.map((item) => item.s + (item.type === 'slow' ? 90 : 42)));
}

export function bayPath(distance: number, from: number, lanes: number) {
  const curb = lanes * LANE + BAY_WIDTH / 2;
  const lane = (lanes - 0.5) * LANE;
  return distance < 0
    ? from + (curb - from) * ease((distance + BAY_IN) / (BAY_IN - 4))
    : curb + (lane - curb) * ease((distance - 2) / (BAY_OUT - 2));
}
