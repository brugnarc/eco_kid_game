import { describe, expect, it } from 'vitest';
import game, { LEVELS, poolOf } from './game';
import { createRng } from '../../core/rng';
import { animalById } from '../../content/animals';
import type { Round } from '../../core/types';

describe('qui fait ce bruit — générateur', () => {
  it.each([1, 2, 3])('niveau %i : animaux distincts avec un cri, réponse unique et présente', (level) => {
    const rng = createRng(level);
    const pool = poolOf(level).map((a) => a.id);
    let prev: Round | undefined;
    for (let i = 0; i < 200; i++) {
      const r = game.makeRound(level, rng, prev);
      const ids = r.choices.map((c) => c.id);
      expect(ids).toHaveLength(LEVELS[level - 1].choices);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.filter((id) => id === r.answer)).toHaveLength(1);
      for (const id of ids) expect(pool).toContain(id);
      expect(r.promptAnimal).toBe(animalById(r.answer)!.sound);
      if (prev) expect(r.answer).not.toBe(prev.answer);
      prev = r;
    }
  });

  it('chaque animal jouable a son fichier de cri', () => {
    const files = Object.keys(import.meta.glob('/public/sounds/animals/*.mp3'));
    for (const a of poolOf(3)) expect(files).toContain(`/public/sounds/animals/${a.sound}.mp3`);
  });
});
