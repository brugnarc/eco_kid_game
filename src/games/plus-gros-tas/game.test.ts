import { describe, expect, it } from 'vitest';
import game, { LEVELS, MAX } from './game';
import { createRng } from '../../core/rng';

describe('plus gros tas — générateur', () => {
  it.each([1, 2, 3])('niveau %i : deux tas différents, la bonne réponse est le plus (ou le moins) gros', (level) => {
    const rng = createRng(level);
    const L = LEVELS[level - 1];
    let prev;
    let less = 0;
    for (let i = 0; i < 200; i++) {
      const r = game.makeRound(level, rng, prev);
      expect(r.choices.map((c) => c.id)).toEqual(['gauche', 'droite']);
      const [a, b] = r.choices.map((c) => Number(c.name));
      expect(a).not.toBe(b);
      for (const n of [a, b]) expect(n).toBeGreaterThanOrEqual(1), expect(n).toBeLessThanOrEqual(MAX);
      const gap = Math.abs(a - b);
      expect(gap).toBeGreaterThanOrEqual(L.gapMin);
      expect(gap).toBeLessThanOrEqual(L.gapMax);
      const wantLess = r.prompt.includes('le moins');
      if (wantLess) less++;
      const best = wantLess ? Math.min(a, b) : Math.max(a, b);
      expect(r.answer).toBe(a === best ? 'gauche' : 'droite');
      prev = r;
    }
    if (L.less) expect(less).toBeGreaterThan(50);
    else expect(less).toBe(0);
  });
});
