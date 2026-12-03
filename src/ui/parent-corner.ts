// Le coin réservé aux parents (en haut à gauche) : un appui de 3 secondes appelle `onHold`.

import { dur } from '../core/time';
import { h } from './tap';

export function createParentCorner(onHold: () => void): HTMLElement {
  const corner = h('div', 'parent-corner', '<span class="parent-ring"></span>');
  const ring = corner.querySelector<HTMLElement>('.parent-ring')!;
  let hold: Animation | null = null;
  corner.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    try {
      corner.setPointerCapture(ev.pointerId);
    } catch {
      /* rien */
    }
    hold = ring.animate([{ '--p': '0', opacity: 0 } as Keyframe, { '--p': '0', opacity: 0, offset: 0.15 } as Keyframe, { '--p': '1', opacity: 1 } as Keyframe], {
      duration: dur(3000),
      fill: 'forwards',
    });
    hold.finished.then(() => {
      if (!hold) return;
      hold.cancel();
      hold = null;
      onHold();
    }, () => undefined);
  });
  const stop = () => {
    hold?.cancel();
    hold = null;
  };
  corner.addEventListener('pointerup', stop);
  corner.addEventListener('pointercancel', stop);
  return corner;
}
