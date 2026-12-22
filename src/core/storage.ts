// Le SEUL fichier qui parle à localStorage. Une clé, versionnée.
// Sans localStorage (navigation privée, tests), tout marche en mémoire.

export const STORAGE_KEY = 'arthur-jeux';
export const STORAGE_VERSION = 1;

export interface GameSettings {
  reward?: number;
  price?: number;
  hidden?: boolean;
}

export interface SkillState {
  level: number;
  streak: number;
  /** Réussites / erreurs par élément (ex. le chiffre « 4 »), pour la zone parent. */
  items: Record<string, { ok: number; err: number }>;
}

export interface SaveData {
  version: number;
  coins: number;
  /** Jour (AAAA-MM-JJ) du compteur `earnedToday`. */
  day: string;
  earnedToday: number;
  settings: {
    dailyCap: number;
    defaultReward: number;
    defaultPrice: number;
    /** Temps de jeu par session, en minutes (0 = sans limite). Voir core/playtime.ts. */
    sessionMinutes: number;
    /** Prénom de l'enfant. Voir core/child.ts. */
    childName: string;
    /** Code à 4 chiffres de la zone parent / déverrouillage pause. */
    parentCode: string;
    games: Record<string, GameSettings>;
  };
  /** Session en cours : temps joué et dernier moment joué. */
  play: { ms: number; lastAt: number };
  skills: Record<string, SkillState>;
  /** Cadeaux ponctuels déjà crédités (hors `gameData` pour survivre à l'effacement des galeries). */
  gifts: string[];
  /**
   * Ce qu'un jeu garde d'une partie à l'autre (galerie, album), par id de jeu. Lu et écrit
   * par `ctx.store` ; la remise à zéro de la zone parent le garde (effacement à part).
   */
  gameData: Record<string, unknown>;
}

export function defaultData(): SaveData {
  return {
    version: STORAGE_VERSION,
    coins: 0,
    day: '',
    earnedToday: 0,
    settings: { dailyCap: 10, defaultReward: 2, defaultPrice: 1, sessionMinutes: 30, childName: 'Arthur', parentCode: '1234', games: {} },
    play: { ms: 0, lastAt: 0 },
    skills: {},
    gifts: [],
    gameData: {},
  };
}

export interface KeyValue {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

function memoryBackend(): KeyValue {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
}

export function browserBackend(): KeyValue {
  try {
    const ls = globalThis.localStorage;
    const probe = '__probe__';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return ls;
  } catch {
    return memoryBackend();
  }
}

let backend: KeyValue | null = null;
let cache: SaveData | null = null;

/** Pour les tests : remplace le stockage (une Map en mémoire par défaut). */
export function useBackend(b: KeyValue = memoryBackend()): void {
  backend = b;
  cache = null;
}

function kv(): KeyValue {
  if (!backend) backend = browserBackend();
  return backend;
}

function finite(n: unknown, fallback: number, min = -Infinity): number {
  return typeof n === 'number' && Number.isFinite(n) ? Math.max(min, n) : fallback;
}

/** Fusionne une sauvegarde lue avec les valeurs par défaut (champs manquants ou corrompus). */
function migrate(raw: unknown): SaveData {
  const d = defaultData();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Partial<SaveData>;
  if (r.version !== STORAGE_VERSION) return d;
  const rs = r.settings && typeof r.settings === 'object' ? r.settings : undefined;
  const rp = r.play && typeof r.play === 'object' ? r.play : undefined;
  const rawGameData = r.gameData && typeof r.gameData === 'object' ? { ...r.gameData } : {};
  // Migration douce : sortir `_cadeaux` de `gameData` vers `gifts` pour survivre à clearGameData().
  const legacyGifts = Array.isArray(rawGameData._cadeaux)
    ? rawGameData._cadeaux.filter((x): x is string => typeof x === 'string')
    : [];
  delete rawGameData._cadeaux;
  const savedGifts = Array.isArray(r.gifts) ? r.gifts.filter((x): x is string => typeof x === 'string') : [];
  const gifts = Array.from(new Set([...savedGifts, ...legacyGifts]));
  const rawCode = typeof rs?.parentCode === 'string' && /^\d{4}$/.test(rs.parentCode) ? rs.parentCode : d.settings.parentCode;
  return {
    ...d,
    coins: finite(r.coins, d.coins, 0),
    day: typeof r.day === 'string' ? r.day : d.day,
    earnedToday: finite(r.earnedToday, d.earnedToday, 0),
    settings: {
      ...d.settings,
      ...(rs ?? {}),
      dailyCap: finite(rs?.dailyCap, d.settings.dailyCap, 0),
      defaultReward: finite(rs?.defaultReward, d.settings.defaultReward, 0),
      defaultPrice: finite(rs?.defaultPrice, d.settings.defaultPrice, 0),
      sessionMinutes: finite(rs?.sessionMinutes, d.settings.sessionMinutes, 0),
      childName: typeof rs?.childName === 'string' && rs.childName.trim() ? rs.childName : d.settings.childName,
      parentCode: rawCode,
      games: rs?.games && typeof rs.games === 'object' ? { ...rs.games } : {},
    },
    play: {
      ms: finite(rp?.ms, d.play.ms, 0),
      lastAt: finite(rp?.lastAt, d.play.lastAt, 0),
    },
    skills: r.skills && typeof r.skills === 'object' ? { ...r.skills } : {},
    gifts,
    gameData: rawGameData,
  };
}

export function load(): SaveData {
  if (cache) return cache;
  let raw: unknown = null;
  try {
    const s = kv().getItem(STORAGE_KEY);
    raw = s ? JSON.parse(s) : null;
  } catch {
    raw = null;
  }
  cache = migrate(raw);
  return cache;
}

export function save(): void {
  if (!cache) return;
  try {
    kv().setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    /* stockage plein ou refusé : on garde l'état en mémoire */
  }
}

/** Modifie les données et sauvegarde. */
export function update(fn: (d: SaveData) => void): SaveData {
  const d = load();
  fn(d);
  save();
  return d;
}

function cloneJson<T>(v: T): T {
  try {
    return typeof structuredClone === 'function' ? structuredClone(v) : (JSON.parse(JSON.stringify(v)) as T);
  } catch {
    return v;
  }
}

/** Les données gardées par un jeu (`fallback` si rien encore). Renvoie une copie isolée du cache. */
export function readGameData<T>(gameId: string, fallback: T): T {
  const v = load().gameData[gameId];
  return v === undefined || v === null ? cloneJson(fallback) : cloneJson(v as T);
}

/** Remplace les données gardées par un jeu (une valeur JSON). */
export function writeGameData<T>(gameId: string, value: T): void {
  update((d) => {
    d.gameData[gameId] = cloneJson(value);
  });
}

/** Efface les galeries et albums de tous les jeux (zone parent, à part). */
export function clearGameData(): void {
  update((d) => {
    d.gameData = {};
  });
}

/** Remise à zéro (zone parent) : pièces, réglages, progrès. Les galeries et cadeaux reçus restent. */
export function resetAll(): SaveData {
  const prev = load();
  const kept = prev.gameData;
  const keptGifts = prev.gifts;
  cache = defaultData();
  cache.gameData = kept;
  cache.gifts = keptGifts;
  save();
  return cache;
}
