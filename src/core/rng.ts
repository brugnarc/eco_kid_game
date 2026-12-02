// Hasard à graine (mulberry32) : mêmes manches pour une même graine, donc tests reproductibles.

export interface Rng {
  /** Nombre dans [0, 1[. */
  next(): number;
  /** Entier dans [min, max] (bornes incluses). */
  int(min: number, max: number): number;
  pick<T>(list: readonly T[]): T;
  shuffle<T>(list: readonly T[]): T[];
  /** `n` éléments distincts tirés de `list`. */
  sample<T>(list: readonly T[], n: number): T[];
}

export function createRng(seed: number = Date.now()): Rng {
  let a = seed >>> 0;
  const next = (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number): number => min + Math.floor(next() * (max - min + 1));
  const shuffle = <T>(list: readonly T[]): T[] => {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return {
    next,
    int,
    pick: (list) => list[Math.floor(next() * list.length)],
    shuffle,
    sample: (list, n) => shuffle(list).slice(0, n),
  };
}
