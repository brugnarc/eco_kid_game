// LES NUMÉROS DE FÊTE DU DRAGON — joués en fin de partie réussie, 3 à 5 s, plein écran.
//
// AJOUTER UN NUMÉRO (un fichier + une ligne) :
//   1. Créer `src/mascot/celebrations/<id>.ts` qui exporte par défaut un objet `Celebration` :
//
//        import type { Celebration } from './index';
//        const jongle: Celebration = {
//          id: 'jongle',
//          title: 'Le dragon jongle avec des pièces',
//          async run({ dragon, layer, sound, voice, wait }) {
//            dragon.setMouth('grin');
//            dragon.add('armL', [{ transform: 'rotate(0)' }, { transform: 'rotate(100deg)' }],
//              { duration: 300, iterations: 6, direction: 'alternate' });
//            sound.play('coin');
//            await wait(4000);            // durée totale du numéro : 3 à 5 s
//          },
//        };
//        export default jongle;
//
//   2. Ajouter une ligne dans la liste CELEBRATIONS ci-dessous.
//
// Règles :
//   - Animer le dragon PAR PIÈCES : dragon.anim(part, …) / dragon.add(part, …) sur
//     root, tail, wingL, wingR, legL, legR, body, prop, armL, armR, head, pupils, lidL, lidR ;
//     dragon.setMouth('smile'|'grin'|'open'|'o'|'kiss') ; dragon.setProp(svg) pour un accessoire
//     tenu devant le ventre (guitare…). Jamais de suite d'images.
//   - Les effets autour (cœurs, notes, confettis) vont dans `layer` (un div plein écran) ;
//     leurs couleurs viennent de variables (theme.css, ou une palette en tête du fichier du
//     numéro, au-dessus de la ligne « FIN-PALETTE »).
//   - Utiliser `wait()` et des durées en ms passées à dragon.anim (elles suivent le mode test).
//   - Pas de texte à lire : la voix peut dire un mot (« Bisou ! »), rien de plus.
//   - Tester à l'œil : `?test&celebrate=<id>` lance le numéro seul.

import type { Dragon } from '../dragon';
import type { Rng } from '../../core/rng';
import * as sound from '../../core/sound';
import * as voice from '../../core/voice';
import { wait } from '../../core/time';
import { Dragon as DragonClass } from '../dragon';
import guitare from './guitare';
import bisou from './bisou';
import danse from './danse';
import jongle from './jongle';
import eternue from './eternue';
import roulade from './roulade';
import bulles from './bulles';
import tambour from './tambour';
import coucou from './coucou';
import envol from './envol';

export interface CelebrationStage {
  /** Le grand dragon, au repos au centre de l'écran. */
  dragon: Dragon;
  /** Calque plein écran au-dessus du dragon pour les effets. */
  layer: HTMLElement;
  sound: typeof sound;
  voice: typeof voice;
  rng: Rng;
  /** Attendre (suit le mode test). */
  wait: (ms: number) => Promise<void>;
}

export interface Celebration {
  id: string;
  /** Description pour les humains (zone parent, docs). */
  title: string;
  run(stage: CelebrationStage): Promise<void>;
}

export const CELEBRATIONS: Celebration[] = [
  guitare,
  bisou,
  danse,
  jongle,
  eternue,
  roulade,
  bulles,
  tambour,
  coucou,
  envol,
];

let lastId: string | null = null;

/** Tire un numéro au hasard, jamais deux fois le même de suite. */
export function pickCelebration(rng: Rng, previous: string | null = lastId, list: Celebration[] = CELEBRATIONS): Celebration {
  const pool = list.length > 1 ? list.filter((c) => c.id !== previous) : list;
  return rng.pick(pool);
}

/**
 * Joue un numéro plein écran au-dessus de tout, puis le retire.
 * `only` force un numéro (captures, tests). Rend une promesse résolue à la fin.
 */
export async function playCelebration(rng: Rng, only?: string): Promise<void> {
  const c = (only && CELEBRATIONS.find((x) => x.id === only)) || pickCelebration(rng);
  lastId = c.id;
  const overlay = document.createElement('div');
  overlay.className = 'celebration';
  overlay.dataset.celebration = c.id;
  const spot = document.createElement('div');
  spot.className = 'celebration-spot';
  const dragon = new DragonClass('dragon dragon-big');
  const layer = document.createElement('div');
  layer.className = 'celebration-layer';
  spot.append(dragon.el);
  overlay.append(spot, layer);
  document.body.append(overlay);
  overlay.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
  dragon.freeze();
  try {
    await c.run({ dragon, layer, sound, voice, rng, wait });
  } catch (e) {
    // un numéro qui plante ne bloque jamais la fin de partie, mais se voit (fumée des fêtes)
    console.error(`fête ${c.id} :`, e);
  }
  await overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }).finished.catch(() => undefined);
  dragon.destroy();
  overlay.remove();
}
