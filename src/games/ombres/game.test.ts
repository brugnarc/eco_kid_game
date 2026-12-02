import { describe, expect, it } from 'vitest';
import game, { LEVELS, GROUPS, ofName } from './game';
import { createRng } from '../../core/rng';
import type { Round } from '../../core/types';

const emojiOf = new Map(GROUPS.flat().map((t) => [t.id, t.emoji]));

describe('les ombres — générateur', () => {
  it('« du canard », « de la poire », « de l’avion »', () => {
    expect(ofName('le canard')).toBe('du canard');
    expect(ofName('la poire')).toBe('de la poire');
    expect(ofName("l'avion")).toBe("de l'avion");
  });
  it.each([1, 2, 3, 4])('niveau %i : ombres distinctes, celle de l’objet est présente une fois', (level) => {
    const rng = createRng(level);
    const { shadows } = LEVELS[level - 1];
    let prev: Round | undefined;
    for (let i = 0; i < 200; i++) {
      const r = game.makeRound(level, rng, prev);
      const ids = r.choices.map((c) => c.id);
      expect(ids).toHaveLength(shadows);
      expect(new Set(ids).size).toBe(shadows);
      expect(new Set(ids.map((id) => emojiOf.get(id))).size).toBe(shadows);
      expect(ids.filter((id) => id === r.answer)).toHaveLength(1);
      expect(r.scene).toEqual({ emoji: emojiOf.get(r.answer) });
      if (prev) expect(r.answer).not.toBe(prev.answer);
      prev = r;
    }
  });
});
