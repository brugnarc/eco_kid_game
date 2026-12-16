import type { Rng } from '../../core/rng';
import type { GameContext } from '../../core/types';
import {
  book,
  jobs,
  stops,
  surprises,
  traffic,
  visits,
  worlds,
  type Car,
  type StopId,
  type Surprise,
  type Traffic,
  type Visit,
  type World,
} from '../../content/voiture';
import type { PlaceId } from './trip';

export const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T)[];
export interface Log {
  car: Car;
  paint: number;
  wheel: number;
  badge: number;
  seen: (keyof typeof book)[];
  recent: string[];
}
export function journal(ctx: GameContext): Log {
  return ctx.store.read<Log>({ car: 'rouge', paint: -1, wheel: 0, badge: 0, seen: [], recent: [] });
}
export function collect(ctx: GameContext, log: Log, id: keyof typeof book) {
  if (ctx.over || log.seen.includes(id)) return;
  log.seen.push(id);
  ctx.store.write(log);
}
const forks = [
  ['bois', 'mer'],
  ['viaduc', 'tunnel'],
  ['lavage', 'plein'],
  ['dino', 'sable'],
] as const;
export type Fork = (typeof forks)[number][number];
export interface Voyage {
  route: World[];
  fork: readonly [Fork, Fork];
  stop: StopId;
  fleet: Traffic[];
  events: (Surprise | null)[];
  variant: number;
  job: boolean;
  log: Log;
}
// Les rencontres liées à un paysage restent sur une section dont le décor
// est connu au départ. La troisième peut changer lors du choix libre.
const habitats: Partial<Record<Surprise, World[]>> = {
  baleine: ['mer', 'pirate'],
  mouette: ['mer', 'pirate'],
  perroquet: ['pirate', 'mer'],
  copain: ['dino', 'magie'],
  girafe: ['sable', 'magie'],
  vache: ['champs', 'mont'],
  moutons: ['champs', 'mont'],
  noix: ['bois', 'champs'],
  bonhomme: ['neige', 'mont'],
  lucioles: ['nuit', 'bois'],
  etoile: ['nuit', 'lune'],
  grenouille: ['bois', 'champs'],
};

export function plan(rng: Rng, place: PlaceId, log: Log, month: number): Voyage {
  const fresh = <T extends string>(pool: T[], n: number) => {
    const shuffled = rng.shuffle(pool);
    return [...shuffled.filter((x) => !log.recent.includes(x)), ...shuffled.filter((x) => log.recent.includes(x))].slice(0, n);
  };
  const last =
    place in visits ? visits[place as Visit][2] : place === 'licorne' ? 'magie' : rng.pick<World>(['ville', 'champs', 'bois']);
  const first = fresh(
    keys(worlds).filter((x) => x !== last),
    1,
  )[0];
  const available = forks.filter((pair) => !pair.some((x) => x === first || x === last));
  const fork = rng.pick(available.filter((pair) => pair[0] !== log.recent[1]));
  const stop = fresh(keys(stops), 1)[0];
  const fleet = fresh(keys(traffic), rng.int(3, 5));
  const winter = [11, 0, 1].includes(month);
  const rare: Surprise[] = ['martien', 'etoile', 'fantome', 'traineau'];
  const events: Voyage['events'] = fresh(
    keys(surprises).filter(
      (x) =>
        (!rare.includes(x) || rng.next() < 0.18 || (x === 'traineau' && winter) || (x === 'fantome' && month === 9)) &&
        (winter || x !== 'bonhomme'),
    ),
    rng.int(2, 4),
  );
  const route: World[] = [first, first, last, last];
  const ordered: Voyage['events'] = [null, null, null, null];
  const choices = fresh(
    keys(surprises).filter((x) => !habitats[x] && !rare.includes(x) && !events.includes(x)),
    4,
  );
  for (const event of events) {
    if (!event) continue;
    const allowed = habitats[event];
    const slots = [0, 1, 2, 3].filter((i) => ordered[i] === null);
    const matches = slots.filter((i) => !allowed || (i !== 2 && allowed.includes(route[i])));
    if (matches.length) ordered[rng.pick(matches)] = event;
    else ordered[rng.pick(slots)] = choices.pop()!;
  }
  log.recent = [first, fork[0], stop, ...fleet, ...ordered.filter((x): x is Surprise => !!x), ...log.recent].slice(0, 19);
  return {
    route,
    fork,
    stop,
    fleet,
    events: ordered,
    variant: rng.int(0, 4),
    job: jobs.some((x) => x === log.car),
    log,
  };
}
export function branch(v: Voyage, side: number) {
  const id = v.fork[side];
  if (id in worlds) v.route[2] = id as World;
  else if (id === 'plein' || id === 'lavage') v.stop = id;
  return id;
}
export function testOptions() {
  const q = new URLSearchParams(location.search);
  return q.has('test') ? q : new URLSearchParams();
}
export function configure(ctx: GameContext, place: PlaceId, log: Log) {
  const v = plan(ctx.rng, place, log, new Date().getMonth());
  const q = testOptions();
  const world = q.get('world') as World,
    event = q.get('event') as Surprise,
    stop = q.get('stop') as StopId;
  if (keys(worlds).includes(world)) v.route[0] = v.route[1] = world;
  if (keys(surprises).includes(event)) v.events[0] = event;
  if (keys(stops).includes(stop)) {
    v.stop = stop;
    v.fork = forks[0];
  }
  ctx.store.write(log);
  return v;
}
