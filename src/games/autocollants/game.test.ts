import { describe, expect, it } from 'vitest';
import { DECORS, PAGE_MAX, PER_POUCH, addToPage, clampPlace, drawPouch, ownedOn, stickerPool, type Placed } from './stickers';
import { createRng } from '../../core/rng';

describe('autocollants — album', () => {
  it.each(DECORS.map((d) => d.id))('%s : au moins 9 autocollants différents, avec un nom dit', (id) => {
    const pool = stickerPool(id);
    expect(pool.length).toBeGreaterThanOrEqual(9);
    expect(new Set(pool.map((s) => s.id)).size).toBe(pool.length);
    expect(pool.every((s) => s.emoji && /^(le|la|l')/.test(s.name))).toBe(true);
  });

  it('une pochette : 3 autocollants différents, ceux qui manquent d’abord', () => {
    const pool = stickerPool('mer');
    for (let seed = 1; seed < 30; seed++) {
      const owned = new Set(pool.slice(0, seed % pool.length).map((s) => s.id));
      const pouch = drawPouch(pool, owned, createRng(seed));
      expect(pouch).toHaveLength(PER_POUCH);
      expect(new Set(pouch.map((s) => s.id)).size).toBe(PER_POUCH);
      const missing = pool.length - owned.size;
      expect(pouch.filter((s) => !owned.has(s.id)).length).toBe(Math.min(PER_POUCH, missing));
    }
  });

  it('on finit par remplir une page entière', () => {
    const pool = stickerPool('espace');
    const rng = createRng(3);
    let page: Placed[] = [];
    for (let i = 0; i < Math.ceil(pool.length / PER_POUCH); i++)
      for (const s of drawPouch(pool, ownedOn(page), rng)) page = addToPage(page, { s: s.id, x: 50, y: 50 });
    expect(ownedOn(page).size).toBe(pool.length);
  });

  it('une page garde au plus PAGE_MAX autocollants, et une place reste dans le décor', () => {
    let page: Placed[] = [];
    for (let i = 0; i < PAGE_MAX + 3; i++) page = addToPage(page, { s: 'x', x: i, y: 0 });
    expect(page).toHaveLength(PAGE_MAX);
    expect(clampPlace(-5, 140)).toEqual([6, 92]);
  });
});
