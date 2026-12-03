import { describe, expect, it } from 'vitest';
import game, { LEVELS, steps, type LetterRound } from './game';
import { createRng } from '../../core/rng';
import type { Round } from '../../core/types';
import { ofChild, setChildName } from '../../core/child';

describe('la lettre d\'Arthur — générateur', () => {
  it.each([1, 2, 3, 4])('niveau %i : bon nombre de lettres distinctes, réponse unique et présente', (level) => {
    const rng = createRng(level * 7);
    let prev: Round | undefined;
    for (let i = 0; i < 200; i++) {
      const r = game.makeRound(level, rng, prev);
      const ids = r.choices.map((c) => c.id);
      expect(ids).toHaveLength(LEVELS[level - 1].choices);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.filter((id) => id === r.answer)).toHaveLength(1);
      for (const id of ids) expect(id).toMatch(/^[A-Z]$/);
      if (level === 1) expect(r.answer).toBe('A');
      if (level === 2) {
        expect(['A', 'R', 'T']).toContain(r.answer);
        if (prev) expect(r.answer).not.toBe(prev.answer);
      }
      prev = r;
    }
  });

  it('niveaux à mots : une partie de 5 manches épelle le mot, il est dit à la dernière lettre', () => {
    const rng = createRng(1);
    const play = (level: number) => {
      let prev: Round | undefined;
      const out: LetterRound[] = [];
      for (let i = 0; i < 5; i++) out.push((prev = game.makeRound(level, rng, prev)) as LetterRound);
      return out;
    };
    const arthur = play(3);
    expect(arthur.map((r) => r.answer).join('')).toBe('ARTHU');
    expect(arthur[4].praise).toContain('Arthur !');
    expect(arthur.slice(0, 4).every((r) => !r.praise!.includes('Arthur'))).toBe(true);
    const pm = play(4);
    expect(pm.map((r) => r.answer).join('')).toBe('PAMAN');
    expect(pm[1].praise).toContain('Papa !');
    expect(pm[4].praise).toContain('Maman !');
    expect(steps(3)).toHaveLength(5);
  });

  it.each(['Léo', 'Alexandre', 'Jo'])('marche avec un autre prénom : %s', (name) => {
    setChildName(name);
    for (const level of [1, 2, 3]) {
      const rng = createRng(level);
      let prev: Round | undefined;
      const praises: string[] = [];
      for (let i = 0; i < 5; i++) {
        prev = game.makeRound(level, rng, prev);
        expect(prev.choices.filter((c) => c.id === prev!.answer)).toHaveLength(1);
        expect(new Set(prev.choices.map((c) => c.id)).size).toBe(LEVELS[level - 1].choices);
        praises.push(prev.praise!);
      }
      if (level === 3) expect(praises.some((p) => p.includes(`${name} !`))).toBe(true);
    }
    expect(ofChild()).toBe({ Léo: 'de Léo', Alexandre: "d'Alexandre", Jo: 'de Jo' }[name]);
    setChildName('Arthur');
  });

  it('les lettres proposées ne sont jamais des lettres du mot cherché (sauf la bonne)', () => {
    const rng = createRng(9);
    let prev: Round | undefined;
    for (let i = 0; i < 100; i++) {
      const r = game.makeRound(4, rng, prev) as LetterRound;
      const word = steps(4)[r.step].word.text;
      for (const c of r.choices) if (c.id !== r.answer) expect(word).not.toContain(c.id);
      prev = r;
    }
  });
});
