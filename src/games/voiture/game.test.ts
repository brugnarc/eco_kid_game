import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { driveSeconds, makeTrip, SLOW_SPAN, stopAt } from './trip';
import { Drive, type Event } from './drive';

// La destination ne change que le décor : 200 tirages pour chacune des trois.
const trips = Array.from({ length: 600 }, (_, i) => makeTrip(createRng(i + 1)));

describe('le trajet de la voiture', () => {
  it('3 virages, un passage en 3 voies, environ 60 s de route', () => {
    for (const t of trips) {
      expect(t.legs.map((l) => l.turn !== null)).toEqual([true, true, true, false]);
      expect(t.legs.filter((l) => l.lanes === 3).length).toBe(1);
      const s = driveSeconds(t);
      expect(s > 54 && s < 66, `${s} s`).toBe(true);
    }
  });

  it('toujours une voie libre à côté d’un véhicule lent, et le temps de doubler', () => {
    for (const t of trips) {
      t.legs.forEach((l, i) => {
        const slow = l.items.filter((x) => x.type === 'slow');
        for (const a of slow) {
          const open = [a.lane - 1, a.lane + 1].some(
            (n) => n >= 0 && n < l.lanes && !slow.some((b) => b.lane === n && Math.abs(b.s - a.s) < SLOW_SPAN),
          );
          expect(open && a.s < stopAt(t, i) - 70).toBe(true);
        }
      });
    }
  });

  it('toucher une voie qui brille n’est jamais refusé', () => {
    let changes = 0;
    for (const [i, trip] of trips.slice(0, 20).entries()) {
      const rng = createRng(i);
      const seen: Event['type'][] = [];
      const d = new Drive(trip, rng, (e) => seen.push(e.type));
      for (let t = 0; d.state !== 'done' && t < 260; t += 1 / 30) {
        const open = d.open();
        if (open.length && rng.next() < 0.03) {
          const to = rng.pick(open);
          d.tap(to < d.lane ? 'left' : 'right');
          expect(d.lane).toBe(to);
          changes++;
        }
        d.step(1 / 30);
      }
      expect(seen).not.toContain('refuse');
    }
    expect(changes).toBeGreaterThan(100);
  });

  it('arrive sans aucun toucher, et sans choc même en touchant n’importe quoi', () => {
    for (const [i, trip] of trips.slice(0, 40).entries()) {
      const rng = createRng(i);
      const seen: Event['type'][] = [];
      const d = new Drive(trip, rng, (e) => seen.push(e.type));
      let t = 0;
      let hit = '';
      for (; d.state !== 'done' && t < 260; t += 1 / 30) {
        if (i % 2 && rng.next() < 0.03) d.tap(rng.pick(['left', 'right']));
        d.step(1 / 30);
        if (d.state !== 'drive') continue;
        for (const w of d.vehicles) {
          if (Math.abs(w.x - d.x) < 1.9 && Math.abs(w.s - d.s) < 4) hit = `${w.kind} à ${t.toFixed(1)} s`;
        }
      }
      expect(hit, `choc, graine ${i}`).toBe('');
      expect(d.state, `graine ${i}`).toBe('done');
      expect(seen.filter((x) => x === 'turn').length).toBe(3);
    }
  });
});
