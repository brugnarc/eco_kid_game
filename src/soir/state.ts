// État et persistance de la routine du soir d'Arthur (pur, sans DOM, testable sous Vitest).

import type { StepId } from '../mascot/soir-scenes';

export interface EveningStep {
  readonly id: StepId;
  readonly label: string;
  readonly prompt: string;
  readonly praise: string;
  readonly timed?: boolean;
}

export const STEPS: readonly EveningStep[] = [
  {
    id: 'pot',
    label: 'Pot',
    prompt: "Au pot, Arthur ! Quand tu as fini, touche le bouton vert !",
    praise: 'Bravo Arthur !',
  },
  {
    id: 'pyjama',
    label: 'Pyjama',
    prompt: 'On met son joli pyjama !',
    praise: 'Super pyjama !',
  },
  {
    id: 'dents',
    label: 'Dents',
    prompt: 'On se brosse les dents ! Frotte bien partout !',
    praise: 'Ça brille !',
  },
  {
    id: 'visage',
    label: 'Visage',
    prompt: 'On se lave bien le visage !',
    praise: 'Tout propre !',
  },
  {
    id: 'creme',
    label: 'Crème',
    prompt: 'On met un peu de crème douce sur le visage !',
    praise: 'Tout doux !',
  },
  {
    id: 'jouer',
    label: 'Jouer',
    prompt: 'Chouette ! Tu peux jouer avec tes jouets !',
    praise: 'Bravo Arthur !',
    timed: true,
  },
  {
    id: 'histoire',
    label: 'Histoire',
    prompt: "C'est l'heure de l'histoire ! Installe-toi bien !",
    praise: 'Quelle belle histoire !',
  },
  {
    id: 'dodo',
    label: 'Dodo',
    prompt: 'Au dodo, Arthur ! Appuie sur la lune pour dire bonne nuit !',
    praise: 'Bonne nuit Arthur ! Fais de beaux rêves !',
  },
] as const;

export const PLAY_STEP_INDEX = STEPS.findIndex((s) => s.timed);
export const PLAY_OPTIONS = [5, 10, 15] as const;
export const BEDTIME_OPTIONS = ['19h30', '20h', '20h30'] as const;

export const STORAGE_KEY = 'arthur-soir-v1';
export const MAX_TIMER_MS = 30 * 60_000;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface EveningState {
  /** Jour local YYYY-MM-DD : remet automatiquement la routine à zéro le lendemain. */
  day: string;
  /** Index de l'étape active (0..5), ou 6 quand tout est terminé (Bonne nuit). */
  step: number;
  /** Durée du temps de jeu en minutes (réglage parent). */
  playMinutes: number;
  /** Heure affichée au bout de la barre du soir (réglage parent). */
  bedtime: string;
  /** Couper la voix et les sons (réglage parent). */
  muted: boolean;
  /** Durée de référence du disque, ajustée avec les minutes ajoutées ou retirées. */
  timerTotalMs: number | null;
  /** Fin du chrono de jeu (epoch ms) s'il tourne, sinon null. */
  timerEndAt: number | null;
  /** Temps restant (ms) si le chrono est en pause, sinon null. */
  timerPausedMs: number | null;
  /** Vrai une fois le chrono de jeu arrivé à zéro. */
  timerDone: boolean;
}

export function localDayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function defaultState(
  day: string,
  prefs?: Partial<Pick<EveningState, 'playMinutes' | 'bedtime' | 'muted'>>,
): EveningState {
  const playMinutes = PLAY_OPTIONS.find(m => m === prefs?.playMinutes) ?? 10;
  const bedtime = BEDTIME_OPTIONS.find(b => b === prefs?.bedtime) ?? '20h';
  const muted = prefs?.muted === true;
  return {
    day,
    step: 0,
    playMinutes,
    bedtime,
    muted,
    timerTotalMs: null,
    timerEndAt: null,
    timerPausedMs: null,
    timerDone: false,
  };
}

export function loadState(storage: StorageLike | null, now = Date.now()): EveningState {
  const today = localDayKey(new Date(now));
  if (!storage) return defaultState(today);
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return defaultState(today);
    const parsed = JSON.parse(raw) as Partial<EveningState> | null;
    if (!parsed || typeof parsed !== 'object') return defaultState(today);
    const base = defaultState(today, {
      playMinutes: parsed.playMinutes,
      bedtime: parsed.bedtime,
      muted: parsed.muted,
    });
    // Nouveau jour : on conserve les réglages parent mais la routine repart au Pot.
    if (parsed.day !== today) return base;
    const step =
      typeof parsed.step === 'number' && Number.isInteger(parsed.step) && parsed.step >= 0 && parsed.step <= STEPS.length
        ? parsed.step
        : 0;
    if (step !== PLAY_STEP_INDEX) return { ...base, step };
    const playing = { ...base, step };
    if (parsed.timerDone === true) return finishPlayTimer(playing);
    const paused = parsed.timerPausedMs;
    const end = parsed.timerEndAt;
    const total = parsed.timerTotalMs;
    const reference = typeof total === 'number' && total > 0 && total <= MAX_TIMER_MS ? total : playDurationMs(base);
    // Une pause écrite avant une fermeture l'emporte sur une échéance résiduelle.
    if (typeof paused === 'number' && Number.isFinite(paused) && paused >= 0) {
      if (!paused) return finishPlayTimer(playing);
      const remaining = Math.min(paused, MAX_TIMER_MS);
      return { ...playing, timerPausedMs: remaining, timerTotalMs: Math.max(reference, remaining) };
    }
    if (typeof end !== 'number' || !Number.isSafeInteger(end) || end <= 0 || end > now + MAX_TIMER_MS) {
      return startPlayTimer(playing, now);
    }
    if (end <= now) return finishPlayTimer(playing);
    return { ...playing, timerEndAt: end, timerTotalMs: Math.max(reference, end - now) };
  } catch {
    return defaultState(today);
  }
}

export function saveState(storage: StorageLike | null, state: EveningState): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* stockage privé / plein */
  }
}

export function playDurationMs(state: EveningState): number {
  return state.playMinutes * 60_000;
}

export function timerRemainingMs(state: EveningState, now = Date.now(), fullMs = playDurationMs(state)): number {
  if (state.step !== PLAY_STEP_INDEX) return 0;
  if (state.timerDone) return 0;
  if (state.timerPausedMs !== null) return Math.max(0, state.timerPausedMs);
  if (state.timerEndAt !== null) return Math.max(0, state.timerEndAt - now);
  return fullMs;
}

export function isTimerFinished(state: EveningState, now = Date.now(), fullMs = playDurationMs(state)): boolean {
  if (state.step !== PLAY_STEP_INDEX) return false;
  return state.timerDone || timerRemainingMs(state, now, fullMs) <= 0;
}

export function isTimerPaused(state: EveningState): boolean {
  return state.step === PLAY_STEP_INDEX && !state.timerDone && state.timerPausedMs !== null;
}

export function startPlayTimer(state: EveningState, now: number, durationMs = playDurationMs(state)): EveningState {
  if (state.step !== PLAY_STEP_INDEX) return state;
  const safeMs = Number.isFinite(durationMs)
    ? Math.max(1000, Math.min(Math.round(durationMs), MAX_TIMER_MS))
    : playDurationMs(state);
  return {
    ...state,
    timerTotalMs: safeMs,
    timerEndAt: now + safeMs,
    timerPausedMs: null,
    timerDone: false,
  };
}

export function pausePlayTimer(state: EveningState, now: number): EveningState {
  if (state.step !== PLAY_STEP_INDEX || state.timerDone || state.timerPausedMs !== null) return state;
  const rem = timerRemainingMs(state, now);
  if (rem <= 0) return finishPlayTimer(state);
  return {
    ...state,
    timerEndAt: null,
    timerPausedMs: rem,
    timerDone: false,
  };
}

export function resumePlayTimer(state: EveningState, now: number): EveningState {
  if (state.step !== PLAY_STEP_INDEX || state.timerDone || state.timerPausedMs === null) return state;
  return {
    ...state,
    timerEndAt: now + state.timerPausedMs,
    timerPausedMs: null,
    timerDone: false,
  };
}

export function adjustPlayTimer(state: EveningState, deltaMs: number, now: number, fullMs = playDurationMs(state)): EveningState {
  if (state.step !== PLAY_STEP_INDEX) return state;
  if (!Number.isFinite(deltaMs)) return state;
  const cur = timerRemainingMs(state, now, fullMs);
  const next = Math.max(0, Math.min(cur + deltaMs, MAX_TIMER_MS));
  if (next <= 0) return finishPlayTimer(state);
  const elapsed = state.timerDone ? 0 : Math.max(0, (state.timerTotalMs ?? fullMs) - cur);
  const timerTotalMs = Math.min(MAX_TIMER_MS, elapsed + next);
  if (state.timerPausedMs !== null) {
    return { ...state, timerTotalMs, timerPausedMs: next, timerEndAt: null, timerDone: false };
  }
  return { ...state, timerTotalMs, timerEndAt: now + next, timerPausedMs: null, timerDone: false };
}

export function finishPlayTimer(state: EveningState): EveningState {
  if (state.step !== PLAY_STEP_INDEX) return state;
  return {
    ...state,
    timerTotalMs: null,
    timerEndAt: null,
    timerPausedMs: null,
    timerDone: true,
  };
}

export function completeCurrentStep(state: EveningState, now = Date.now(), playMs = playDurationMs(state)): EveningState {
  if (state.step >= STEPS.length) return state;
  const nextStep = state.step + 1;
  const next: EveningState = {
    ...state,
    day: localDayKey(new Date(now)),
    step: nextStep,
    timerTotalMs: null,
    timerEndAt: null,
    timerPausedMs: null,
    timerDone: false,
  };
  return nextStep === PLAY_STEP_INDEX ? startPlayTimer(next, now, playMs) : next;
}

export function stepBack(state: EveningState, now = Date.now()): EveningState {
  if (state.step <= 0) return state;
  const prevStep = state.step - 1;
  const next: EveningState = {
    ...state,
    day: localDayKey(new Date(now)),
    step: prevStep,
    timerTotalMs: null,
    timerEndAt: null,
    timerPausedMs: null,
    timerDone: false,
  };
  // Annuler la coche de Jouer ne doit pas imposer une deuxième séance de jeu.
  return prevStep === PLAY_STEP_INDEX ? finishPlayTimer(next) : next;
}

export function changePlayMinutes(state: EveningState, minutes: typeof PLAY_OPTIONS[number], now: number): EveningState {
  if (minutes === state.playMinutes) return state;
  const next = { ...state, playMinutes: minutes };
  if (state.step !== PLAY_STEP_INDEX || isTimerFinished(state, now)) return next;
  const restarted = startPlayTimer(next, now);
  return isTimerPaused(state) ? pausePlayTimer(restarted, now) : restarted;
}

export function resetEvening(state: EveningState, now = Date.now()): EveningState {
  return defaultState(localDayKey(new Date(now)), {
    playMinutes: state.playMinutes,
    bedtime: state.bedtime,
    muted: state.muted,
  });
}

/** Avancement de la barre du haut (0 à 1) : suit les étapes validées et glisse doucement pendant le chrono. */
export function progressFraction(state: EveningState, now = Date.now(), fullMs = playDurationMs(state)): number {
  if (state.step >= STEPS.length) return 1;
  let done = state.step;
  if (state.step === PLAY_STEP_INDEX && fullMs > 0) {
    const rem = timerRemainingMs(state, now, fullMs);
    done += Math.max(0, Math.min(1, 1 - rem / (state.timerTotalMs ?? fullMs)));
  }
  return Math.max(0, Math.min(1, done / STEPS.length));
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}
