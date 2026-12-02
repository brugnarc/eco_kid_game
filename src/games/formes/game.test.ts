import { describe, expect, it } from 'vitest';
import game, { LEVELS, ORDER } from './game';
import { createRng } from '../../core/rng';
import { SHAPES } from '../../content/shapes';
import type { Round } from '../../core/types';

describe('les formes — générateur', () => {
  it('toutes les formes du jeu existent dans content/shapes', () => {
    for (const id of ORDER) expect(SHAPES.some((s) => s.id === id)).toBe(true);
  });
  it.each([1, 2, 3, 4])('niveau %i : trous distincts, formes du niveau, bon trou présent', (level) => {
    const rng = createRng(level);
    const { pool, holes } = LEVELS[level - 1];
    let prev: Round | undefined;
    for (let i = 0; i < 200; i++) {
      const r = game.makeRound(level, rng, prev);
      const ids = r.choices.map((c) => c.id);
      expect(ids).toHaveLength(holes);
      expect(new Set(ids).size).toBe(holes);
      expect(ids.filter((id) => id === r.answer)).toHaveLength(1);
      for (const id of ids) expect(ORDER.slice(0, pool)).toContain(id);
      if (prev) expect(r.answer).not.toBe(prev.answer);
      prev = r;
    }
  });
});
