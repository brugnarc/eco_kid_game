import type { World } from '../../content/voiture';
import type { Rng } from '../../core/rng';
import { art, PLACES, SCENERY, type Art } from './art';
import { scenery } from './drawings';
import { borders } from './landscape';
import { barn, fence } from './props';
import { BAY_IN, BAY_OUT, BAY_WIDTH, JUNCTION, LANE, type Trip } from './trip';
import type { Voyage } from './voyage';

export interface Prop {
  sprite: string;
  x: number;
  s: number;
}

const drawings: Record<string, Art> = {
  ...SCENERY,
  ...borders,
  grange: art(200, 200, 10.4, barn),
  cloture: art(404, 86, 8, fence, false),
  atelier: PLACES.caserne.art,
};

export function decorArt(id: string): [Art, number] {
  const drawing = drawings[id] ?? scenery(id.slice(0, -1) as World, Number(id.slice(-1)));
  return [drawing, id === 'grange' || id === 'atelier' ? 0.85 : id === 'cloture' ? 0.8 : 0.6];
}

// Paysage courant. Les sujets remarquables du monde (bateau, animal,
// château…) s'y ajoutent une fois chacun, sur la partie réellement parcourue.
const ground: Record<World, string[]> = {
  ville: ['arbre', 'buisson', 'lampe', 'marguerites'],
  nuit: ['lampe', 'arbre', 'buisson', 'sapin'],
  champs: ['tournesols', 'buisson', 'mirabellier', 'arbre', 'marguerites', 'potager', 'rondins', 'peuplier'],
  bois: ['sapin', 'buisson', 'arbre', 'marguerites', 'rondins', 'rochers', 'peuplier'],
  mont: ['sapin', 'rochers', 'marguerites', 'rondins', 'buisson'],
  neige: ['sapin', 'neigeRochers', 'rondins'],
  mer: ['mer2', 'dune', 'parasol', 'rochers'],
  pirate: ['mer2', 'dune', 'rochers'],
  sable: ['sable1', 'dune', 'gres'],
  dino: ['mer2', 'buisson', 'rochers', 'sapin'],
  magie: ['buisson', 'marguerites', 'mirabellier', 'arbre'],
  lune: ['rochers', 'cristaux', 'lune3'],
};
const houses = ['maison1', 'maison2', 'maison3', 'maison4', 'tour1', 'tour2'];
const buildings = ['nuit0', 'nuit1', 'nuit2', 'nuit3'];

/** Les deux bords conservent le rythme du trajet original. On choisit
 * les dessins dans l'ordre de passage pour éviter les répétitions en vis-à-vis. */
export function decorate(trip: Trip, i: number, v: Voyage, rng: Rng): Prop[] {
  const { legs } = trip;
  const leg = legs[i];
  const hw = leg.lanes * LANE;
  const prev = legs[i - 1];
  const next = legs[i + 1];
  const world = v.route[i];
  const town = world === 'ville' || world === 'nuit';
  const shore = world === 'mer' || world === 'pirate';
  const job = leg.bays && v.job ? leg.bays[leg.bays.length - 1] : undefined;
  const landmark = v.log.car === 'tracteur' ? 'grange' : v.log.car === 'depanneuse' ? 'atelier' : null;
  const out: Prop[] = [];
  if (job && landmark) {
    out.push({ sprite: landmark, x: -hw - 10, s: job + 4 });
    if (landmark === 'grange') for (const s of [job - 4, job + 12]) out.push({ sprite: 'cloture', x: -hw - 7, s });
  }
  function free(side: number, s: number) {
    const joins = prev && (prev.turn === 'right' ? 1 : -1) === side;
    if (prev && Math.abs(s) < (shore ? prev.lanes * LANE + 17 : joins ? prev.lanes * LANE + 14 : 13)) return false;
    if (side < 0 && job && landmark && Math.abs(job + 4 - s) < 14) return false;
    if (side > 0 && leg.bays?.some((at) => s > at - BAY_IN - 5 && s < at + BAY_OUT + 6)) return false;
    return true;
  }
  // Le pré continue derrière le trottoir de l'aire. Pas de grand sujet
  // au premier plan quand la caméra tourne vers la grange.
  if (world === 'champs' && leg.bays) {
    for (const at of leg.bays) {
      const plants = rng.sample(['tournesols', 'buisson', 'potager', 'marguerites'], 2);
      out.push(
        { sprite: plants[0], x: hw + BAY_WIDTH + 7, s: at - 19 },
        { sprite: rng.pick(['peuplier', 'mirabellier']), x: hw + BAY_WIDTH + 9, s: at - 10 },
        { sprite: plants[1], x: hw + BAY_WIDTH + 7, s: at + 1 },
      );
    }
  }
  const slots: { s: number; side: number }[] = [];
  const to = leg.length - (next ? next.lanes * LANE + 13 : 25);
  for (const side of [-1, 1]) {
    const from = (prev ? -85 : 4) + rng.next() * 5;
    for (let s = from, n = 0; s < to; s += 6.2, n++) {
      if (!free(side, s) || (leg.junction && Math.abs(s - JUNCTION) < 18)) continue;
      if (!town && n % 3 === 0 && rng.next() < 0.57) continue;
      slots.push({ s, side });
    }
  }
  slots.sort((a, b) => a.s - b.s);
  // Un seul moulin, phare, volcan… même si le paysage dure plusieurs
  // tronçons. Réserver celui de la destination au-delà de la bifurcation.
  const first = !v.route.slice(0, Math.min(i, 2)).includes(world);
  const mark = first && !town && (i !== 2 || v.route[3] !== world);
  const candidates = slots.filter(
    (p) => p.s >= 42 && p.s < to - 5 && !(p.side > 0 && leg.bays?.some((at) => p.s > at && p.s < at + 55)),
  );
  const feature = mark && candidates.length ? rng.pick(candidates) : undefined;
  const palette = ground[world];
  const rare =
    town || (world === 'champs' && v.log.car === 'tracteur')
      ? []
      : rng.shuffle([world + 1, world + 2, world + 3].filter((id) => !palette.includes(id)));
  let recent: string[] = [];
  const previousSide = new Map<number, string>();
  let untilRare = rng.int(3, 7);
  const housesHere = world === 'nuit' ? buildings : houses;
  for (const slot of slots) {
    const { side, s } = slot;
    let sprite: string;
    const building = town && !housesHere.includes(recent[0]) && (!housesHere.includes(recent[1]) || rng.next() < 0.65);
    if (slot === feature) sprite = world + 0;
    else if (building) sprite = rng.pick(housesHere.filter((k) => !recent.includes(k)));
    else if (s > 18 && rare.length && --untilRare === 0) {
      sprite = rare.pop()!;
      untilRare = rng.int(8, 12);
    } else {
      const avoid = recent.slice(0, Math.min(3, palette.length - 1));
      const available = palette.filter((k) => !avoid.includes(k));
      sprite = rng.pick(available.length > 1 ? available.filter((k) => k !== previousSide.get(side)) : available);
    }
    previousSide.set(side, sprite);
    recent = [sprite, ...recent.slice(0, 3)];
    const setBack = sprite === 'champs0' ? rng.int(15, 18) : building || slot === feature ? rng.int(9, 12) : rng.int(4, 9);
    out.push({ sprite, x: side * (hw + setBack), s });
  }
  return out;
}
