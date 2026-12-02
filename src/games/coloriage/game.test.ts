import { describe, expect, it } from 'vitest';
import { DRAWINGS, GALLERY_MAX, addToGallery, isComplete } from './drawings';

describe('coloriage — dessins', () => {
  it('les six dessins du brief', () => {
    expect(DRAWINGS.map((d) => d.id).sort()).toEqual(['dragon', 'fleur', 'fusee', 'maison', 'poisson', 'voiture']);
  });

  it.each(DRAWINGS.map((d) => [d.id, d] as const))('%s : au moins 4 zones, ids uniques, chemins fermés', (_, d) => {
    expect(d.zones.length).toBeGreaterThanOrEqual(4);
    expect(new Set(d.zones.map((z) => z.id)).size).toBe(d.zones.length);
    for (const z of d.zones) expect(z.d.trim()).toMatch(/^M.*Z$/);
    expect(d.name).toMatch(/^(le|la|l')/);
  });

  it('fini seulement quand toutes les zones ont une couleur', () => {
    const d = DRAWINGS[0];
    const painted: Record<string, string> = {};
    for (const z of d.zones.slice(0, -1)) painted[z.id] = 'rouge';
    expect(isComplete(d, painted)).toBe(false);
    painted[d.zones[d.zones.length - 1].id] = 'bleu';
    expect(isComplete(d, painted)).toBe(true);
  });

  it('la galerie garde les plus récentes', () => {
    let g: { d: string; c: Record<string, string> }[] = [];
    for (let i = 0; i < GALLERY_MAX + 5; i++) g = addToGallery(g, { d: 'dragon', c: { n: String(i) } });
    expect(g).toHaveLength(GALLERY_MAX);
    expect(g[g.length - 1].c.n).toBe(String(GALLERY_MAX + 4));
  });
});
