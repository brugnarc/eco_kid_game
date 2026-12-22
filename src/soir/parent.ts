import { h, onTap } from '../ui/tap';
import {
  BEDTIME_OPTIONS, MAX_TIMER_MS, PLAY_OPTIONS, PLAY_STEP_INDEX, STEPS,
  adjustPlayTimer, changePlayMinutes, completeCurrentStep, finishPlayTimer,
  formatCountdown, isTimerPaused, pausePlayTimer, resetEvening, resumePlayTimer,
  startPlayTimer, stepBack, timerRemainingMs, type EveningState,
} from './state';

type Change = (state: EveningState, now: number) => EveningState;

/** Les commandes restent en place pendant le défilement et les mises à jour du chrono. */
export function parentPanel(app: HTMLElement, change: (fn: Change) => void, close: () => void) {
  const panel = h('dialog', 'soir-parent-sheet');
  panel.setAttribute('aria-label', 'Réglages du soir');
  const head = h('div', 'soir-parent-head');
  const title = h('h2', 'soir-parent-title');
  const exit = h('button', 'soir-parent-close', '✕');
  exit.setAttribute('aria-label', 'Fermer');
  onTap(exit, close);
  head.append(title, exit);
  panel.append(head);
  panel.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  app.append(panel);

  const group = (name: string) => {
    const box = h('div', 'soir-parent-group');
    const label = h('div', 'soir-parent-label', name);
    const row = h('div', 'soir-parent-row');
    box.append(label, row);
    panel.append(box);
    return { box, label, row };
  };
  const button = (row: HTMLElement, name: string, key: string, fn: Change) => {
    const btn = h('button', 'soir-pbtn', name);
    btn.dataset.parentAction = key;
    onTap(btn, () => {
      if (!btn.disabled) change(fn);
    }, { inScroll: true });
    row.append(btn);
    return btn;
  };

  const nav = group('Corriger une étape');
  const prev = button(nav.row, '← Précédente', 'prev', stepBack);
  const next = button(nav.row, 'Suivante →', 'next', completeCurrentStep);
  const timer = group('Temps de jeu');
  timer.row.classList.add('soir-timer-row');
  const pause = button(timer.row, 'Pause', 'pause', (s, now) =>
    isTimerPaused(s) ? resumePlayTimer(s, now) : pausePlayTimer(s, now));
  const minus = button(timer.row, '−1 min', 'minus', (s, now) => adjustPlayTimer(s, -60_000, now));
  const plus = button(timer.row, '+1 min', 'plus', (s, now) => adjustPlayTimer(s, 60_000, now));
  const end = button(timer.row, 'Terminer', 'finish-timer', (s, now) =>
    s.timerDone ? startPlayTimer(s, now) : finishPlayTimer(s));

  const duration = group('Durée du jeu');
  const times = PLAY_OPTIONS.map(min => {
    const btn = button(duration.row, `${min} min`, 'duration', (s, now) => changePlayMinutes(s, min, now));
    btn.dataset.playMinutes = String(min);
    return btn;
  });
  const bed = group('Heure du coucher affichée');
  const hours = BEDTIME_OPTIONS.map(bedtime =>
    button(bed.row, bedtime, 'bedtime', s => ({ ...s, bedtime })));

  const misc = group('Son et routine');
  const mute = button(misc.row, '', 'mute', s => ({ ...s, muted: !s.muted }));
  const reset = button(misc.row, 'Recommencer', 'reset', (s, now) => {
    close();
    return resetEvening(s, now);
  });
  reset.classList.add('is-danger');

  function updateTime(state: EveningState, remaining: number) {
    timer.label.textContent = state.timerDone ? 'Jeu terminé' :
      `Jeu${isTimerPaused(state) ? ' en pause' : ''} · ${formatCountdown(remaining)}`;
    plus.disabled = remaining >= MAX_TIMER_MS;
  }

  function update(state: EveningState) {
    title.textContent = `Parents · ${STEPS[state.step]?.label ?? 'Bonne nuit'}`;
    prev.disabled = state.step === 0;
    next.disabled = state.step === STEPS.length;
    const playing = state.step === PLAY_STEP_INDEX;
    timer.box.hidden = !playing;
    if (playing) {
      updateTime(state, timerRemainingMs(state));
      pause.textContent = isTimerPaused(state) ? 'Reprendre' : 'Pause';
      pause.disabled = minus.disabled = state.timerDone;
      end.textContent = state.timerDone ? 'Relancer' : 'Terminer';
    }
    duration.label.textContent = playing && !state.timerDone ? 'Changer la durée redémarre le chrono' : 'Durée du jeu';
    for (const [i, btn] of times.entries()) btn.setAttribute('aria-pressed', String(PLAY_OPTIONS[i] === state.playMinutes));
    for (const [i, btn] of hours.entries()) btn.setAttribute('aria-pressed', String(BEDTIME_OPTIONS[i] === state.bedtime));
    mute.textContent = state.muted ? 'Activer le son' : 'Couper le son';
  }
  return { panel, update, updateTime };
}
