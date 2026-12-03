import { beforeEach, describe, expect, it } from 'vitest';
import { useBackend, load, resetAll, readGameData, writeGameData, clearGameData } from './storage';
import { earn, pay, balance, rewardOf, priceOf, setGameSettings, adjust } from './wallet';
import { BREAK_MIN, GRACE_MIN, addPlay, graceOver, isExpired, playedMs, restartSession, sessionMinutes, setSessionMinutes } from './playtime';
import { SkillTracker, levelOf, UP_AFTER, DOWN_AFTER } from './progress';
import { createRng } from './rng';
import { pickCelebration, type Celebration } from '../mascot/celebrations/index';

beforeEach(() => {
  useBackend();
  resetAll();
});

describe('temps de jeu', () => {
  const MIN = 60_000;
  const t0 = new Date(2026, 11, 3, 10).getTime();

  it('30 min par défaut ; une fois écoulé, ni la pause ni le lendemain ne rouvrent, le code oui', () => {
    expect(sessionMinutes()).toBe(30);
    addPlay(29 * MIN, t0);
    expect(isExpired()).toBe(false);
    addPlay(MIN, t0 + MIN);
    expect(isExpired()).toBe(true);
    addPlay(0, t0 + 24 * 60 * MIN);
    expect(isExpired()).toBe(true);
    restartSession();
    expect(isExpired()).toBe(false);
  });

  it('une vraie pause avant la fin ouvre une nouvelle session ; 0 = sans limite', () => {
    addPlay(20 * MIN, t0);
    addPlay(MIN, t0 + (BREAK_MIN + 1) * MIN);
    expect(playedMs()).toBe(MIN);
    setSessionMinutes(0);
    addPlay(500 * MIN, t0 + (BREAK_MIN + 2) * MIN);
    expect(isExpired()).toBe(false);
  });

  it('la partie en cours a un délai pour finir, compté depuis son début', () => {
    addPlay(30 * MIN, t0);
    expect(graceOver(28 * MIN)).toBe(false);
    addPlay(GRACE_MIN * MIN, t0 + MIN);
    expect(graceOver(28 * MIN)).toBe(true);
    expect(graceOver(32 * MIN)).toBe(false); // jeu payé juste avant la fin : lancé plus tard
  });
});

describe('tirelire', () => {
  it('gagne, paie, refuse de payer à découvert', () => {
    expect(earn(2)).toBe(2);
    expect(balance()).toBe(2);
    expect(pay(1)).toBe(true);
    expect(pay(5)).toBe(false);
    expect(balance()).toBe(1);
  });

  it('ne limite pas les gains du jour', () => {
    const d1 = new Date(2026, 11, 2, 10);
    for (let i = 0; i < 20; i++) expect(earn(2, d1)).toBe(2);
    expect(balance()).toBe(40);
  });

  it('les réglages parent priment sur les défauts', () => {
    expect(rewardOf('x')).toBe(2);
    expect(priceOf('x')).toBe(1);
    expect(rewardOf('x', 3)).toBe(3);
    setGameSettings('x', { reward: 4, price: 2 });
    expect(rewardOf('x', 3)).toBe(4);
    expect(priceOf('x', 1)).toBe(2);
    expect(adjust(-10)).toBe(0);
  });

  it('sauvegarde dans une seule clé versionnée', () => {
    const store = new Map<string, string>();
    useBackend({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v), removeItem: (k) => void store.delete(k) });
    earn(2);
    expect([...store.keys()]).toEqual(['arthur-jeux']);
    expect(JSON.parse(store.get('arthur-jeux')!).version).toBe(1);
    useBackend({ getItem: (k) => store.get(k) ?? null, setItem: () => undefined, removeItem: () => undefined });
    expect(load().coins).toBe(2);
  });
});

describe('données des jeux', () => {
  it('la remise à zéro garde les galeries ; leur effacement est à part', () => {
    writeGameData('coloriage', [{ id: 1 }]);
    earn(3);
    resetAll();
    expect(balance()).toBe(0);
    expect(readGameData('coloriage', [])).toEqual([{ id: 1 }]);
    clearGameData();
    expect(readGameData('coloriage', 'vide')).toBe('vide');
  });
});

describe('progrès', () => {
  it(`monte après ${UP_AFTER} réussites d'affilée, pas au-delà du max`, () => {
    const t = new SkillTracker('s', 2);
    for (let i = 0; i < UP_AFTER - 1; i++) t.success();
    expect(t.level).toBe(1);
    t.success();
    expect(t.level).toBe(2);
    for (let i = 0; i < UP_AFTER * 2; i++) t.success();
    expect(levelOf('s', 2)).toBe(2);
  });

  it(`une erreur casse la série ; ${DOWN_AFTER} erreurs dans une partie font descendre`, () => {
    const t = new SkillTracker('s', 3);
    for (let i = 0; i < UP_AFTER; i++) t.success();
    expect(t.level).toBe(2);
    t.success();
    t.error('4');
    for (let i = 0; i < UP_AFTER - 1; i++) t.success();
    expect(t.level).toBe(2);
    t.error();
    t.error();
    expect(t.level).toBe(1);
    expect(load().skills.s.items['4']).toEqual({ ok: 0, err: 1 });
    // une nouvelle partie repart à zéro erreur
    const t2 = new SkillTracker('s', 3);
    t2.error();
    t2.error();
    expect(t2.level).toBe(1);
  });
});

describe('hasard et fête', () => {
  it('le hasard à graine est reproductible', () => {
    const a = createRng(7);
    const b = createRng(7);
    expect([a.next(), a.int(1, 9), a.pick([1, 2, 3])]).toEqual([b.next(), b.int(1, 9), b.pick([1, 2, 3])]);
  });

  it('le tirage des numéros ne répète jamais le précédent', () => {
    const list = ['a', 'b', 'c'].map((id) => ({ id, title: id, run: async () => undefined }) as Celebration);
    const rng = createRng(1);
    let prev: string | null = null;
    for (let i = 0; i < 100; i++) {
      const c = pickCelebration(rng, prev, list);
      expect(c.id).not.toBe(prev);
      prev = c.id;
    }
  });
});
