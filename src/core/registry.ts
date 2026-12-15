// La liste des jeux : UNE LIGNE PAR JEU (l'import + l'entrée dans GAMES).
// Un lot de jeu ajoute sa ligne ici et ne touche rien d'autre hors de son dossier.

import type { GameModule } from './types';
import eclateChiffre from '../games/eclate-chiffre/game';
import memory from '../games/memory/game';
import billes from '../games/billes/game';
import combien from '../games/combien/game';
import doigts from '../games/doigts/game';
import plusGrosTas from '../games/plus-gros-tas/game';
import train from '../games/train/game';
import couleurs from '../games/couleurs/game';
import formes from '../games/formes/game';
import grandPetit from '../games/grand-petit/game';
import motifs from '../games/motifs/game';
import intrus from '../games/intrus/game';
import ombres from '../games/ombres/game';
import nourris from '../games/nourris/game';
import fusee from '../games/fusee/game';
import feuArtifice from '../games/feu-artifice/game';
import lettres from '../games/lettres/game';
import cris from '../games/cris/game';
import montreMoi from '../games/montre-moi/game';
import emotions from '../games/emotions/game';
import piano from '../games/piano/game';
import coloriage from '../games/coloriage/game';
import lavage from '../games/lavage/game';
import autocollants from '../games/autocollants/game';
import foodTruck from '../games/food-truck/game';
import voiture from '../games/voiture/game';
import foot from '../games/foot/game';
import courses from '../games/courses/game';

export const GAMES: GameModule[] = [
  eclateChiffre,
  memory,
  billes,
  combien,
  doigts,
  plusGrosTas,
  train,
  couleurs,
  formes,
  grandPetit,
  motifs,
  intrus,
  ombres,
  nourris,
  fusee,
  feuArtifice,
  lettres,
  cris,
  montreMoi,
  emotions,
  piano,
  coloriage,
  lavage,
  autocollants,
  foodTruck,
  voiture,
  foot,
  courses,
];

export function gameById(id: string): GameModule | undefined {
  return GAMES.find((g) => g.id === id);
}
