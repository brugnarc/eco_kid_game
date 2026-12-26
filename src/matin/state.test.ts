import { describe, expect, it } from 'vitest';
import {
  MORNING_STEPS,
  STORAGE_KEY,
  completeCurrentStep,
  defaultState,
  loadState,
  localDayKey,
  progressFraction,
  resetMorning,
  saveState,
  stepBack,
  type StorageLike,
} from './state';

function memStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
  };
}

describe('routine du matin — état et persistance', () => {
  it('enchaîne les 5 étapes du matin jusqu’à la fin', () => {
    const t0 = new Date(2026, 11, 26, 7, 45).getTime();
    let st = defaultState(localDayKey(new Date(t0)));
    expect(MORNING_STEPS.map((s) => s.id)).toEqual(['pot', 'habiller', 'debarbouiller', 'nez', 'vitamine']);
    expect(st.step).toBe(0);
    expect(progressFraction(st)).toBe(0);

    for (let i = 1; i <= 5; i++) {
      st = completeCurrentStep(st, t0);
      expect(st.step).toBe(i);
      expect(progressFraction(st)).toBeCloseTo(i / 5, 5);
    }

    // Rester borné à la fin
    expect(completeCurrentStep(st, t0)).toEqual(st);
  });

  it('persiste le matin même et repart à zéro le lendemain en gardant le son', () => {
    const store = memStorage();
    const morning = new Date(2026, 11, 26, 8, 5).getTime();
    let st = defaultState(localDayKey(new Date(morning)), { muted: true });
    st = completeCurrentStep(completeCurrentStep(st, morning), morning); // step 2
    saveState(store, st);

    const sameDay = loadState(store, morning + 60_000);
    expect(sameDay.step).toBe(2);
    expect(sameDay.muted).toBe(true);

    const nextDay = new Date(2026, 11, 27, 7, 30).getTime();
    const fresh = loadState(store, nextDay);
    expect(fresh.step).toBe(0);
    expect(fresh.muted).toBe(true);
  });

  it('permet aux parents de reculer ou de recommencer sans perdre le réglage son', () => {
    const t0 = new Date(2026, 11, 26, 8, 0).getTime();
    let st = defaultState(localDayKey(new Date(t0)), { muted: true });
    expect(stepBack(st, t0)).toEqual(st);
    st = completeCurrentStep(completeCurrentStep(st, t0), t0);
    st = stepBack(st, t0);
    expect(st.step).toBe(1);
    st = resetMorning(st, t0);
    expect(st.step).toBe(0);
    expect(st.muted).toBe(true);
  });

  it('tolère une sauvegarde corrompue ou un stockage indisponible', () => {
    const now = new Date(2026, 11, 26, 8, 0).getTime();
    const base = defaultState(localDayKey(new Date(now)));
    const store = memStorage();
    store.setItem(STORAGE_KEY, JSON.stringify({ day: base.day, step: 99, muted: 'oui' }));
    expect(loadState(store, now)).toEqual(base);

    store.setItem(STORAGE_KEY, '{invalide');
    expect(loadState(store, now)).toEqual(base);

    const fail = (): never => {
      throw new Error('indisponible');
    };
    expect(loadState({ getItem: fail, setItem: fail }, now)).toEqual(base);
    expect(loadState(null, now)).toEqual(base);
    expect(() => saveState({ getItem: fail, setItem: fail }, base)).not.toThrow();
  });
});
