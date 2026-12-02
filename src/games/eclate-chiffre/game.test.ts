import { describe, expect, it } from 'vitest';
import game, { LEVELS } from './game';
import { createRng } from '../../core/rng';

describe('éclate le chiffre — générateur', () => {
  it.each([1, 2, 3])('niveau %i : bon nombre de bulles, chiffres dans la plage, réponse présente', (level) => {
    const rng = createRng(level);
    let prev;
    for (let i = 0; i < 200; i++) {
      const r = game.makeRound(level, rng, prev);
      const { bubbles, max } = LEVELS[level - 1];
      expect(r.choices).toHaveLength(bubbles);
      const ids = r.choices.map((c) => c.id);
      expect(new Set(ids).size).toBe(bubbles);
      expect(ids).toContain(r.answer);
      for (const id of ids) expect(Number(id)).toBeGreaterThanOrEqual(1), expect(Number(id)).toBeLessThanOrEqual(max);
      if (prev) expect(r.answer).not.toBe(prev.answer);
      expect(r.prompt).toBe(`Où est le ${r.answer} ?`);
      prev = r;
    }
  });
});
