// La fin de session, racontée : ce n'est pas l'enfant qu'on arrête, c'est le dragon qui a
// sommeil. Il demande un bisou, l'enfant le touche, la nuit tombe et le dragon s'endort.
// Parent : appui de 3 s dans le coin en haut à gauche, puis le code.

import { PARENT_CODE } from '../core/playtime';
import { childName } from '../core/child';
import { dur } from '../core/time';
import * as sound from '../core/sound';
import * as voice from '../core/voice';
import { Dragon } from '../mascot/dragon';
import { createParentCorner } from '../ui/parent-corner';
import { h, onTap } from '../ui/tap';

/** `awake` : il vient de jouer, le dragon n'est pas encore couché. */
export function showPause(host: HTMLElement, awake: boolean, onUnlock: () => void): void {
  const el = h('div', 'screen pause');
  const dragon = new Dragon('dragon');
  const scene = h('div', 'pause-scene', '<span class="pause-moon">🌙</span><span class="pause-zzz">💤</span><span class="pause-kiss">❤️</span>');
  scene.append(dragon.el);
  const hint = h('p', 'pause-hint', 'Parent : appui de 3 secondes en haut à gauche');
  let sleeping = !awake;
  let alone = 0;

  const goodNight = (text: string) => {
    sleeping = true;
    clearTimeout(alone);
    el.classList.remove('is-awake');
    dragon.sleep();
    void voice.say(text);
  };

  if (awake) {
    el.classList.add('is-awake');
    dragon.setMouth('kiss');
    void voice.say(`Aaah… J'ai bien joué avec toi, ${childName()} ! Maintenant, j'ai sommeil. Tu me fais un bisou ?`);
    alone = window.setTimeout(() => goodNight(`Bonne nuit, ${childName()} ! On rejouera bientôt !`), dur(25_000));
  } else {
    dragon.sleep();
    void voice.say('Chut… Le dragon fait dodo.');
  }

  onTap(
    dragon.el,
    () => {
      if (sleeping) {
        void voice.say('Chut… Le dragon fait dodo.');
        return;
      }
      sound.play('pop');
      goodNight(`Merci pour le bisou ! Bonne nuit, ${childName()} ! On rejouera bientôt !`);
    },
    { cooldown: 2500 },
  );

  const openPad = () => {
    if (el.querySelector('.pause-pad')) return;
    const pad = h('div', 'pause-pad');
    const dots = h('output', 'pause-dots');
    const keys = h('div', 'pause-keys');
    let typed = '';
    const draw = () => {
      dots.textContent = '●'.repeat(typed.length) + '○'.repeat(PARENT_CODE.length - typed.length);
    };
    const key = (label: string, name: string, act: () => void) => {
      const b = h('button', 'parent-btn', label);
      b.type = 'button';
      b.setAttribute('aria-label', name);
      onTap(b, act, { cooldown: 80 });
      keys.append(b);
    };
    const digit = (n: string) =>
      key(n, n, () => {
        typed += n;
        if (typed === PARENT_CODE) {
          clearTimeout(alone);
          voice.stop();
          dragon.destroy();
          el.remove();
          onUnlock();
          return;
        }
        if (typed.length >= PARENT_CODE.length) typed = '';
        draw();
      });
    for (const n of '123456789') digit(n);
    key('✕', 'Fermer', () => pad.remove());
    digit('0');
    key('⌫', 'Effacer', () => {
      typed = typed.slice(0, -1);
      draw();
    });
    draw();
    pad.append(dots, keys);
    el.append(pad);
  };

  el.append(scene, hint, createParentCorner(openPad));
  host.append(el);
}
