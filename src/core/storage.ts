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
    games: Record<string, GameSettings>;
  };
  skills: Record<string, SkillState>;
}

export function defaultData(): SaveData {
  return {
    version: STORAGE_VERSION,
    coins: 0,
    day: '',
    earnedToday: 0,
    settings: { dailyCap: 10, defaultReward: 2, defaultPrice: 1, games: {} },
    skills: {},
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

/** Remise à zéro complète (zone parent). */
export function resetAll(): SaveData {
  cache = defaultData();
  save();
  return cache;
}
