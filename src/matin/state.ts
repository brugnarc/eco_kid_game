// État et persistance de la routine du matin d'Arthur (pur, sans DOM, testable sous Vitest).

import type { MorningStepId } from '../mascot/matin-scenes';

export interface MorningStep {
  readonly id: MorningStepId;
  readonly label: string;
  readonly prompt: string;
  readonly praise: string;
}

export const MORNING_STEPS: readonly MorningStep[] = [
  {
    id: 'pot',
    label: 'Pot',
    prompt: 'Bonjour Arthur ! Au pot ! Quand tu as fini, touche le bouton vert !',
    praise: 'Bravo Arthur !',
  },
  {
    id: 'habiller',
    label: 'Habiller',
    prompt: "On s'habille, Arthur ! Mets tes beaux habits !",
    praise: 'Tu es tout beau !',
  },
  {
    id: 'debarbouiller',
    label: 'Visage',
    prompt: "On se débarbouille bien le visage avec de l'eau fraîche !",
    praise: 'Tout propre !',
  },
  {
    id: 'nez',
    label: 'Nez',
    prompt: 'On nettoie le petit nez avec Papa Dragon ! Tout doux avec la pipette !',
    praise: 'Quel courage, Arthur ! Bravo !',
  },
  {
    id: 'vitamine',
    label: 'Vitamine',
    prompt: "C'est l'heure de la vitamine D ! Ouvre grand la bouche pour la goutte de soleil !",
    praise: 'Bravo Arthur ! Bonne journée !',
  },
] as const;

export const STORAGE_KEY = 'arthur-matin-v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface MorningState {
  /** Jour local YYYY-MM-DD : remet automatiquement la routine à zéro le lendemain. */
  day: string;
  /** Index de l'étape active (0..4), ou 5 quand tout est terminé (Bonne journée). */
  step: number;
  /** Couper la voix et les sons (réglage parent). */
  muted: boolean;
}

export function localDayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function defaultState(day: string, prefs?: Partial<Pick<MorningState, 'muted'>>): MorningState {
  return {
    day,
    step: 0,
    muted: prefs?.muted === true,
  };
}

export function loadState(storage: StorageLike | null, now = Date.now()): MorningState {
  const today = localDayKey(new Date(now));
  if (!storage) return defaultState(today);
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return defaultState(today);
    const parsed = JSON.parse(raw) as Partial<MorningState> | null;
    if (!parsed || typeof parsed !== 'object') return defaultState(today);
    const base = defaultState(today, { muted: parsed.muted });
    // Nouveau jour : on conserve le réglage du son mais la routine repart au Pot.
    if (parsed.day !== today) return base;
    const step =
      typeof parsed.step === 'number' &&
      Number.isInteger(parsed.step) &&
      parsed.step >= 0 &&
      parsed.step <= MORNING_STEPS.length
        ? parsed.step
        : 0;
    return { ...base, step };
  } catch {
    return defaultState(today);
  }
}

export function saveState(storage: StorageLike | null, state: MorningState): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* stockage privé / plein */
  }
}

export function completeCurrentStep(state: MorningState, now = Date.now()): MorningState {
  if (state.step >= MORNING_STEPS.length) return state;
  return {
    ...state,
    day: localDayKey(new Date(now)),
    step: state.step + 1,
  };
}

export function stepBack(state: MorningState, now = Date.now()): MorningState {
  if (state.step <= 0) return state;
  return {
    ...state,
    day: localDayKey(new Date(now)),
    step: state.step - 1,
  };
}

export function resetMorning(state: MorningState, now = Date.now()): MorningState {
  return defaultState(localDayKey(new Date(now)), { muted: state.muted });
}

/** Avancement de la barre du haut (0 à 1). */
export function progressFraction(state: MorningState): number {
  return Math.max(0, Math.min(1, state.step / MORNING_STEPS.length));
}
