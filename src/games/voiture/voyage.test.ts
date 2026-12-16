import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { cars, destinations, jobs, stops, surprises, traffic, worlds } from '../../content/voiture';
import { branch, keys, plan, type Log } from './voyage';
import { body, scenery, specialCar } from './drawings';
import { PLACES } from './art';

const fresh = (): Log => ({ car: 'rouge', paint: -1, wheel: 0, badge: 0, seen: [], recent: [] });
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
