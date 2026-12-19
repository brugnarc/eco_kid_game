// Le bouton retour protégé : il faut garder le doigt 1 seconde (un anneau se remplit).
// Un simple tap ne fait rien sortir : pas de sortie par accident.

import { h } from './tap';
import { dur } from '../core/time';

const PALM = 110;

export function createBackButton(onExit: () => void, holdMs = 1000): HTMLElement {
  const b = h('button', 'back-btn', '<span class="back-ring"></span><span class="back-icon">🏠</span>');
  b.type = 'button';
  b.setAttribute('aria-label', 'Retour (garder appuyé)');
  let anim: Animation | null = null;
  let activeId = -1;
  const ring = b.querySelector<HTMLElement>('.back-ring')!;
  const cancel = () => {
    activeId = -1;
    anim?.cancel();
    anim = null;
    b.classList.remove('is-holding');
  };
  b.addEventListener('pointerdown', (ev) => {
    if (!ev.isPrimary || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    if (ev.pointerType === 'touch' && (ev.width > PALM || ev.height > PALM)) return;
    ev.preventDefault();
    cancel();
    activeId = ev.pointerId;
    try {
      b.setPointerCapture(ev.pointerId);
    } catch {
      /* rien */
    }
    b.classList.add('is-holding');
    const current = ring.animate([{ '--p': '0' } as Keyframe, { '--p': '1' } as Keyframe], { duration: dur(holdMs), fill: 'forwards' });
    anim = current;
    current.finished.then(() => {
      if (anim !== current) return;
      cancel();
      onExit();
    }, () => undefined);
  });
  b.addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== activeId) return;
    const r = b.getBoundingClientRect();
    const pad = 24;
    if (ev.clientX < r.left - pad || ev.clientX > r.right + pad || ev.clientY < r.top - pad || ev.clientY > r.bottom + pad) cancel();
  });
  const end = (ev: PointerEvent) => {
    if (ev.pointerId === activeId) cancel();
  };
  b.addEventListener('pointerup', end);
  b.addEventListener('pointercancel', end);
  // clavier : Entrée garde l'accès pour un adulte
  b.addEventListener('click', (ev) => {
    if (ev.detail === 0) onExit();
  });
  return b;
}
