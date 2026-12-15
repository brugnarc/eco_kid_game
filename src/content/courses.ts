/** Les lieux du village et les quantités que Papa Dragon demande à voix haute. */
export const VILLAGE = {
  potager: { name: 'le potager', stock: {
    laitue: 'une laitue', tomates: 'des tomates cerises', haricots: 'des haricots verts',
    oignon: 'un oignon', carotte: 'une carotte', concombre: 'un concombre', radis: 'des radis',
  } },
  verger: { name: 'le verger', stock: {
    pomme: 'une pomme', poire: 'une poire', cerises: 'des cerises', prune: 'une prune', peche: 'une pêche',
  } },
  poulailler: { name: 'le poulailler', stock: { oeuf: 'un œuf' } },
  ruche: { name: 'la ruche', stock: { miel: 'du miel' } },
  ferme: { name: 'la ferme', stock: { lait: 'du lait', beurre: 'du beurre', fromage: 'du fromage' } },
  boulangerie: { name: 'la boulangerie', stock: { pain: 'une baguette', croissant: 'un croissant', brioche: 'une brioche' } },
  epicerie: { name: "l'épicerie", stock: { farine: 'de la farine', sucre: 'du sucre', chocolat: 'du chocolat', riz: 'du riz', pates: 'des pâtes' } },
} as const;

export type Place = keyof typeof VILLAGE;
export type Food = { [K in Place]: keyof typeof VILLAGE[K]['stock'] }[Place];
export const PLACES = Object.keys(VILLAGE) as Place[];
export const stock = (place: Place) => Object.keys(VILLAGE[place].stock) as Food[];
export const source = (food: Food) => PLACES.find(p => food in VILLAGE[p].stock)!;
export const nameOf = (food: Food) => (VILLAGE[source(food)].stock as Record<string, string>)[food];

export interface Recipe {
  id: string;
  dish: string;
  foods: Food[];
  pair: Food;
  two: string;
}

export const RECIPES: Recipe[] = [
  { id: 'salade', dish: 'la grande salade', foods: ['tomates', 'laitue', 'haricots', 'oignon', 'oeuf'], pair: 'oeuf', two: 'deux œufs' },
  { id: 'crepes', dish: 'les crêpes au miel', foods: ['miel', 'farine', 'lait', 'oeuf'], pair: 'oeuf', two: 'deux œufs' },
  { id: 'tarte', dish: 'la tarte aux pommes', foods: ['pomme', 'beurre', 'farine', 'sucre'], pair: 'pomme', two: 'deux pommes' },
  { id: 'pique', dish: 'les sandwichs du pique-nique', foods: ['pain', 'fromage', 'laitue', 'tomates'], pair: 'pain', two: 'deux baguettes' },
  { id: 'gateau', dish: 'le gâteau au chocolat', foods: ['chocolat', 'oeuf', 'farine', 'beurre', 'sucre'], pair: 'oeuf', two: 'deux œufs' },
  { id: 'fruits', dish: 'la salade de fruits', foods: ['poire', 'cerises', 'pomme', 'peche', 'prune'], pair: 'poire', two: 'deux poires' },
];
