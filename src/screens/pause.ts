// La fin de session, racontée : ce n'est pas l'enfant qu'on arrête, c'est le dragon qui a
// sommeil. Il demande un bisou, l'enfant le touche, la nuit tombe et le dragon s'endort.
// Parent : appui de 3 s dans le coin en haut à gauche, puis le code.

import { childName } from '../core/child';
import { dur } from '../core/time';
import * as sound from '../core/sound';
import * as voice from '../core/voice';
import { Dragon } from '../mascot/dragon';
import { createParentCorner } from '../ui/parent-corner';
import { openPinPad } from '../ui/pin-pad';
import { h, onTap } from '../ui/tap';

/** `awake` : il vient de jouer, le dragon n'est pas encore couché. */
export function showPause(host: HTMLElement, awake: boolean, onUnlock: () => void): () => void {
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
    scene,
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

  const cleanup = () => {
    clearTimeout(alone);
    voice.stop();
    dragon.destroy();
    el.remove();
  };

  el.append(
    scene,
    hint,
    createParentCorner(() =>
      openPinPad(
        el,
        () => {
          cleanup();
          onUnlock();
        },
        'Code parent',
      ),
    ),
  );
  host.append(el);
  return cleanup;
}
