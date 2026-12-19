// Pavé numérique parental à 4 chiffres (partagé entre l'accueil et l'écran de pause).

import { parentCode } from '../core/playtime';
import { dur } from '../core/time';
import { h, onTap } from './tap';

export function openPinPad(host: HTMLElement, onSuccess: () => void, title = 'Code parent'): HTMLElement {
  const existing = host.querySelector<HTMLElement>('.pause-pad');
  if (existing) return existing;

  const expected = parentCode();
  const pad = h('div', 'pause-pad');
  pad.setAttribute('role', 'dialog');
  pad.setAttribute('aria-modal', 'true');
  pad.setAttribute('aria-label', title);

  const heading = h('p', 'pause-pad-title', title);
  const dots = h('output', 'pause-dots');
  const keys = h('div', 'pause-keys');
  let typed = '';

  const close = () => {
    document.removeEventListener('keydown', onKey);
    pad.remove();
  };

  const draw = () => {
    dots.textContent = '●'.repeat(typed.length) + '○'.repeat(Math.max(0, expected.length - typed.length));
  };

  const enter = (n: string) => {
    typed += n;
    if (typed === expected) {
      close();
      onSuccess();
      return;
    }
    if (typed.length >= expected.length) {
      draw();
      dots.animate(
        [{ transform: 'translateX(0)' }, { transform: 'translateX(-8%)' }, { transform: 'translateX(8%)' }, { transform: 'translateX(0)' }],
        { duration: dur(280) },
      );
      typed = '';
    }
    draw();
  };

  const key = (label: string, name: string, act: () => void) => {
    const b = h('button', 'parent-btn', label);
    b.type = 'button';
    b.setAttribute('aria-label', name);
    onTap(b, act, { cooldown: 80 });
    keys.append(b);
  };

  for (const n of '123456789') key(n, n, () => enter(n));
  key('✕', 'Fermer', close);
  key('0', '0', () => enter('0'));
  key('⌫', 'Effacer', () => {
    typed = typed.slice(0, -1);
    draw();
  });

  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') close();
    else if (ev.key === 'Backspace') {
      typed = typed.slice(0, -1);
      draw();
    } else if (/^\d$/.test(ev.key)) enter(ev.key);
  };
  document.addEventListener('keydown', onKey);

  draw();
  pad.append(heading, dots, keys);
  host.append(pad);
  return pad;
}
