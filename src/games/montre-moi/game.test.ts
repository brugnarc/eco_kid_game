import { describe, expect, it } from 'vitest';
import { LEVELS, makeRound, type MmRound } from './rounds';
import { createRng } from '../../core/rng';
import { OBJECTS } from '../../content/objects';

describe('montre-moi — générateur', () => {
  it.each([1, 2, 3])('niveau %i : images distinctes, réponse unique et présente, visage aux bons niveaux', (level) => {
    const rng = createRng(level + 21);
    const lv = LEVELS[level - 1];
    let prev: MmRound | undefined;
    let faces = 0;
    for (let i = 0; i < 300; i++) {
      const r = makeRound(level, rng, prev);
      if (r.kind === 'face') {
        faces++;
        expect(lv.face).toContain(r.answer);
        expect(r.parts).toEqual(lv.face);
        expect(prev?.kind).not.toBe('face');
      } else {
        const ids = r.choices.map((c) => c.id);
        expect(ids).toHaveLength(lv.choices);
        expect(new Set(ids).size).toBe(ids.length);
        expect(new Set(r.choices.map((c) => c.name)).size).toBe(ids.length);
        expect(ids.filter((id) => id === r.answer)).toHaveLength(1);
        const themeOf = (id: string) => lv.themes.find((t) => OBJECTS[t].some((o) => o.id === id));
        for (const id of ids) expect(themeOf(id)).toBeDefined();
        const themes = new Set(ids.map(themeOf));
        if (lv.sameTheme) expect(themes.size).toBe(1);
        else expect(ids.filter((id) => themeOf(id) === themeOf(r.answer))).toHaveLength(1);
        expect(r.prompt).toMatch(/^Montre-moi /);
      }
      if (prev) expect(r.answer).not.toBe(prev.answer);
      prev = r;
    }
    if (lv.face.length) expect(faces).toBeGreaterThan(20);
    else expect(faces).toBe(0);
  });
});
