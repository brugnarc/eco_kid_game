import { describe, expect, it } from 'vitest';
import { Pacer } from './pace';

const run = (p: Pacer, gap: number, ms: number) => {
  let changed = 0;
  for (let t = 0; t < ms; t += gap) if (p.tick(1000 + t)) changed++;
  return changed;
};

describe('finesse du canvas', () => {
  it('reste fine à 60 images/s, malgré une image lente de temps en temps', () => {
    const p = new Pacer(1.5);
    const start = p.dpr;
    for (let t = 0; t < 10_000; t += 16) p.tick(t % 1000 === 0 ? t + 40 : t);
    expect(p.dpr).toBe(start);
  });

  it('baisse vite sur un appareil lent, active low et ne descend pas sous la moitié', () => {
    const p = new Pacer(1.5);
    expect(run(p, 300, 3000)).toBeGreaterThan(0);
    expect(p.low).toBe(true);
    run(p, 300, 20_000);
    expect(p.dpr).toBe(0.5);
  });
});
