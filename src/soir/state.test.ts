import { describe, expect, it } from 'vitest';
import {
  MAX_TIMER_MS,
  PLAY_STEP_INDEX,
  STORAGE_KEY,
  startPlayTimer,
  changePlayMinutes,
  STEPS,
  adjustPlayTimer,
  completeCurrentStep,
  defaultState,
  finishPlayTimer,
  formatCountdown,
  isTimerFinished,
  isTimerPaused,
  loadState,
  localDayKey,
  pausePlayTimer,
  progressFraction,
  resetEvening,
  resumePlayTimer,
  saveState,
  stepBack,
  timerRemainingMs,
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

describe('routine du soir — état, chrono et persistance', () => {
  it('enchaîne les 8 étapes et démarre le chrono sur Jouer', () => {
    const t0 = new Date(2026, 11, 22, 19, 15).getTime();
    let st = defaultState(localDayKey(new Date(t0)));
    expect(STEPS.map((s) => s.id)).toEqual(['pot', 'pyjama', 'dents', 'visage', 'creme', 'jouer', 'histoire', 'dodo']);
    expect(st.step).toBe(0);

    st = completeCurrentStep(st, t0); // pot -> pyjama
    expect(st.step).toBe(1);
    st = completeCurrentStep(st, t0); // pyjama -> dents
    expect(st.step).toBe(2);
    st = completeCurrentStep(st, t0); // dents -> visage
    expect(st.step).toBe(3);
    st = completeCurrentStep(st, t0); // visage -> creme
    expect(st.step).toBe(4);
    st = completeCurrentStep(st, t0); // creme -> jouer
    expect(st.step).toBe(PLAY_STEP_INDEX);
    expect(st.timerEndAt).toBe(t0 + 10 * 60_000);
    expect(timerRemainingMs(st, t0)).toBe(10 * 60_000);
    expect(isTimerFinished(st, t0)).toBe(false);

    // À mi-chemin du chrono, la barre du haut progresse dans la tranche Jouer.
    expect(progressFraction(st, t0 + 5 * 60_000)).toBeCloseTo(5.5 / 8, 4);

    // Fin du chrono
    expect(isTimerFinished(st, t0 + 10 * 60_000)).toBe(true);
    st = completeCurrentStep(st, t0 + 10 * 60_000); // jouer -> histoire
    expect(st.step).toBe(6);
    expect(st.timerEndAt).toBeNull();

    st = completeCurrentStep(st, t0 + 15 * 60_000); // histoire -> dodo
    expect(st.step).toBe(7);
    st = completeCurrentStep(st, t0 + 20 * 60_000); // dodo -> terminé
    expect(st.step).toBe(8);
    expect(progressFraction(st, t0 + 20 * 60_000)).toBe(1);
  });

  it('gère pause, reprise, ajustement +/-1 min et fin anticipée du chrono', () => {
    const t0 = new Date(2026, 11, 22, 19, 30).getTime();
    let st = defaultState(localDayKey(new Date(t0)), { playMinutes: 10 });
    for (let i = 0; i < PLAY_STEP_INDEX; i++) st = completeCurrentStep(st, t0);

    // Pause après 2 minutes
    st = pausePlayTimer(st, t0 + 2 * 60_000);
    expect(isTimerPaused(st)).toBe(true);
    expect(timerRemainingMs(st, t0 + 5 * 60_000)).toBe(8 * 60_000);

    // +1 min en pause
    st = adjustPlayTimer(st, 60_000, t0 + 5 * 60_000);
    expect(timerRemainingMs(st, t0 + 5 * 60_000)).toBe(9 * 60_000);

    // Reprise
    st = resumePlayTimer(st, t0 + 5 * 60_000);
    expect(isTimerPaused(st)).toBe(false);
    expect(timerRemainingMs(st, t0 + 6 * 60_000)).toBe(8 * 60_000);

    // Finir le chrono manuellement
    st = finishPlayTimer(st);
    expect(isTimerFinished(st, t0 + 6 * 60_000)).toBe(true);
    expect(formatCountdown(timerRemainingMs(st, t0 + 6 * 60_000))).toBe('00:00');
  });

  it('persiste le soir même et repart à zéro le lendemain en gardant les réglages parent', () => {
    const store = memStorage();
    const evening = new Date(2026, 11, 22, 19, 40).getTime();
    let st = defaultState(localDayKey(new Date(evening)), { playMinutes: 15, bedtime: '20h30', muted: true });
    st = completeCurrentStep(st, evening); // step 1
    saveState(store, st);

    // Rechargement le même soir : étape et réglages conservés
    const sameDay = loadState(store, evening + 30_000);
    expect(sameDay.step).toBe(1);
    expect(sameDay.playMinutes).toBe(15);
    expect(sameDay.bedtime).toBe('20h30');
    expect(sameDay.muted).toBe(true);

    // Le lendemain : retour au Pot mais réglages conservés
    const nextDay = new Date(2026, 11, 23, 19, 10).getTime();
    const fresh = loadState(store, nextDay);
    expect(fresh.step).toBe(0);
    expect(fresh.playMinutes).toBe(15);
    expect(fresh.bedtime).toBe('20h30');
    expect(fresh.muted).toBe(true);
  });

  it('permet aux parents de revenir en arrière ou de recommencer le soir', () => {
    const t0 = new Date(2026, 11, 22, 19, 20).getTime();
    let st = defaultState(localDayKey(new Date(t0)), { playMinutes: 5 });
    st = completeCurrentStep(completeCurrentStep(st, t0), t0); // pyjama (2)
    st = stepBack(st, t0);
    expect(st.step).toBe(1); // dents
    st = resetEvening(st, t0);
    expect(st.step).toBe(0);
    expect(st.playMinutes).toBe(5);
  });

  it('formate proprement le compte à rebours', () => {
    expect(formatCountdown(10 * 60_000)).toBe('10:00');
    expect(formatCountdown(61_200)).toBe('01:02');
    expect(formatCountdown(400)).toBe('00:01');
    expect(formatCountdown(0)).toBe('00:00');
  });
});

describe('reprise et limites du chrono', () => {
  const now = new Date(2026, 11, 22, 19, 30).getTime();
  const base = defaultState(localDayKey(new Date(now)));
  const playing = startPlayTimer({ ...base, step: PLAY_STEP_INDEX }, now);
  const minute = 60_000;

  it('reprend à la seconde près, même après un ajout, et conserve la fin au rechargement', () => {
    const store = memStorage();
    const longer = adjustPlayTimer(playing, minute, now + 2 * minute);
    saveState(store, longer);
    expect(longer.timerTotalMs).toBe(11 * minute);
    expect(progressFraction(longer, now + 2 * minute)).toBeCloseTo((PLAY_STEP_INDEX + 2 / 11) / STEPS.length);
    const resumed = loadState(store, now + 3 * minute);
    expect(timerRemainingMs(resumed, now + 3 * minute)).toBe(8 * minute);
    const finished = loadState(store, now + 11 * minute);
    expect(finished).toEqual(finishPlayTimer(playing));
    expect(stepBack(completeCurrentStep(finished, now), now)).toEqual(finished);
    expect(adjustPlayTimer(finished, minute, now)).toMatchObject({ timerTotalMs: minute, timerDone: false });
  });

  it('ne relance pas le réglage déjà sélectionné et garde la pause en changeant de durée', () => {
    const store = memStorage();
    const pause = pausePlayTimer(playing, now + minute);
    expect(changePlayMinutes(pause, 10, now)).toEqual(pause);
    const changed = changePlayMinutes(pause, 5, now);
    saveState(store, changed);
    expect(loadState(store, now + minute)).toMatchObject({ timerPausedMs: 5 * minute, timerEndAt: null });
    expect(changePlayMinutes(finishPlayTimer(changed), 15, now).timerDone).toBe(true);
    expect(pausePlayTimer(playing, now + 10 * minute)).toEqual(finishPlayTimer(playing));
  });

  it('borne les ajustements et nettoie toutes les données du chrono hors de Jouer', () => {
    expect(adjustPlayTimer(playing, MAX_TIMER_MS, now).timerEndAt).toBe(now + MAX_TIMER_MS);
    expect(adjustPlayTimer(playing, -MAX_TIMER_MS, now)).toEqual(finishPlayTimer(playing));
    expect(adjustPlayTimer(playing, NaN, now)).toEqual(playing);
    expect(startPlayTimer(base, now)).toEqual(base);
    expect(finishPlayTimer(base)).toEqual(base);
    expect(stepBack(base, now)).toEqual(base);
    const done = { ...base, step: STEPS.length };
    expect(completeCurrentStep(done, now)).toEqual(done);
    const store = memStorage();
    saveState(store, { ...playing, step: 0 });
    expect(loadState(store, now)).toEqual(base);
  });

  it('tolère une ancienne sauvegarde, une pause contradictoire et des réglages corrompus', () => {
    const store = memStorage();
    const read = (data: unknown) => {
      store.setItem(STORAGE_KEY, JSON.stringify(data));
      return loadState(store, now);
    };
    expect(read({ ...playing, timerTotalMs: undefined })).toEqual(playing);
    expect(read({ ...playing, timerPausedMs: minute, timerEndAt: now - 1 })).toMatchObject({
      timerPausedMs: minute, timerEndAt: null, timerDone: false,
    });
    expect(read({ ...playing, timerPausedMs: 0 })).toEqual(finishPlayTimer(playing));
    expect(read({ ...playing, timerDone: 'false', timerEndAt: now + 1e9 })).toEqual(playing);
    expect(read({ ...playing, step: 3.5, playMinutes: 7, bedtime: 'abc', muted: 'false' })).toEqual(base);
    store.setItem(STORAGE_KEY, '{');
    expect(loadState(store, now)).toEqual(base);
  });

  it('reste utilisable sans stockage', () => {
    const fail = (): never => { throw Error('indisponible'); };
    const store = { getItem: fail, setItem: fail };
    expect(loadState(store, now)).toEqual(base);
    expect(loadState(null, now)).toEqual(base);
    expect(() => saveState(store, playing)).not.toThrow();
  });
});
