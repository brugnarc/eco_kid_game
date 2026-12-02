import { describe, expect, it } from 'vitest';
import { BRUSH, CLEAN_AT, LH, LW, Mud, VARIANTS, makeBlobs } from './mud';
import { createRng } from '../../core/rng';

/** Un frottement en zigzag sur toute la boîte, comme un enfant appliqué. */
function sweep(m: Mud): void {
  for (let y = 0, row = 0; y <= LH; y += BRUSH, row++) {
    const [a, b] = row % 2 ? [LW, 0] : [0, LW];
    m.rubLine(a, y, b, y);
  }
}

describe('lavage — la boue', () => {
  it.each(VARIANTS)('%s : assez de boue, et un zigzag complet la nettoie', (v) => {
    for (const seed of [1, 2, 3, 42]) {
      const m = new Mud(makeBlobs(v, createRng(seed)));
      expect(m.total).toBeGreaterThan(m.cols * m.rows * 0.25);
      expect(m.clean).toBe(0);
      sweep(m);
      expect(m.clean).toBeGreaterThanOrEqual(CLEAN_AT);
    }
  });

  it('le sable du trésor couvre presque toute la boîte', () => {
    const m = new Mud(makeBlobs('tresor', createRng(7)));
    expect(m.total / (m.cols * m.rows)).toBeGreaterThan(0.95);
  });

  it('un seul coup de doigt ne suffit pas, et frotter deux fois au même endroit ne compte pas double', () => {
    const m = new Mud(makeBlobs('voiture', createRng(5)));
    const got = m.rub(200, 150);
    expect(m.clean).toBeLessThan(0.3);
    expect(m.rub(200, 150)).toBe(0);
    expect(m.total - m.left).toBe(got);
  });
});
