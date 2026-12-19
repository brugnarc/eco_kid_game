// Le coin réservé aux parents (en haut à gauche) : un appui de 3 secondes appelle `onHold`.

import { dur } from '../core/time';
import { h } from './tap';

const PALM = 110;

export function createParentCorner(onHold: () => void): HTMLElement {
  const corner = h('div', 'parent-corner', '<span class="parent-ring"></span>');
  const ring = corner.querySelector<HTMLElement>('.parent-ring')!;
  let hold: Animation | null = null;
  let activeId = -1;
  const stop = () => {
    activeId = -1;
    hold?.cancel();
    hold = null;
  };
  corner.addEventListener('pointerdown', (ev) => {
    if (!ev.isPrimary || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    if (ev.pointerType === 'touch' && (ev.width > PALM || ev.height > PALM)) return;
    ev.preventDefault();
    stop();
    activeId = ev.pointerId;
    try {
      corner.setPointerCapture(ev.pointerId);
    } catch {
      /* rien */
    }
    const anim = ring.animate(
      [
        { '--p': '0', opacity: 0 } as Keyframe,
        { '--p': '0', opacity: 0, offset: 0.15 } as Keyframe,
        { '--p': '1', opacity: 1 } as Keyframe,
      ],
      { duration: dur(3000), fill: 'forwards' },
    );
    hold = anim;
    anim.finished.then(() => {
      if (hold !== anim) return;
      stop();
      onHold();
    }, () => undefined);
  });
  const end = (ev: PointerEvent) => {
    if (ev.pointerId === activeId) stop();
  };
  corner.addEventListener('pointerup', end);
  corner.addEventListener('pointercancel', end);
  return corner;
}
