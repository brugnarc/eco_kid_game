// Les contrats d'un jeu. Deux sortes :
// - ChooseGame : « choisis parmi N ». Le jeu ne fournit qu'un générateur de manche ;
//   le socle affiche, parle, gère erreurs, indice, étoiles, fête et pièces.
// - CustomGame : « sur mesure ». Le jeu reçoit une zone d'écran et un GameContext et dessine
//   lui-même ; il passe par ctx.finish() pour finir (fête + pièces, ou fin d'un jeu payant).

import type { Rng } from './rng';
import type { Dragon } from '../mascot/dragon';
import type * as Voice from './voice';
import type * as Sound from './sound';

/** earn = jeu pour gagner des pièces ; fun = jeu pour s'amuser, payé en pièces. */
export type GameKind = 'earn' | 'fun';

export interface Skill {
  /** Clé de suivi (plusieurs jeux peuvent partager une compétence). */
  id: string;
  /** Pour la zone parent : « reconnaître les chiffres ». */
  label: string;
  /** Un libellé par niveau, du plus facile au plus dur (le nombre de niveaux = leur nombre). */
  levels: string[];
}

export interface GameBase {
  id: string;
  /** Titre (zone parent et étiquette d'accessibilité ; l'enfant ne lit pas). */
  title: string;
  /** Emoji de la vignette sur l'étagère. */
  icon: string;
  kind: GameKind;
  skill?: Skill;
  /** Pièces gagnées par partie (jeu pour gagner). Défaut global : 2. */
  reward?: number;
  /** Prix d'une partie (jeu pour s'amuser). Défaut global : 1. */
  price?: number;
}

/** Ce qu'on dessine dans une cible ou dans la scène. */
export type Visual =
  | { emoji: string }
  | { text: string }
  /** Une pastille de couleur : une valeur CSS, en pratique `var(--c-rouge)` venant de content/colors. */
  | { color: string }
  | { render: (el: HTMLElement) => void };

export interface ChoiceItem {
  /** Identifiant unique dans la manche. */
  id: string;
  visual: Visual;
  /** Nom de l'élément pour le suivi parent (« 4 », « rouge »…). Défaut : id. */
  name?: string;
}

export interface Round {
  /** La consigne dite à voix haute : « Où est le 4 ? ». */
  prompt: string;
  /** Un cri d'animal joué avant la consigne (id de content/animals). */
  promptAnimal?: string;
  /** Ce qu'on montre au-dessus des choix (facultatif). */
  scene?: Visual;
  choices: ChoiceItem[];
  /** L'id du bon choix. */
  answer: string;
  /** Dit après « Bravo ! » (« C'est le 4 ! »). */
  praise?: string;
  /**
   * Appelé par le socle quand la bonne réponse est touchée, avec l'élément gagnant (avant
   * « Bravo ! »). Pour animer la scène : le train part, la lettre s'allume…
   */
  onWin?: (winner: ChoiceItem) => void;
}

export interface ChooseGame extends GameBase {
  type: 'choose';
  /** Forme des cibles : bulle ronde ou carte carrée. */
  look?: 'bubble' | 'card';
  /** Une manche. `previous` permet d'éviter de redemander la même chose. */
  makeRound(level: number, rng: Rng, previous?: Round): Round;
}

export interface GameContext {
  /** La zone d'écran du jeu (vide, à remplir). */
  stage: HTMLElement;
  /** Niveau courant de la compétence (1 si pas de compétence). */
  readonly level: number;
  rng: Rng;
  voice: typeof Voice;
  sound: typeof Sound;
  /** Le petit dragon dans le coin de l'écran. */
  dragon: Dragon;
  /** Masque et fige le petit dragon du socle pour toute la partie (restauré automatiquement en fin de partie). */
  hideDragon(): void;
  /** Signal déclenché dès que la partie se termine ou est quittée (pour nettoyer listeners/timers). */
  readonly signal: AbortSignal;
  /** Affiche `total` étoiles vides (les jeux sur mesure choisissent leur nombre). */
  setStars(total: number): void;
  /**
   * La consigne courante : le haut-parleur du socle (et le petit dragon) la répètent.
   * `replay` est joué juste avant (rejouer un cri, faire sauter l'animal…).
   */
  setPrompt(text: string, replay?: () => void): void;
  /** Données gardées par ce jeu d'une partie à l'autre (galerie, album) : une valeur JSON. */
  store: {
    read<T>(fallback: T): T;
    write<T>(value: T): void;
  };
  /** Remplit une étoile. */
  roundWon(): void;
  /** Suivi de progression (compétence du jeu). */
  success(item?: string): void;
  error(item?: string): void;
  /** Fin de partie : fête du dragon + pièces (earn) ou petite fin (fun). Une seule fois. */
  finish(): void;
  /** Vrai une fois la partie finie ou quittée : arrêter les boucles. */
  readonly over: boolean;
}

export interface CustomGame extends GameBase {
  type: 'custom';
  /** Démarre le jeu ; rend éventuellement une fonction de nettoyage (appelée en quittant). */
  start(ctx: GameContext): void | (() => void);
}

export type GameModule = ChooseGame | CustomGame;

export function maxLevel(g: GameBase): number {
  return g.skill ? g.skill.levels.length : 1;
}
