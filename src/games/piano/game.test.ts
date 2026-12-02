import { describe, expect, it } from 'vitest';
import { KEYS, keyAnimals } from './game';

describe('piano — touches', () => {
  it('6 à 8 touches, chacune un animal distinct qui a un vrai cri', () => {
    expect(KEYS.length).toBeGreaterThanOrEqual(6);
    expect(KEYS.length).toBeLessThanOrEqual(8);
    const animals = keyAnimals();
    expect(animals.every((a) => a && a.sound)).toBe(true);
    expect(new Set(animals.map((a) => a.id)).size).toBe(KEYS.length);
  });
  it('une couleur différente par touche, toujours une variable du thème', () => {
    expect(new Set(KEYS.map((k) => k.color)).size).toBe(KEYS.length);
    expect(KEYS.every((k) => /^var\(--[a-z0-9-]+\)$/.test(k.color))).toBe(true);
  });
});
