import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { PLACES, RECIPES, source, stock } from '../../content/courses';
import { display, nextRecipe, shopping, spokenList } from './logic';
import { FOOD } from './art';

describe('Les courses de Petit Dragon', () => {
  it('commence par la salade, complète le livre et évite de répéter le dernier plat', () => {
    const rng = createRng(7);
    const done: string[] = [];
    for (let i = 0; i < RECIPES.length; i++) {
      const r = nextRecipe({ done }, rng);
      expect(done).not.toContain(r.id);
      done.push(r.id);
    }
    expect(done[0]).toBe('salade');
    expect(nextRecipe({ done, last: done[0] }, rng).id).not.toBe(done[0]);
    expect(new Set(RECIPES.flatMap(r => r.foods.map(source)))).toEqual(new Set(PLACES));
  });

  for (const level of [1, 2, 3, 4, 5]) {
    it(`niveau ${level} : chaque liste se termine quel que soit l'ordre des visites`, () => {
      const rng = createRng(level);
      for (const r of RECIPES) {
        const items = shopping(r, level, rng);
        const sizes = [3, 4, r.foods.length, r.foods.length + 1, r.foods.length + 1];
        expect(items).toHaveLength(sizes[level - 1]);
        expect(new Set(items).size).toBe(Math.min(items.length, r.foods.length));
        if (new Set(r.foods.map(source)).size > 1) expect(new Set(items.map(source)).size).toBeGreaterThan(1);
        if (level >= 4) {
          expect(items.filter(f => f === r.pair)).toHaveLength(2);
          expect(spokenList(r, items)).toContain(r.two);
        }
        for (const place of rng.shuffle(PLACES)) {
          const options = display(place, items, level, rng);
          expect(new Set(options).size).toBe(options.length);
          expect(options.length).toBeLessThanOrEqual(5);
          for (const f of options) {
            expect(FOOD[f]).toBeTruthy();
            expect(stock(place)).toContain(f);
            while (items.includes(f)) items.splice(items.indexOf(f), 1);
          }
        }
        expect(items).toEqual([]);
      }
    });
  }
});
