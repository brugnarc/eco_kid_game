import { describe, expect, it } from 'vitest';
import { makeDeck, PAIRS } from './game';
import { createRng } from '../../core/rng';

describe('memory — paquet', () => {
  it.each(PAIRS)('%i paires : chaque animal deux fois, tous avec un cri', (pairs) => {
    const deck = makeDeck(pairs, createRng(pairs).shuffle);
    expect(deck).toHaveLength(pairs * 2);
    const counts = new Map<string, number>();
    for (const a of deck) counts.set(a.id, (counts.get(a.id) ?? 0) + 1);
    expect(counts.size).toBe(pairs);
    for (const n of counts.values()) expect(n).toBe(2);
    expect(deck.every((a) => a.sound)).toBe(true);
  });
});
