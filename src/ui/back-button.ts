// Le bouton retour protégé : il faut garder le doigt 1 seconde (un anneau se remplit).
// Un simple tap ne fait rien sortir : pas de sortie par accident.

import { h } from './tap';
import { dur } from '../core/time';

export function createBackButton(onExit: () => void, holdMs = 1000): HTMLElement {
  const b = h('button', 'back-btn', '<span class="back-ring"></span><span class="back-icon">🏠</span>');
  b.type = 'button';
  b.setAttribute('aria-label', 'Retour (garder appuyé)');
  let anim: Animation | null = null;
  const ring = b.querySelector<HTMLElement>('.back-ring')!;
  const cancel = () => {
    anim?.cancel();
    anim = null;
    b.classList.remove('is-holding');
  };
  b.addEventListener('pointerdown', (ev) => {
    if (!ev.isPrimary) return;
    ev.preventDefault();
    try {
      b.setPointerCapture(ev.pointerId);
    } catch {
      /* rien */
    }
    b.classList.add('is-holding');
    anim = ring.animate([{ '--p': '0' } as Keyframe, { '--p': '1' } as Keyframe], { duration: dur(holdMs), fill: 'forwards' });
    anim.finished.then(() => {
      if (!anim) return;
      cancel();
      onExit();
    }, () => undefined);
  });
  b.addEventListener('pointerup', cancel);
  b.addEventListener('pointercancel', cancel);
  b.addEventListener('pointerleave', cancel);
  // clavier : Entrée garde l'accès pour un adulte
  b.addEventListener('click', (ev) => {
    if (ev.detail === 0) onExit();
  });
  return b;
}
