import { describe, expect, it } from 'vitest';
import game, { LEVELS, handSvg } from './game';
import { createRng } from '../../core/rng';

describe('doigts — générateur', () => {
  it.each([1, 2, 3])('niveau %i : réponses dans la plage, réponse unique et présente', (level) => {
    const rng = createRng(level);
    const L = LEVELS[level - 1];
    let prev;
    for (let i = 0; i < 200; i++) {
      const r = game.makeRound(level, rng, prev);
      const ids = r.choices.map((c) => c.id);
      expect(ids).toHaveLength(L.answers);
      expect(new Set(ids).size).toBe(L.answers);
      expect(ids.filter((id) => id === r.answer)).toHaveLength(1);
      for (const id of ids) expect(Number(id)).toBeGreaterThanOrEqual(L.min), expect(Number(id)).toBeLessThanOrEqual(L.max);
      if (prev) expect(r.answer).not.toBe(prev.answer);
      prev = r;
    }
  });

  it('la main lève autant de doigts que demandé (pouce compris)', () => {
    for (let n = 0; n <= 5; n++) {
      const svg = handSvg(n);
      // un doigt levé monte au-dessus de y=30 (compté deux fois : liseré + remplissage)
      const raised = [...svg.matchAll(/y1="60" x2="[\d.]+" y2="(\d+)"/g)].filter((m) => Number(m[1]) < 30).length / 2;
      const thumb = svg.includes('x2="88"') ? 1 : 0;
      expect(raised + thumb).toBe(n);
    }
  });
});
