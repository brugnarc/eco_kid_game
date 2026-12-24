// L'écran de démarrage : un gros bouton « Jouer ». Le premier toucher débloque la voix et le son
// (les navigateurs l'exigent).

import * as voice from '../core/voice';
import * as sound from '../core/sound';
import { ofChild } from '../core/child';
import { Dragon } from '../mascot/dragon';
import { h, onTap } from '../ui/tap';

export function showSplash(host: HTMLElement, onGo: () => void): void {
  const el = h('div', 'screen splash');
  const title = h('h1', 'splash-title', `Les jeux<br>${ofChild()}`);
  const dragon = new Dragon();
  const go = h('button', 'btn-sun is-big', '▶');
  go.type = 'button';
  go.setAttribute('aria-label', 'Jouer');
  go.dataset.action = 'play';
  const row = h('div', 'splash-row');
  row.append(dragon.el, go);
  el.append(title, row);
  host.append(el);
  onTap(go, () => {
    voice.unlock();
    sound.unlock();
    sound.play('pop');
    dragon.destroy();
    el.remove();
    onGo();
  });
}
