import { describe, expect, it } from 'vitest';
import game, { LEVELS, ORDER } from './game';
import { createRng } from '../../core/rng';
import type { Round } from '../../core/types';

describe('range les couleurs — générateur', () => {
  it.each([1, 2, 3, 4])('niveau %i : boîtes distinctes, couleurs du niveau, bonne boîte présente', (level) => {
    const rng = createRng(level);
    const { pool, boxes } = LEVELS[level - 1];
    const allowed = ORDER.slice(0, pool);
    let prev: Round | undefined;
    for (let i = 0; i < 200; i++) {
      const r = game.makeRound(level, rng, prev);
      const ids = r.choices.map((c) => c.id);
      expect(ids).toHaveLength(boxes);
      expect(new Set(ids).size).toBe(boxes);
      expect(ids.filter((id) => id === r.answer)).toHaveLength(1);
      for (const id of ids) expect(allowed).toContain(id);
      expect(r.scene).toBeDefined();
      expect(r.prompt).not.toContain(r.answer); // la couleur n'est dite qu'après
      if (prev) expect(r.answer).not.toBe(prev.answer);
      prev = r;
    }
  });
});
