import { describe, expect, it } from 'vitest';
import game, { LEVELS, question } from './game';
import { FACE_IDS } from './faces';
import { EMOTIONS } from '../../content/emotions';
import { createRng } from '../../core/rng';
import type { Round } from '../../core/types';

describe('qui est content — générateur', () => {
  it.each([1, 2, 3])('niveau %i : visages distincts du niveau, réponse unique et présente', (level) => {
    const rng = createRng(level + 11);
    const { choices, ids: allowed } = LEVELS[level - 1];
    let prev: Round | undefined;
    for (let i = 0; i < 200; i++) {
      const r = game.makeRound(level, rng, prev);
      const ids = r.choices.map((c) => c.id);
      expect(ids).toHaveLength(choices);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.filter((id) => id === r.answer)).toHaveLength(1);
      for (const id of ids) expect(allowed).toContain(id);
      if (prev) expect(r.answer).not.toBe(prev.answer);
      prev = r;
    }
  });

  it('chaque émotion a son visage et sa question', () => {
    for (const e of EMOTIONS) expect(FACE_IDS).toContain(e.id);
    expect(question('Il est content')).toBe('Qui est content ?');
    expect(question('Il a peur')).toBe('Qui a peur ?');
  });
});
