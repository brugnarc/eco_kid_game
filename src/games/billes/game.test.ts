import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { Sim, type Palette } from './sim';

const PALETTE: Palette = {
  marbles: ['#f00', '#0f0', '#00f', '#ff0', '#f0f', '#0ff', '#fff', '#fa0', '#a0f', '#0af', '#af0', '#f0a'],
  white: '#fff', gold: '#fc0', orange: '#f90', pink: '#f46', blue: '#4af', yellow: '#fd0',
  green: '#2c5', purple: '#c7f', magenta: '#f28', indigo: '#70b', cyan: '#4cf', amber: '#fb0',
  red: '#f45', teal: '#2cb', sand: '#fd6', violet: '#c4f', tangerine: '#f70', lilac: '#fef', mint: '#0d9',
};

describe('course de billes — simulation déterministe', () => {
  it('est 100 % reproductible avec une graine fixe et fait descendre une bille jusqu’à l’arrivée', () => {
    const r1 = createRng(42);
    const r2 = createRng(42);
    const s1 = new Sim(PALETTE, () => r1.next());
    const s2 = new Sim(PALETTE, () => r2.next());
    s1.spawn(200, 60);
    s2.spawn(200, 60);
    for (let i = 0; i < 120; i++) {
      s1.step(1 / 60);
      s2.step(1 / 60);
    }
    expect(s1.marbles[0].x).toBe(s2.marbles[0].x);
    expect(s1.marbles[0].y).toBe(s2.marbles[0].y);
    expect(s1.marbles[0].y).toBeGreaterThan(200);
  });

  it('finit la course sans bille bloquée indéfiniment', () => {
    const rng = createRng(7);
    const sim = new Sim(PALETTE, () => rng.next());
    sim.spawn(160, 60);
    sim.spawn(320, 60);
    let finished = 0;
    for (let i = 0; i < 6000 && finished < 2; i++) {
      sim.step(1 / 60);
      for (const e of sim.events) if (e.t === 'finish') finished++;
      sim.events.length = 0;
    }
    expect(finished).toBe(2);
    expect(sim.marbles.every((m) => m.done)).toBe(true);
  });
});
