// Le temps qui passe, pour un enfant qui ne lit pas l'heure : un soleil avance le long du bas
// de l'écran jusqu'à la lune, et le ciel suit (jour, horizon orange, nuit violette). Purement décoratif : laisse passer tous les touchers.

import { h } from './tap';

export interface SunBar {
  /** `done` de 0 à 1 ; `soon` = bientôt fini (le soleil bat). null = caché. */
  set(done: number | null, soon?: boolean): void;
}

export function createSunBar(): SunBar {
  const el = h('div', 'sun-bar', '<span class="sun-bar-sun">☀️</span><span class="sun-bar-moon">🌙</span>');
  el.setAttribute('aria-hidden', 'true');
  el.hidden = true;
  document.body.append(el);
  return {
    set(done, soon = false) {
      el.hidden = done === null;
      const d = done ?? 0;
      const clamp = (v: number) => String(Math.min(1, Math.max(0, v)));
      const sky = document.documentElement.style;
      sky.setProperty('--night', clamp((d - 0.4) / 0.6));
      sky.setProperty('--dusk', clamp(d < 0.8 ? (d - 0.55) / 0.25 : 1 - (d - 0.8) * 1.5));
      if (done === null) return;
      el.style.setProperty('--done', String(Math.min(1, Math.max(0, done))));
      el.classList.toggle('is-soon', soon);
    },
  };
}
