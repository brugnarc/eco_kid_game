import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { cars, destinations, jobs, stops, surprises, traffic, worlds } from '../../content/voiture';
import { branch, keys, plan, type Log } from './voyage';
import { body, scenery, specialCar } from './drawings';
import { decorate, decorArt } from './decor';
import { Drive, laneX } from './drive';
import {
  addBay,
  BAY_IN,
  BAY_OUT,
  BAY_WIDTH,
  DOCK,
  SECOND_DOCK,
  installJunction,
  installParking,
  JUNCTION,
  RED_TIME,
  sideTraffic,
  LANE,
  herds,
  makeTrip,
} from './trip';
import { populate } from './wildlife';
import { roadsideX, WALK } from './view';
import { PLACES } from './art';

const fresh = (): Log => ({ car: 'rouge', paint: -1, wheel: 0, badge: 0, seen: [], recent: [] });
it('se range entièrement sur deux aires successives puis se réinsère sans saut', () => {
  for (const lanes of [2, 3])
    for (let startLane = 0; startLane < lanes; startLane++) {
      const rng = createRng(startLane + lanes),
        trip = makeTrip(rng);
      const leg = trip.legs[0];
      Object.assign(leg, { lanes, startLane, items: [] });
      addBay(leg, DOCK);
      addBay(leg, SECOND_DOCK);
      const drive = new Drive(trip, rng);
      const tick = () => {
        const prev = drive.x;
        drive.step(1 / 30);
        expect(Math.abs(drive.x - prev)).toBeLessThan(0.36);
      };
      drive.halt = DOCK;
      for (const at of [DOCK, SECOND_DOCK]) {
        for (let n = 0; drive.s < at && n < 600; n++) {
          const approaching = drive.s >= at - BAY_IN;
          tick();
          if (approaching && drive.s < at) expect(drive.indicator).toBe('right');
        }
        expect(drive.atBay).toBe(true);
        expect(drive.v).toBe(0);
        expect(drive.x).toBe(lanes * LANE + BAY_WIDTH / 2);
        expect(Math.abs(drive.yaw)).toBeLessThan(0.02);
        expect(drive.indicator).toBeNull();
        drive.halt = at === DOCK ? SECOND_DOCK : Infinity;
        expect(drive.indicator).toBe('left');
        for (let n = 0; drive.s < at + BAY_OUT && n < 300; n++) tick();
        expect(drive.atBay).toBe(false);
        expect(drive.steering).toBe(false);
        expect(drive.indicator).toBeNull();
        expect(drive.x).toBeCloseTo(laneX(lanes - 1));
      }
    }
});

it('termine sur la bonne place en laissant la sortie dégagée, même sans aide', () => {
  for (let seed = 1; seed <= 120; seed++) {
    const rng = createRng(seed);
    const leg = makeTrip(rng).legs[3];
    const lane = seed % 3;
    installParking(leg, lane);
    const d = new Drive({ legs: [leg] }, rng);
    for (let n = 0; n < 3600 && d.state !== 'done'; n++) {
      if (d.s >= leg.length - 34) d.parkedLane = lane;
      d.step(1 / 30);
    }
    expect(d.state).toBe('done');
    expect(d.x).toBeCloseTo(laneX(lane), 2);
    expect(
      d.vehicles.some((w) => w.dir > 0 && w.s > d.s - 16 && w.s < d.s + 1),
      `trajet ${seed}`,
    ).toBe(false);
  }
});
describe('Le carnet de voyages', () => {
  it('varie même les sorties vers le même lieu, avec un historique borné', () => {
    const rng = createRng(241);
    const log = fresh();
    const seen = new Set<string>();
    for (let i = 0; i < 800; i++) {
      const previous = log.recent;
      const v = plan(rng, 'courses', log, i % 12);
      expect(v.route[0]).not.toBe(previous[0]);
      expect(v.fork[0]).not.toBe(previous[1]);
      expect(v.stop).not.toBe(previous[2]);
      expect(log.recent.length).toBeLessThanOrEqual(19);
      const events = v.events.filter((x) => x !== null);
      expect(new Set(events).size).toBeGreaterThanOrEqual(2);
      expect(events.length).toBeLessThanOrEqual(4);
      expect(new Set(v.fleet).size).toBeGreaterThanOrEqual(3);
      expect(v.fleet.length).toBeLessThanOrEqual(5);
      for (const id of [...events, ...v.fleet, ...v.route, v.stop, ...v.fork]) seen.add(id);
      for (const side of [0, 1]) {
        const copy = { ...v, route: v.route.slice() };
        const id = branch(copy, side);
        expect(copy.route[3]).toBe(v.route[3]);
        if (id in worlds) expect(copy.route[2]).toBe(id);
        if (id in stops) expect(copy.stop).toBe(id);
        expect(new Set(copy.route).size).toBeLessThanOrEqual(3);
      }
    }
    for (const id of [...keys(stops), ...keys(worlds), ...keys(traffic), ...keys(surprises)]) expect(seen.has(id), id).toBe(true);
  });
  it('chaque destination et chaque véhicule sont jouables, les deux branches mènent au but', () => {
    expect(keys(PLACES)).toEqual(keys(destinations));
    expect(keys(PLACES)).toHaveLength(20);
    expect(keys(cars)).toHaveLength(14);
    for (const car of keys(cars)) {
      const log = { ...fresh(), car };
      expect(body(log).svg).not.toContain('undefined');
      for (const place of keys(PLACES)) {
        const v = plan(createRng(56), place, log, 0);
        expect(v.job).toBe(jobs.some((id) => id === car));
        expect(v.route).toHaveLength(4);
        expect(PLACES[place].art.svg).not.toContain('undefined');
      }
    }
    for (const id of keys(worlds))
      if (id !== 'ville') for (let i = 0; i < 4; i++) expect(scenery(id, i).svg).not.toContain('undefined');
    // Le jumeau réutilise la tête DOM du dragon, testée dans le navigateur.
    for (const id of keys(traffic)) if (id !== 'jumeau') expect(specialCar(id).svg).not.toContain('undefined');
  });
});

describe('Les paysages au bord de la route', () => {
  it('garnit les deux côtés de la route mais garde un seul grand repère par monde', () => {
    const seen = new Set<string>();
    for (const world of keys(worlds))
      for (let seed = 1; seed <= 20; seed++) {
        const rng = createRng(seed);
        const trip = makeTrip(rng);
        const voyage = plan(rng, 'ferme', fresh(), 1);
        voyage.route.fill(world);
        const props = trip.legs.map((_, i) => decorate(trip, i, voyage, rng));
        if (world !== 'ville' && world !== 'nuit') expect(props.flat().filter((p) => p.sprite === world + '0')).toHaveLength(1);
        for (const side of [-1, 1]) {
          const edge = props[0].filter((p) => Math.sign(p.x) === side);
          expect(edge.length).toBeGreaterThanOrEqual(14);
          expect(edge.length).toBeLessThanOrEqual(25);
        }
        for (const row of props) {
          for (let i = 0; i < row.length; i++) {
            const p = row[i];
            if (!seen.has(p.sprite)) {
              seen.add(p.sprite);
              expect(decorArt(p.sprite)[0].svg).not.toContain('undefined');
            }
            if (!i) continue;
            const prev = row[i - 1];
            expect(p.s).toBeGreaterThanOrEqual(prev.s);
            expect(p.sprite).not.toBe(prev.sprite);
          }
        }
      }
  });
  it('varie les prés et réserve le foin et la vache au tracteur, y compris près des aires', () => {
    const gardens = new Set<string>();
    for (let seed = 1; seed <= 50; seed++) {
      const rng = createRng(seed),
        trip = makeTrip(rng);
      const voyage = plan(rng, 'ferme', { ...fresh(), car: 'tracteur' }, 1);
      voyage.route.fill('champs');
      addBay(trip.legs[0], DOCK);
      const props = decorate(trip, 0, voyage, rng);
      expect(props.filter((p) => p.sprite === 'grange')).toHaveLength(1);
      for (const p of props) {
        gardens.add(p.sprite);
        if (p.sprite === 'champs0') {
          expect(decorArt(p.sprite)[0].m).toBeLessThan(6);
          expect(Math.abs(p.x) - trip.legs[0].lanes * LANE).toBeGreaterThanOrEqual(15);
        }
        if (p.x > 0 && p.s > DOCK - BAY_IN - 5 && p.s < DOCK + BAY_OUT + 6) {
          const width = decorArt(p.sprite)[0].m;
          expect(p.x - width / 2).toBeGreaterThan(trip.legs[0].lanes * LANE + BAY_WIDTH + WALK + 0.6);
        }
        expect(['champs1', 'champs2', 'champs3']).not.toContain(p.sprite);
      }
    }
    expect([...gardens]).toEqual(expect.arrayContaining(['champs0', 'tournesols', 'mirabellier', 'potager']));
  });
});

describe('La circulation autour du dragon', () => {
  for (const lanes of [2, 3]) {
    it(`garde les trottoirs dégagés sur ${lanes} voies`, () => {
      for (const direction of [-1, 1])
        for (const width of [0.7, 2, 4.5, 9, 16]) {
          const x = roadsideX(direction * 6, lanes, width);
          expect(x * direction - width / 2).toBeGreaterThan(lanes * LANE + WALK);
        }
    });
    for (const herd of keys(herds)) {
      it(`${herd}, ${lanes} voies : les deux sens attendent et repartent`, () => {
        const rng = createRng(12),
          trip = makeTrip(rng),
          v = plan(rng, 'ferme', fresh(), 1);
        trip.legs[0].lanes = lanes;
        trip.legs[0].items = [];
        v.events[0] = herd;
        populate(trip, v);
        const d = new Drive(trip, rng);
        const group = d.ducks[0];
        const car = d.vehicles[1];
        car.s = 81;
        let stopped = false,
          opposite = false;
        for (let i = 0; i < 1260 && d.s < 109; i++) {
          d.step(1 / 60);
          if (group.walking && !group.done) {
            if (d.s >= group.s - 6 || car.s < group.s) throw new Error('passage occupé');
            stopped ||= d.v < 0.05;
            opposite ||= car.v === 0;
          }
        }
        expect([group.done, stopped, opposite]).toEqual([true, true, true]);
        expect(d.s).toBeGreaterThan(group.s);
        expect(car.s).toBeLessThan(group.s);
      });
    }
  }
});

it('libère entièrement le carrefour avant de donner le vert et protège le train', () => {
  for (const id of ['feuVert', 'train'] as const) {
    for (let seed = 1; seed <= 18; seed++) {
      const rng = createRng(seed),
        trip = makeTrip(rng);
      installJunction(trip.legs[0], id);
      const d = new Drive(trip, rng);
      d.halt = JUNCTION - 16;
      for (let f = 0; f < 1450 && !d.green; f++) {
        d.step(1 / 60);
        if (d.junctionTime > 0 && d.vehicles.some((car) => Math.abs(car.s - JUNCTION) < 9)) throw Error('voie non dégagée');
      }
      expect(d.green).toBe(true);
      expect(d.v).toBe(0);
      expect(d.s).toBe(d.halt);
      d.halt = Infinity;
      for (let i = 0; i < 164; i++) d.step(1 / 60);
      expect(d.s).toBeGreaterThan(JUNCTION);
    }
  }
  for (let n = 0; n < 4; n++) {
    const a = sideTraffic(0, n),
      b = sideTraffic(RED_TIME, n);
    expect(a.x * b.x).toBeLessThan(0);
    expect(Math.abs(b.x)).toBeGreaterThan(3 * LANE + 5);
  }
});
