import { describe, expect, it } from 'vitest';
import game, { LEVELS, countPhrase, ofPlural, THINGS } from './game';
import { createRng } from '../../core/rng';

describe('combien — générateur', () => {
  it.each([1, 2, 3, 4])('niveau %i : bon nombre de réponses, dans la plage, réponse unique et présente', (level) => {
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
      expect('render' in r.choices[0].visual).toBe(L.dots);
      if (prev) expect(r.answer).not.toBe(prev.answer);
      expect(r.prompt).toMatch(/^Combien il y a (de |d')\S/);
      prev = r;
    }
  });

  it('dit « une pomme », « 3 pommes », « d’oranges »', () => {
    const pomme = THINGS.find((t) => t.id === 'pomme')!;
    expect(countPhrase(1, pomme)).toBe('une pomme');
    expect(countPhrase(3, pomme)).toBe('3 pommes');
    expect(ofPlural(THINGS.find((t) => t.id === 'orange')!)).toBe("d'oranges");
  });
});
