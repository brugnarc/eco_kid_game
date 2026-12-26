import { h, onTap } from '../ui/tap';
import { MORNING_STEPS, completeCurrentStep, resetMorning, stepBack, type MorningState } from './state';

type Change = (state: MorningState, now: number) => MorningState;

/** Tiroir parents de la routine du matin (corrigé par appui long 3 s dans le coin). */
export function parentPanel(app: HTMLElement, change: (fn: Change) => void, close: () => void) {
  const panel = h('dialog', 'matin-parent-sheet');
  panel.setAttribute('aria-label', 'Réglages du matin');
  const head = h('div', 'matin-parent-head');
  const title = h('h2', 'matin-parent-title');
  const exit = h('button', 'matin-parent-close', '✕');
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
    const box = h('div', 'matin-parent-group');
    const label = h('div', 'matin-parent-label', name);
    const row = h('div', 'matin-parent-row');
    box.append(label, row);
    panel.append(box);
    return { box, label, row };
  };
  const button = (row: HTMLElement, name: string, key: string, fn: Change) => {
    const btn = h('button', 'matin-pbtn', name);
    btn.dataset.parentAction = key;
    onTap(
      btn,
      () => {
        if (!btn.disabled) change(fn);
      },
      { inScroll: true },
    );
    row.append(btn);
    return btn;
  };

  const nav = group('Corriger une étape');
  const prev = button(nav.row, '← Précédente', 'prev', stepBack);
  const next = button(nav.row, 'Suivante →', 'next', completeCurrentStep);

  const misc = group('Son et routine');
  const mute = button(misc.row, '', 'mute', (s) => ({ ...s, muted: !s.muted }));
  const reset = button(misc.row, 'Recommencer', 'reset', (s, now) => {
    close();
    return resetMorning(s, now);
  });
  reset.classList.add('is-danger');

  function update(state: MorningState) {
    title.textContent = `Parents · ${MORNING_STEPS[state.step]?.label ?? 'Bonne journée'}`;
    prev.disabled = state.step === 0;
    next.disabled = state.step === MORNING_STEPS.length;
    mute.textContent = state.muted ? 'Activer le son' : 'Couper le son';
  }
  return { panel, update };
}
