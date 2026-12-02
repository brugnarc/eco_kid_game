// Dessins du jeu des lettres : la lettre aimantée (une couleur fixe par lettre) et le mot du
// haut (lettres trouvées allumées, lettres à venir en filigrane, celle qu'on cherche qui pulse).
//
// Le socle ne prévient pas le jeu quand la bonne réponse est touchée : la scène observe donc
// la classe `is-win` posée par ui/choices sur la bonne cible pour allumer la lettre et, quand
// le mot est complet, l'écrire en grand. (Besoin du socle noté dans le rapport du lot 03 :
// un rappel `onWin` dans Round rendrait cette observation inutile.)

import type { Visual } from '../../core/types';
import type { Word } from '../../content/words';
import { h } from '../../ui/tap';
import { dur } from '../../core/time';

const INKS = ['var(--c-rouge)', 'var(--c-bleu)', 'var(--c-vert)', 'var(--c-violet)', 'var(--c-orange)', 'var(--bubble-1)'];

/** Une couleur stable par lettre (A toujours rouge, R toujours…). */
export function inkOf(letter: string): string {
  return INKS[(letter.charCodeAt(0) - 65 + INKS.length) % INKS.length];
}

function letterEl(letter: string, cls: string): HTMLElement {
  const s = h('span', cls, letter);
  s.style.setProperty('--ink', inkOf(letter));
  return s;
}

export function letterVisual(letter: string): Visual {
  return { render: (el) => el.append(letterEl(letter, 'lt-letter')) };
}

export function wordScene(word: Word, found: string[], target: string, complete: boolean): Visual {
  return {
    render(el) {
      const row = h('div', 'lt-word');
      row.setAttribute('aria-label', word.text);
      const slots = word.text.split('').map((l) => {
        const s = letterEl(l, 'lt-slot');
        if (found.includes(l)) s.classList.add('is-found');
        else if (l === target) s.classList.add('is-target');
        row.append(s);
        return s;
      });
      el.append(row);
      // le plateau des choix est posé juste après la scène : on l'observe au tour suivant
      queueMicrotask(() => watchWin(el, target, () => {
        slots.forEach((s, i) => {
          if (word.text[i] !== target) return;
          s.classList.remove('is-target');
          s.classList.add('is-found', 'is-new');
        });
        if (complete) showBig(el, word);
      }));
    },
  };
}

function watchWin(el: HTMLElement, answer: string, onWin: () => void): void {
  const stage = el.closest('.choose-stage');
  if (!stage) return;
  const isWon = () => stage.querySelector(`.choice.is-win[data-id="${answer}"]`) !== null;
  const mo = new MutationObserver(() => {
    if (!el.isConnected) return mo.disconnect();
    if (isWon()) {
      mo.disconnect();
      onWin();
    }
  });
  mo.observe(stage, { subtree: true, attributes: true, attributeFilter: ['class'] });
}

/** Le mot complet, en grand au milieu de l'écran, lettre après lettre. */
function showBig(el: HTMLElement, word: Word): void {
  const stage = el.closest('.choose-stage');
  if (!stage) return;
  const big = h('div', 'lt-big');
  const row = h('div', 'lt-big-word');
  word.text.split('').forEach((l, i) => {
    const s = letterEl(l, 'lt-big-letter');
    s.style.setProperty('--i', String(i));
    row.append(s);
  });
  big.append(row, h('span', 'lt-big-emoji', word.emoji));
  stage.append(big);
  setTimeout(() => big.classList.add('is-out'), dur(1500));
  setTimeout(() => big.remove(), dur(1900));
}
