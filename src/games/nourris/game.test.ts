import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { doneOf, Feeding, LEVELS, makeRound, promptOf, SCENES, tooManyOf, TRAY_MAX, type FeedRound } from './logic';

describe('nourris — manches', () => {
  it.each(LEVELS.map((l, i) => [i + 1, l] as const))('niveau %i : nombre dans la plage, plateau assez grand', (level, { min, max }) => {
    const rng = createRng(level * 7);
    let prev: FeedRound | undefined;
    const seen = new Set<number>();
    for (let i = 0; i < 300; i++) {
      const r = makeRound(level, rng, prev);
      expect(r.target).toBeGreaterThanOrEqual(min);
      expect(r.target).toBeLessThanOrEqual(max);
      // la bonne quantité est toujours sur le plateau, avec au moins un de trop possible
      expect(r.tray).toBeGreaterThan(r.target);
      expect(r.tray).toBeLessThanOrEqual(TRAY_MAX);
      if (prev) {
        expect(r.scene.id).not.toBe(prev.scene.id);
        expect(r.target).not.toBe(prev.target);
      }
      seen.add(r.target);
      prev = r;
    }
    expect(seen.size).toBe(max - min + 1);
  });

  it('les phrases', () => {
    const girafe = SCENES.find((s) => s.id === 'girafe')!;
    const gateau = SCENES.find((s) => s.id === 'gateau')!;
    const chat = SCENES.find((s) => s.id === 'chat')!;
    expect(promptOf({ scene: girafe, target: 3, tray: 5 })).toBe('La girafe veut 3 pommes !');
    expect(promptOf({ scene: girafe, target: 1, tray: 3 })).toBe('La girafe veut une pomme !');
    expect(promptOf({ scene: chat, target: 1, tray: 3 })).toBe('Le chat veut un poisson !');
    expect(promptOf({ scene: gateau, target: 4, tray: 6 })).toBe('Le gâteau veut 4 bougies !');
    expect(tooManyOf({ scene: girafe, target: 3, tray: 5 })).toBe("Oh ! J'en voulais 3 !");
    expect(doneOf({ scene: girafe, target: 3, tray: 5 })).toBe('Trois pommes ! Miam miam !');
    expect(doneOf({ scene: gateau, target: 2, tray: 5 })).toBe('Deux bougies ! Joyeux anniversaire !');
  });
});

describe('nourris — le compte', () => {
  it('compte jusqu\'au bon nombre', () => {
    const f = new Feeding(3);
    expect([f.give(), f.give(), f.give()]).toEqual(['count', 'count', 'full']);
    expect(f.close()).toBe(true);
    expect(f.give()).toBe('refused');
  });

  it('un de trop : il le rend, jamais deux, et la manche reste gagnée', () => {
    const f = new Feeding(2);
    f.give();
    f.give();
    expect(f.give()).toBe('extra');
    expect(f.give()).toBe('refused');
    expect(f.given).toBe(2);
    expect(f.close()).toBe(false); // compté comme une erreur pour le niveau, invisible pour l'enfant
  });
});
