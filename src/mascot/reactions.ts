// Petites réactions du dragon pendant le jeu (le grand numéro reste pour la fin de partie).

import type { Dragon } from './dragon';
import { play } from '../core/sound';

/** Bonne réponse : il saute de joie (et cligne de l'œil une fois sur trois). */
export function cheer(dragon: Dragon): Promise<void> {
  play('jump');
  if (Math.random() < 0.33) dragon.wink();
  return dragon.happy();
}

/** Mauvaise réponse : « hmm », il penche la tête. Aucun son négatif. */
export function ponder(dragon: Dragon): Promise<void> {
  return dragon.hmm();
}
