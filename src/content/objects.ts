// Objets du quotidien par thème. `name` avec article, `plural` pour compter (« 3 pommes »).

export interface Thing {
  id: string;
  emoji: string;
  name: string;
  plural: string;
  /** Couleur principale (id de content/colors), quand elle est évidente. */
  color?: string;
  feminine?: boolean;
}

export const OBJECTS: Record<string, Thing[]> = {
  fruits: [
    { id: 'pomme', emoji: '🍎', name: 'la pomme', plural: 'pommes', color: 'rouge', feminine: true },
    { id: 'banane', emoji: '🍌', name: 'la banane', plural: 'bananes', color: 'jaune', feminine: true },
    { id: 'fraise', emoji: '🍓', name: 'la fraise', plural: 'fraises', color: 'rouge', feminine: true },
    { id: 'orange', emoji: '🍊', name: "l'orange", plural: 'oranges', color: 'orange', feminine: true },
    { id: 'raisin', emoji: '🍇', name: 'le raisin', plural: 'raisins', color: 'violet' },
    { id: 'poire', emoji: '🍐', name: 'la poire', plural: 'poires', color: 'vert', feminine: true },
    { id: 'cerise', emoji: '🍒', name: 'la cerise', plural: 'cerises', color: 'rouge', feminine: true },
  ],
  vehicules: [
    { id: 'voiture', emoji: '🚗', name: 'la voiture', plural: 'voitures', color: 'rouge', feminine: true },
    { id: 'bus', emoji: '🚌', name: 'le bus', plural: 'bus', color: 'jaune' },
    { id: 'tracteur', emoji: '🚜', name: 'le tracteur', plural: 'tracteurs', color: 'vert' },
    { id: 'avion', emoji: '✈️', name: "l'avion", plural: 'avions' },
    { id: 'bateau', emoji: '⛵', name: 'le bateau', plural: 'bateaux' },
    { id: 'train', emoji: '🚂', name: 'le train', plural: 'trains' },
    { id: 'velo', emoji: '🚲', name: 'le vélo', plural: 'vélos' },
    { id: 'pompiers', emoji: '🚒', name: 'le camion de pompiers', plural: 'camions de pompiers', color: 'rouge' },
  ],
  vetements: [
    { id: 'chaussette', emoji: '🧦', name: 'la chaussette', plural: 'chaussettes', feminine: true },
    { id: 'tshirt', emoji: '👕', name: 'le tee-shirt', plural: 'tee-shirts', color: 'bleu' },
    { id: 'chapeau', emoji: '👒', name: 'le chapeau', plural: 'chapeaux' },
    { id: 'casquette', emoji: '🧢', name: 'la casquette', plural: 'casquettes', color: 'bleu', feminine: true },
    { id: 'chaussure', emoji: '👟', name: 'la chaussure', plural: 'chaussures', feminine: true },
    { id: 'echarpe', emoji: '🧣', name: "l'écharpe", plural: 'écharpes', color: 'rouge', feminine: true },
  ],
  jouets: [
    { id: 'ballon', emoji: '⚽', name: 'le ballon', plural: 'ballons' },
    { id: 'nounours', emoji: '🧸', name: 'le nounours', plural: 'nounours', color: 'marron' },
    { id: 'toupie', emoji: '🪀', name: 'le yoyo', plural: 'yoyos' },
    { id: 'cube', emoji: '🧩', name: 'le puzzle', plural: 'puzzles' },
    { id: 'tambour', emoji: '🥁', name: 'le tambour', plural: 'tambours' },
    { id: 'ballon-baudruche', emoji: '🎈', name: 'le ballon rouge', plural: 'ballons rouges', color: 'rouge' },
  ],
  maison: [
    { id: 'lit', emoji: '🛏️', name: 'le lit', plural: 'lits' },
    { id: 'chaise', emoji: '🪑', name: 'la chaise', plural: 'chaises', feminine: true },
    { id: 'cuillere', emoji: '🥄', name: 'la cuillère', plural: 'cuillères', feminine: true },
    { id: 'tasse', emoji: '☕', name: 'la tasse', plural: 'tasses', feminine: true },
    { id: 'cle', emoji: '🔑', name: 'la clé', plural: 'clés', color: 'jaune', feminine: true },
    { id: 'livre', emoji: '📕', name: 'le livre', plural: 'livres', color: 'rouge' },
    { id: 'bougie', emoji: '🕯️', name: 'la bougie', plural: 'bougies', feminine: true },
  ],
  nature: [
    { id: 'soleil', emoji: '☀️', name: 'le soleil', plural: 'soleils', color: 'jaune' },
    { id: 'fleur', emoji: '🌸', name: 'la fleur', plural: 'fleurs', color: 'rose', feminine: true },
    { id: 'arbre', emoji: '🌳', name: "l'arbre", plural: 'arbres', color: 'vert' },
    { id: 'etoile', emoji: '⭐', name: "l'étoile", plural: 'étoiles', color: 'jaune', feminine: true },
    { id: 'lune', emoji: '🌙', name: 'la lune', plural: 'lunes', color: 'jaune', feminine: true },
    { id: 'nuage', emoji: '☁️', name: 'le nuage', plural: 'nuages', color: 'blanc' },
  ],
  repas: [
    { id: 'gateau', emoji: '🎂', name: 'le gâteau', plural: 'gâteaux' },
    { id: 'poisson', emoji: '🐟', name: 'le poisson', plural: 'poissons', color: 'bleu' },
    { id: 'carotte', emoji: '🥕', name: 'la carotte', plural: 'carottes', color: 'orange', feminine: true },
    { id: 'pain', emoji: '🥖', name: 'le pain', plural: 'pains' },
    { id: 'fromage', emoji: '🧀', name: 'le fromage', plural: 'fromages', color: 'jaune' },
    { id: 'biscuit', emoji: '🍪', name: 'le biscuit', plural: 'biscuits', color: 'marron' },
  ],
};

/** « de pommes », « d'oranges », « de yoyos » (suit l'élision réelle de l'article). */
export function ofPlural(t: Thing): string {
  return t.name.startsWith("l'") ? `d'${t.plural}` : `de ${t.plural}`;
}

export const THEMES = Object.keys(OBJECTS);

/** Les parties du visage (jeu « Montre-moi ») : on les touche sur un visage dessiné. */
export const FACE_PARTS: { id: string; name: string }[] = [
  { id: 'nez', name: 'le nez' },
  { id: 'yeux', name: 'les yeux' },
  { id: 'bouche', name: 'la bouche' },
  { id: 'oreilles', name: 'les oreilles' },
];

// Objets des décors (album d'autocollants), à part d'OBJECTS : les créatures de la mer sont
// des animaux, elles brouilleraient les familles de l'intrus et des ombres.
export const SCENE_OBJECTS: Record<string, Thing[]> = {
  ferme: [
    { id: 'tracteur', emoji: '🚜', name: 'le tracteur', plural: 'tracteurs', color: 'vert' },
    { id: 'tournesol', emoji: '🌻', name: 'le tournesol', plural: 'tournesols', color: 'jaune' },
  ],
  espace: [
    { id: 'fusee', emoji: '🚀', name: 'la fusée', plural: 'fusées', feminine: true },
    { id: 'planete', emoji: '🪐', name: 'la planète', plural: 'planètes', feminine: true },
    { id: 'astronaute', emoji: '🧑‍🚀', name: "l'astronaute", plural: 'astronautes' },
    { id: 'soucoupe', emoji: '🛸', name: 'la soucoupe volante', plural: 'soucoupes volantes', feminine: true },
    { id: 'extraterrestre', emoji: '👽', name: "l'extraterrestre", plural: 'extraterrestres', color: 'vert' },
    { id: 'terre', emoji: '🌍', name: 'la Terre', plural: 'Terres', feminine: true },
    { id: 'comete', emoji: '☄️', name: 'la comète', plural: 'comètes', feminine: true },
    { id: 'satellite', emoji: '🛰️', name: 'le satellite', plural: 'satellites' },
    { id: 'lune', emoji: '🌙', name: 'la lune', plural: 'lunes', color: 'jaune', feminine: true },
    { id: 'etoile', emoji: '⭐', name: "l'étoile", plural: 'étoiles', color: 'jaune', feminine: true },
  ],
  mer: [
    { id: 'poisson-tropical', emoji: '🐠', name: 'le poisson', plural: 'poissons' },
    { id: 'pieuvre', emoji: '🐙', name: 'la pieuvre', plural: 'pieuvres', feminine: true },
    { id: 'crabe', emoji: '🦀', name: 'le crabe', plural: 'crabes', color: 'rouge' },
    { id: 'baleine', emoji: '🐳', name: 'la baleine', plural: 'baleines', color: 'bleu', feminine: true },
    { id: 'dauphin', emoji: '🐬', name: 'le dauphin', plural: 'dauphins', color: 'bleu' },
    { id: 'tortue', emoji: '🐢', name: 'la tortue', plural: 'tortues', color: 'vert', feminine: true },
    { id: 'requin', emoji: '🦈', name: 'le requin', plural: 'requins' },
    { id: 'coquillage', emoji: '🐚', name: 'le coquillage', plural: 'coquillages' },
    { id: 'crevette', emoji: '🦐', name: 'la crevette', plural: 'crevettes', color: 'orange', feminine: true },
    { id: 'bateau', emoji: '⛵', name: 'le bateau', plural: 'bateaux' },
  ],
};
