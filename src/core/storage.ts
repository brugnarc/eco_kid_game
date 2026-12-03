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
    games: Record<string, GameSettings>;
  };
  /** Session en cours : temps joué et dernier moment joué. */
  play: { ms: number; lastAt: number };
  skills: Record<string, SkillState>;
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
    settings: { dailyCap: 10, defaultReward: 2, defaultPrice: 1, sessionMinutes: 30, childName: 'Arthur', games: {} },
    play: { ms: 0, lastAt: 0 },
    skills: {},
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

function browserBackend(): KeyValue {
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

/** Fusionne une sauvegarde lue avec les valeurs par défaut (champs manquants). */
function migrate(raw: unknown): SaveData {
  const d = defaultData();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Partial<SaveData>;
  if (r.version !== STORAGE_VERSION) return d; // phase de dev : pas de rétro-compatibilité
  return {
    ...d,
    ...r,
    settings: { ...d.settings, ...(r.settings ?? {}), games: { ...(r.settings?.games ?? {}) } },
    skills: { ...(r.skills ?? {}) },
    gameData: { ...(r.gameData ?? {}) },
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

/** Les données gardées par un jeu (`fallback` si rien encore). */
export function readGameData<T>(gameId: string, fallback: T): T {
  const v = load().gameData[gameId];
  return v === undefined || v === null ? fallback : (v as T);
}

/** Remplace les données gardées par un jeu (une valeur JSON). */
export function writeGameData<T>(gameId: string, value: T): void {
  update((d) => {
    d.gameData[gameId] = value;
  });
}

/** Efface les galeries et albums de tous les jeux (zone parent, à part). */
export function clearGameData(): void {
  update((d) => {
    d.gameData = {};
  });
}

/** Remise à zéro (zone parent) : pièces, réglages, progrès. Les galeries des jeux restent. */
export function resetAll(): SaveData {
  const kept = load().gameData;
  cache = defaultData();
  cache.gameData = kept;
  save();
  return cache;
}
