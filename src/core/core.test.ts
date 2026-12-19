import { existsSync, readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { useBackend, load, update, resetAll, readGameData, writeGameData, clearGameData } from './storage';
import { earn, pay, canPay, balance, rewardOf, priceOf, setGameSettings, adjust } from './wallet';
import { BREAK_MIN, GRACE_MIN, addPlay, checkBreak, graceOver, isExpired, parentCode, playedMs, restartSession, sessionMinutes, setParentCode, setSessionMinutes } from './playtime';
import { SkillTracker, levelOf, setLevel, UP_AFTER, DOWN_AFTER } from './progress';
import { createRng } from './rng';
import { GAMES, loadGame } from './registry';
import { ANIMALS } from '../content/animals';
import { COLORS } from '../content/colors';
import { OBJECTS, ofPlural } from '../content/objects';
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

describe('robustesse stockage, code parent et validations', () => {
  it('refuse NaN et montants négatifs sur la tirelire et les niveaux', () => {
    expect(earn(Number.NaN)).toBe(0);
    expect(balance()).toBe(0);
    expect(canPay(-5)).toBe(false);
    expect(pay(-5)).toBe(false);
    expect(adjust(Number.NaN)).toBe(0);
    setLevel('s', Number.NaN);
    expect(levelOf('s', 3)).toBe(1);
  });

  it('migre les sauvegardes corrompues et garde les cadeaux hors gameData', () => {
    const store = new Map<string, string>();
    store.set('arthur-jeux', JSON.stringify({
      version: 1,
      coins: Number.NaN,
      play: null,
      gameData: { _cadeaux: ['2026-12-02-parties-perdues'], coloriage: [1] },
    }));
    useBackend({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v), removeItem: (k) => void store.delete(k) });
    expect(load().coins).toBe(0);
    expect(load().play).toEqual({ ms: 0, lastAt: 0 });
    expect(load().gifts).toEqual(['2026-12-02-parties-perdues']);
    clearGameData();
    expect(load().gifts).toEqual(['2026-12-02-parties-perdues']);
    // readGameData renvoie une copie isolée du cache
    writeGameData('album', { list: [1] });
    const copy = readGameData<{ list: number[] }>('album', { list: [] });
    copy.list.push(99);
    expect(readGameData<{ list: number[] }>('album', { list: [] }).list).toEqual([1]);
  });

  it('code parent modifiable (4 chiffres) et checkBreak réinitialise après grande pause', () => {
    expect(parentCode()).toBe('1234');
    expect(setParentCode('12')).toBe(false);
    expect(setParentCode('4321')).toBe(true);
    expect(parentCode()).toBe('4321');
    const t0 = new Date(2026, 11, 3, 10).getTime();
    addPlay(15 * 60_000, t0);
    checkBreak(t0 + (BREAK_MIN + 5) * 60_000);
    expect(playedMs()).toBe(0);
    update((d) => { d.play.ms = 10_000; });
    restartSession(t0);
    expect(playedMs()).toBe(0);
    expect(load().play.lastAt).toBe(t0);
  });
});

describe('intégrité transverse (registre, contenu, sons, thème)', () => {
  it('chaque jeu du registre a id/icône uniques et ses métadonnées correspondent au module', async () => {
    const ids = new Set<string>();
    const icons = new Set<string>();
    for (const entry of GAMES) {
      expect(ids.has(entry.id)).toBe(false);
      ids.add(entry.id);
      expect(icons.has(entry.icon)).toBe(false);
      icons.add(entry.icon);
      const mod = await loadGame(entry.id);
      expect(mod).toBeDefined();
      expect(mod!.id).toBe(entry.id);
      expect(mod!.title).toBe(entry.title);
      expect(mod!.icon).toBe(entry.icon);
      expect(mod!.kind).toBe(entry.kind);
      expect(mod!.reward).toBe(entry.reward);
      expect(mod!.price).toBe(entry.price);
      expect(mod!.skill).toEqual(entry.skill);
    }
  });

  it('tous les cris animaux existent sur disque et toutes les couleurs existent dans theme.css', () => {
    for (const a of ANIMALS) {
      if (a.sound) expect(existsSync(`public/sounds/animals/${a.sound}.mp3`)).toBe(true);
    }
    const theme = readFileSync('src/ui/theme.css', 'utf8');
    for (const c of COLORS) {
      const m = c.css.match(/var\((--[^)]+)\)/);
      expect(m).toBeTruthy();
      expect(theme).toContain(`${m![1]}:`);
    }
  });

  it('aucun doublon de nom dans un thème et ofPlural respecte le français (yoyos, oranges, pommes)', () => {
    for (const [theme, list] of Object.entries(OBJECTS)) {
      const names = new Set(list.map((t) => t.name));
      expect(names.size, `doublon de nom dans ${theme}`).toBe(list.length);
    }
    const yoyo = OBJECTS.jouets.find((t) => t.plural === 'yoyos')!;
    const orange = OBJECTS.fruits.find((t) => t.id === 'orange')!;
    const pomme = OBJECTS.fruits.find((t) => t.id === 'pomme')!;
    expect(ofPlural(yoyo)).toBe('de yoyos');
    expect(ofPlural(orange)).toBe("d'oranges");
    expect(ofPlural(pomme)).toBe('de pommes');
  });
});
