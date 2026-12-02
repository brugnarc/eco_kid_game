import { describe, expect, it } from 'vitest';
import game, { LEVELS, makeTrain } from './game';
import { createRng } from '../../core/rng';

describe('train — générateur', () => {
  it.each([1, 2, 3])('niveau %i : suite qui se suit, trou au bon endroit, réponse unique et présente', (level) => {
    const rng = createRng(level);
    const L = LEVELS[level - 1];
    for (let i = 0; i < 300; i++) {
      const t = makeTrain(level, rng);
      expect(t.numbers.length).toBeGreaterThanOrEqual(L.lenMin);
      expect(t.numbers.length).toBeLessThanOrEqual(L.lenMax);
      t.numbers.forEach((n, k) => k > 0 && expect(n).toBe(t.numbers[k - 1] + 1));
      expect(t.numbers[0]).toBeGreaterThanOrEqual(1);
      expect(t.numbers[t.numbers.length - 1]).toBeLessThanOrEqual(L.top);
      if (L.hole === 'last') expect(t.hole).toBe(t.numbers.length - 1);
      if (L.hole === 'middle') expect(t.hole > 0 && t.hole < t.numbers.length - 1).toBe(true);
      if (L.hole === 'any') expect(t.hole).toBeGreaterThan(0);
    }
    let prev;
    for (let i = 0; i < 200; i++) {
      const r = game.makeRound(level, rng, prev);
      const ids = r.choices.map((c) => c.id);
      expect(ids).toHaveLength(L.answers);
      expect(new Set(ids).size).toBe(L.answers);
      expect(ids.filter((id) => id === r.answer)).toHaveLength(1);
      for (const id of ids) expect(Number(id)).toBeGreaterThanOrEqual(1), expect(Number(id)).toBeLessThanOrEqual(L.top);
      prev = r;
    }
  });
});
