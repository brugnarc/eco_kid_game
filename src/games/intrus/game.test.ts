import { describe, expect, it } from 'vitest';
import game from './game';
import { createRng } from '../../core/rng';
import type { Round } from '../../core/types';

describe("l'intrus — générateur", () => {
  it.each([1, 2, 3, 4])('niveau %i : 3 pareils + 1 différent, et c’est lui la réponse', (level) => {
    const rng = createRng(level);
    let prev: Round | undefined;
    for (let i = 0; i < 200; i++) {
      const r = game.makeRound(level, rng, prev);
      expect(r.choices).toHaveLength(4);
      expect(new Set(r.choices.map((c) => c.id)).size).toBe(4);
      const odd = r.choices.filter((c) => c.id === r.answer);
      expect(odd).toHaveLength(1);
      // `name` porte ce qui distingue : les trois pareils ont le même, l'intrus un autre
      const same = r.choices.filter((c) => c.id !== r.answer).map((c) => c.name);
      expect(new Set(same).size).toBe(1);
      expect(odd[0].name).not.toBe(same[0]);
      if ('emoji' in odd[0].visual) {
        expect(odd[0].visual).not.toEqual(r.choices.find((c) => c.id !== r.answer)!.visual);
      }
      prev = r;
    }
  });
});
