// La liste des jeux : métadonnées légères à l'accueil + chargement à la demande (`load`).
// Chaque jeu vit dans son propre chunk Vite (précaché hors-ligne par le Service Worker),
// ce qui divise par ~3 le JS parsé au démarrage sur vieilles tablettes.

import type { GameBase, GameModule } from './types';

export interface GameEntry extends GameBase {
  load(): Promise<GameModule>;
}

const lazy = (importer: () => Promise<{ default: GameModule }>): (() => Promise<GameModule>) => {
  let cached: Promise<GameModule> | null = null;
  return () => (cached ??= importer().then((m) => m.default));
};

export const GAMES: GameEntry[] = [
  {
    id: 'eclate-chiffre',
    title: 'Éclate le chiffre',
    icon: '🫧',
    kind: 'earn',
    skill: { id: 'chiffres', label: 'Reconnaître les chiffres', levels: ['2 bulles, chiffres 1 à 3', '3 bulles, chiffres 1 à 5', '4 bulles, chiffres 1 à 9'] },
    load: lazy(() => import('../games/eclate-chiffre/game')),
  },
  {
    id: 'memory',
    title: 'Memory des animaux',
    icon: '🃏',
    kind: 'earn',
    skill: { id: 'memoire', label: 'Mémoire (memory)', levels: ['2 paires', '3 paires', '4 paires', '6 paires'] },
    load: lazy(() => import('../games/memory/game')),
  },
  {
    id: 'billes',
    title: 'Course de billes',
    icon: '🔮',
    kind: 'fun',
    price: 1,
    load: lazy(() => import('../games/billes/game')),
  },
  {
    id: 'combien',
    title: 'Combien ?',
    icon: '🍎',
    kind: 'earn',
    skill: {
      id: 'quantite',
      label: 'Dire combien il y en a',
      levels: ['1 à 3 objets, réponses en points', '1 à 5 objets, réponses en points', '1 à 5 objets, réponses en chiffres', '1 à 5 objets, 3 réponses'],
    },
    load: lazy(() => import('../games/combien/game')),
  },
  {
    id: 'doigts',
    title: 'Les doigts',
    icon: '🖐️',
    kind: 'earn',
    skill: { id: 'doigts', label: 'Compter sur ses doigts', levels: ['Une main, 1 à 3 doigts', 'Une main, 1 à 5 doigts', 'Deux mains, 6 à 10 doigts'] },
    load: lazy(() => import('../games/doigts/game')),
  },
  {
    id: 'plus-gros-tas',
    title: 'Le plus gros tas',
    icon: '🧺',
    kind: 'earn',
    skill: { id: 'comparer', label: 'Comparer deux quantités', levels: ['Écart évident (1 contre 5)', 'Tas proches (3 contre 4)', '« Le plus » et « le moins »'] },
    load: lazy(() => import('../games/plus-gros-tas/game')),
  },
  {
    id: 'train',
    title: 'Le train des chiffres',
    icon: '🚂',
    kind: 'earn',
    skill: { id: 'suite-nombres', label: 'La suite des nombres', levels: ['Le dernier wagon manque (jusqu’à 5)', 'Un wagon du milieu manque', 'Jusqu’à 10'] },
    load: lazy(() => import('../games/train/game')),
  },
  {
    id: 'couleurs',
    title: 'Range les couleurs',
    icon: '🎨',
    kind: 'earn',
    skill: {
      id: 'couleurs',
      label: 'Reconnaître les couleurs',
      levels: ['2 boîtes : rouge, bleu, jaune', '3 boîtes : + vert, orange', '3 boîtes : + rose, violet, marron', '4 boîtes : les 10 couleurs'],
    },
    load: lazy(() => import('../games/couleurs/game')),
  },
  {
    id: 'formes',
    title: 'Les formes',
    icon: '🔺',
    kind: 'earn',
    skill: {
      id: 'formes',
      label: 'Reconnaître les formes',
      levels: ['2 trous : rond, carré, triangle', '3 trous : rond, carré, triangle', '3 trous : + étoile, cœur, ovale', '4 trous : les 6 formes'],
    },
    load: lazy(() => import('../games/formes/game')),
  },
  {
    id: 'grand-petit',
    title: 'Grand et petit',
    icon: '🐘',
    kind: 'earn',
    skill: {
      id: 'tailles',
      label: 'Comparer les tailles',
      levels: ['2 tailles, le plus grand', '3 tailles, le plus grand', '2 tailles, grand ou petit', '3 tailles, grand ou petit'],
    },
    load: lazy(() => import('../games/grand-petit/game')),
  },
  {
    id: 'motifs',
    title: 'Les motifs',
    icon: '🔁',
    kind: 'earn',
    skill: { id: 'motifs', label: 'Continuer un motif', levels: ['AB en couleurs, 2 choix', 'AB en animaux, 3 choix', 'AAB, 3 choix', 'ABC, 3 choix'] },
    load: lazy(() => import('../games/motifs/game')),
  },
  {
    id: 'intrus',
    title: "L'intrus",
    icon: '🔍',
    kind: 'earn',
    skill: { id: 'intrus', label: "Trouver l'intrus", levels: ['Une autre catégorie', 'Un autre de la même catégorie', 'Une autre couleur', 'Une autre taille'] },
    load: lazy(() => import('../games/intrus/game')),
  },
  {
    id: 'ombres',
    title: 'Les ombres',
    icon: '👤',
    kind: 'earn',
    skill: {
      id: 'ombres',
      label: 'Associer un objet à son ombre',
      levels: ['2 ombres très différentes', '3 ombres très différentes', '3 ombres de la même famille', '4 ombres de la même famille'],
    },
    load: lazy(() => import('../games/ombres/game')),
  },
  {
    id: 'nourris',
    title: "Nourris l'animal",
    icon: '🦒',
    kind: 'earn',
    skill: { id: 'compter', label: "Compter (nourris l'animal)", levels: ['de 1 à 3', 'de 2 à 5', 'de 3 à 10'] },
    load: lazy(() => import('../games/nourris/game')),
  },
  {
    id: 'fusee',
    title: 'La fusée',
    icon: '🚀',
    kind: 'fun',
    price: 1,
    load: lazy(() => import('../games/fusee/game')),
  },
  {
    id: 'feu-artifice',
    title: "Feu d'artifice",
    icon: '🎆',
    kind: 'fun',
    price: 1,
    load: lazy(() => import('../games/feu-artifice/game')),
  },
  {
    id: 'lettres',
    title: 'Les lettres',
    icon: '🔤',
    kind: 'earn',
    skill: {
      id: 'lettres',
      label: 'Reconnaître les lettres',
      levels: ['La première lettre du prénom, parmi 2', 'Les 3 premières lettres du prénom', 'Tout le prénom', 'Les lettres de PAPA et MAMAN'],
    },
    load: lazy(() => import('../games/lettres/game')),
  },
  {
    id: 'cris',
    title: 'Qui fait ce bruit ?',
    icon: '👂',
    kind: 'earn',
    skill: { id: 'animaux', label: 'Reconnaître les animaux', levels: ['2 animaux de la ferme', '3 animaux de la ferme', '3 animaux, ferme et monde'] },
    load: lazy(() => import('../games/cris/game')),
  },
  {
    id: 'montre-moi',
    title: 'Montre-moi',
    icon: '👉',
    kind: 'earn',
    skill: {
      id: 'vocabulaire',
      label: 'Vocabulaire (objets, visage)',
      levels: ['2 images : fruits, véhicules', '3 images de thèmes différents ; nez, yeux, bouche', '3 images du même thème ; + les oreilles'],
    },
    load: lazy(() => import('../games/montre-moi/game')),
  },
  {
    id: 'emotions',
    title: 'Qui est content ?',
    icon: '😀',
    kind: 'earn',
    skill: { id: 'emotions', label: 'Reconnaître les émotions', levels: ['Content ou triste', '+ en colère, surpris', 'Toutes les émotions'] },
    load: lazy(() => import('../games/emotions/game')),
  },
  {
    id: 'piano',
    title: 'Le piano des animaux',
    icon: '🎹',
    kind: 'fun',
    price: 1,
    load: lazy(() => import('../games/piano/game')),
  },
  {
    id: 'coloriage',
    title: 'Coloriage magique',
    icon: '🖍️',
    kind: 'fun',
    price: 1,
    load: lazy(() => import('../games/coloriage/game')),
  },
  {
    id: 'lavage',
    title: 'Lavage de voiture',
    icon: '🧽',
    kind: 'fun',
    price: 1,
    load: lazy(() => import('../games/lavage/game')),
  },
  {
    id: 'autocollants',
    title: "L'album d'autocollants",
    icon: '📒',
    kind: 'fun',
    price: 1,
    load: lazy(() => import('../games/autocollants/game')),
  },
  {
    id: 'food-truck',
    title: 'Food truck',
    icon: '🍔',
    kind: 'fun',
    price: 1,
    load: lazy(() => import('../games/food-truck/game')),
  },
  {
    id: 'voiture',
    title: 'La voiture du dragon',
    icon: '🚗',
    kind: 'fun',
    price: 1,
    load: lazy(() => import('../games/voiture/game')),
  },
  {
    id: 'foot',
    title: 'Les tirs au but',
    icon: '⚽',
    kind: 'fun',
    price: 1,
    load: lazy(() => import('../games/foot/game')),
  },
  {
    id: 'courses',
    title: 'Les courses de Petit Dragon',
    icon: '🛒',
    kind: 'fun',
    price: 1,
    skill: {
      id: 'courses',
      label: 'Faire les courses avec une liste',
      levels: ['Trois ingrédients', 'Quatre ingrédients', 'La recette entière', 'Deux exemplaires à compter', 'La liste de mémoire'],
    },
    load: lazy(() => import('../games/courses/game')),
  },
];

export function gameById(id: string): GameEntry | undefined {
  return GAMES.find((g) => g.id === id);
}

export async function loadGame(id: string): Promise<GameModule | undefined> {
  const entry = gameById(id);
  return entry ? entry.load() : undefined;
}
