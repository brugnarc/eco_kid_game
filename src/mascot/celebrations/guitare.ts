// Numéro : le dragon joue de la guitare. Il gratte, hoche la tête, chante, les notes s'envolent.

import type { Celebration } from './index';
import { flyNote } from './fx';

// ---- Palette de l'accessoire ----
const G = {
  wood: '#c46a2b',
  woodLight: '#e8924a',
  hole: '#4a230c',
  neck: '#7a3c14',
  string: '#fff3d6',
  outline: '#5a2608',
  peg: '#ffc93c',
};
// FIN-PALETTE

const GUITAR = `
<g transform="rotate(-28 100 168)">
  <rect x="96" y="92" width="10" height="58" rx="3" fill="${G.neck}" stroke="${G.outline}" stroke-width="2.5"/>
  <rect x="93" y="84" width="16" height="14" rx="4" fill="${G.neck}" stroke="${G.outline}" stroke-width="2.5"/>
  <circle cx="92" cy="88" r="2.5" fill="${G.peg}"/><circle cx="110" cy="88" r="2.5" fill="${G.peg}"/>
  <path d="M101 150 C74 146 70 170 82 178 C70 190 80 210 101 208 C122 210 132 190 120 178 C132 170 128 146 101 150 Z" fill="${G.wood}" stroke="${G.outline}" stroke-width="3"/>
  <path d="M86 160 C82 168 84 174 90 176" fill="none" stroke="${G.woodLight}" stroke-width="3" stroke-linecap="round"/>
  <circle cx="101" cy="178" r="8" fill="${G.hole}"/>
  <rect x="92" y="194" width="18" height="4" rx="2" fill="${G.neck}"/>
  <path d="M99 90 V196 M101 90 V196 M103 90 V196" stroke="${G.string}" stroke-width=".8"/>
</g>`;

const MELODY = [0, 2, 4, 2, 5, 4, 2, 0, 2, 4, 7, 5];

const guitare: Celebration = {
  id: 'guitare',
  title: 'Le dragon joue de la guitare',
  async run({ dragon, layer, sound, voice, rng, wait }) {
    dragon.setProp(GUITAR);
    dragon.setMouth('open');
    const beat = 300;
    // bras gauche sur le manche, bras droit qui gratte
    dragon.anim('armL', [{ transform: 'rotate(140deg)' }], { duration: 300, fill: 'forwards' });
    dragon.anim('armR', [{ transform: 'rotate(22deg)' }, { transform: 'rotate(46deg)' }], {
      duration: beat / 2, iterations: 24, direction: 'alternate', easing: 'ease-in-out',
    });
    dragon.anim('head', [{ transform: 'rotate(-7deg)' }, { transform: 'rotate(7deg)' }], {
      duration: beat, iterations: 12, direction: 'alternate', easing: 'ease-in-out',
    });
    dragon.anim('root', [{ transform: 'translateY(0)' }, { transform: 'translateY(-6px)' }], {
      duration: beat / 2, iterations: 24, direction: 'alternate', easing: 'ease-in-out',
    });
    dragon.anim('tail', [{ transform: 'rotate(-10deg)' }, { transform: 'rotate(14deg)' }], {
      duration: beat, iterations: 12, direction: 'alternate', easing: 'ease-in-out',
    });
    void voice.say('La la la !');
    for (let i = 0; i < MELODY.length; i++) {
      sound.note(MELODY[i], 0.35, 'triangle', 0.13);
      if (i % 2 === 0) sound.note(MELODY[i] - 5, 0.3, 'sine', 0.06);
      dragon.setMouth(i % 2 ? 'o' : 'open');
      flyNote(layer, 44 + rng.next() * 12, 58 + rng.next() * 6, rng.next);
      await wait(beat);
    }
    dragon.setMouth('grin');
    sound.play('bravo');
    dragon.anim('armR', [{ transform: 'rotate(-130deg)' }], { duration: 250, fill: 'forwards', easing: 'cubic-bezier(.3,1.6,.5,1)' });
    await wait(800);
  },
};

export default guitare;
