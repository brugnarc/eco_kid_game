// Numéro : le dragon fait coucou caché derrière l'écran. Il plonge sous le bas de l'écran,
// remonte juste les yeux, se recache ; surgit penché du bord gauche (« Coucou ! »), puis du
// bord droit, et finit par jaillir du bas jusqu'au milieu, bras en l'air.

import type { Celebration } from './index';
import { confetti, screenInVb } from './fx';

const coucou: Celebration = {
  id: 'coucou',
  title: 'Le dragon fait coucou caché derrière l’écran',
  async run({ dragon, layer, sound, voice, rng, wait }) {
    const e = screenInVb(dragon.el);
    const place = (t: string) => dragon.anim('root', [{ transform: t }], { duration: 1, fill: 'forwards' });
    const move = (from: string, to: string, ms: number, easing = 'ease-out') =>
      dragon.anim('root', [{ transform: from }, { transform: to }], { duration: ms, fill: 'forwards', easing }).finished.catch(() => undefined);
    const hidden = `translate(0px, ${e.bottom + 20}px)`;
    const eyes = `translate(0px, ${e.bottom - 95}px)`;
    // penché à 50° autour des pieds : la tête est à (+103, -86) des pieds
    const leftIn = `translate(${e.left + 50 - 203}px, -10px) rotate(50deg)`;
    const leftOut = `translate(${e.left - 300}px, -10px) rotate(50deg)`;
    const rightIn = `translate(${e.right - 50 + 3}px, -10px) rotate(-50deg)`;
    const rightOut = `translate(${e.right + 120}px, -10px) rotate(-50deg)`;

    // 1. un petit signe, puis il plonge
    dragon.setMouth('grin');
    dragon.anim('armR', [{ transform: 'rotate(-120deg)' }, { transform: 'rotate(-90deg)' }], {
      duration: 150, iterations: 2, direction: 'alternate',
    });
    await wait(300);
    sound.play('whoosh');
    dragon.setMouth('o');
    await move('translate(0px, 0px)', hidden, 350, 'ease-in');
    await wait(200);

    // 2. les yeux dépassent du bas, regardent à gauche, à droite… et hop, recaché
    dragon.setMouth('smile');
    dragon.look(-1, -0.4, 1);
    await move(hidden, eyes, 450);
    dragon.look(1, -0.4, 250);
    await wait(300);
    sound.tone(900, 0.12, 'sine', 0.08, 500);
    await move(eyes, hidden, 200, 'ease-in');

    // 3. coucou par la gauche
    place(leftOut);
    dragon.anim('armR', [{ transform: 'rotate(-110deg)' }], { duration: 1, fill: 'forwards' });
    dragon.look(1, 0, 1);
    dragon.setMouth('grin');
    sound.play('jump');
    void voice.say('Coucou !');
    await move(leftOut, leftIn, 280, 'cubic-bezier(.3,1.5,.5,1)');
    dragon.anim('armR', [{ transform: 'rotate(-110deg)' }, { transform: 'rotate(-80deg)' }], {
      duration: 140, iterations: 3, direction: 'alternate', fill: 'forwards',
    });
    await wait(450);
    await move(leftIn, leftOut, 200, 'ease-in');

    // 4. coucou par la droite
    place(rightOut);
    dragon.anim('armR', [{ transform: 'rotate(0)' }], { duration: 1, fill: 'forwards' });
    dragon.anim('armL', [{ transform: 'rotate(110deg)' }], { duration: 1, fill: 'forwards' });
    dragon.look(-1, 0, 1);
    sound.play('jump');
    void voice.say('Coucou !');
    await move(rightOut, rightIn, 280, 'cubic-bezier(.3,1.5,.5,1)');
    dragon.anim('armL', [{ transform: 'rotate(110deg)' }, { transform: 'rotate(80deg)' }], {
      duration: 140, iterations: 3, direction: 'alternate', fill: 'forwards',
    });
    await wait(450);
    await move(rightIn, rightOut, 200, 'ease-in');

    // 5. il jaillit du bas jusqu'au milieu
    place(hidden);
    dragon.anim('armL', [{ transform: 'rotate(125deg)' }], { duration: 1, fill: 'forwards' });
    dragon.anim('armR', [{ transform: 'rotate(-125deg)' }], { duration: 1, fill: 'forwards' });
    dragon.look(0, 0, 1);
    sound.play('jump');
    void voice.say('Coucou !');
    await move(hidden, 'translate(0px, 0px)', 450, 'cubic-bezier(.3,1.4,.5,1)');
    sound.play('bravo');
    confetti(layer, 36, rng.next);
    dragon.anim('wingL', [{ transform: 'rotate(0)' }, { transform: 'rotate(-25deg)' }], { duration: 160, iterations: 6, direction: 'alternate' });
    dragon.anim('wingR', [{ transform: 'rotate(0)' }, { transform: 'rotate(25deg)' }], { duration: 160, iterations: 6, direction: 'alternate' });
    await wait(900);
  },
};

export default coucou;
