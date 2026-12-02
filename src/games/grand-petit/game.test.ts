import { describe, expect, it } from 'vitest';
import game, { LEVELS, askFor, POOL } from './game';
import { createRng } from '../../core/rng';
import { animalById } from '../../content/animals';
import type { Round } from '../../core/types';

describe('grand et petit — générateur', () => {
  it('accords : « le plus grand éléphant », « la plus petite vache »', () => {
    expect(askFor(animalById('elephant')!, false)).toBe('le plus grand éléphant');
    expect(askFor(animalById('vache')!, true)).toBe('la plus petite vache');
    expect(POOL.some((a) => a.id === 'abeille')).toBe(false);
  });
  it.each([1, 2, 3, 4])('niveau %i : tailles distinctes, la réponse est la plus grande ou la plus petite', (level) => {
    const rng = createRng(level);
    const { sizes, small } = LEVELS[level - 1];
    let prev: Round | undefined;
    let askedSmall = 0;
    for (let i = 0; i < 200; i++) {
      const r = game.makeRound(level, rng, prev);
      const ids = r.choices.map((c) => c.id).sort();
      expect(ids).toEqual(sizes.map((_, k) => `s${k}`));
      expect(new Set(sizes).size).toBe(sizes.length);
      const isSmall = r.prompt.includes('petit');
      if (isSmall) askedSmall++;
      expect(r.answer).toBe(isSmall ? `s${sizes.length - 1}` : 's0');
      if (prev) expect(r.choices[0].name).not.toBe(prev.choices[0].name);
      prev = r;
    }
    if (small) expect(askedSmall).toBeGreaterThan(40);
    else expect(askedSmall).toBe(0);
  });
});
