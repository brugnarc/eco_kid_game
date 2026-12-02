import { describe, expect, it } from 'vitest';
import game, { LEVELS } from './game';
import { createRng } from '../../core/rng';
import type { Round } from '../../core/types';

describe('les motifs — générateur', () => {
  it.each([1, 2, 3, 4])('niveau %i : choix distincts, la réponse continue le motif dit', (level) => {
    const rng = createRng(level);
    const { pattern, choices } = LEVELS[level - 1];
    let prev: Round | undefined;
    for (let i = 0; i < 200; i++) {
      const r = game.makeRound(level, rng, prev);
      const ids = r.choices.map((c) => c.id);
      expect(ids).toHaveLength(choices);
      expect(new Set(ids).size).toBe(choices);
      expect(ids.filter((id) => id === r.answer)).toHaveLength(1);
      // la rangée dite à voix haute, puis l'élément suivant selon le motif
      const words = r.prompt.split('…')[0].split(', ');
      const byWord = new Map(r.choices.map((c) => [c.name, c.id]));
      const seq = words.map((w) => byWord.get(w));
      for (const s of seq) expect(s).toBeDefined();
      const p = pattern.length;
      for (let k = p; k < seq.length; k++) expect(seq[k]).toBe(seq[k - p]);
      expect(new Set(seq.slice(0, p)).size).toBe(Math.max(...pattern) + 1);
      expect(r.answer).toBe(seq[seq.length - p]);
      expect(seq.length).toBeGreaterThanOrEqual(p + 2);
      prev = r;
    }
  });
});
