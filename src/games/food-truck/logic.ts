// Les commandes et les étapes du food truck (logique pure). Un poste affiche exactement les
// cibles `targets` de l'étape en cours : une seule est la bonne, les autres tremblent.

import { ANIMALS, type Animal } from '../../content/animals';
import type { Rng } from '../../core/rng';

/** Les choix possibles de chaque plat : ce que le client demande, et comment la voix le dit. */
export const MENU = {
  burger: { said: 'un burger', options: { fromage: 'du fromage', salade: 'de la salade' } },
  frites: { said: 'des frites', options: { ketchup: 'du ketchup', mayo: 'de la mayonnaise' } },
  boisson: { said: 'à boire', options: { orange: "du jus d'orange", fraise: 'du sirop de fraise' } },
} as const;

export type Kind = keyof typeof MENU;
export const KINDS = Object.keys(MENU) as Kind[];

export interface Dish {
  kind: Kind;
  /** Une clé de `MENU[kind].options`. */
  option: string;
}

export interface Order {
  customer: Animal;
  dishes: Dish[];
}

export interface Step {
  /** Ce que fait le poste une fois la cible touchée (une action de stations.ts). */
  action: string;
  say: string;
  /** La cible attendue. */
  target: string;
  /** Toutes les cibles à l'écran pendant cette étape. */
  targets: string[];
  /** L'enfant doit regarder la commande pour savoir. */
  choice?: boolean;
}

/** Les clients : ceux dont l'emoji est un visage (accoudé au comptoir), avec un cri pour dire bonjour. */
const FACES = ['chat', 'chien', 'cochon', 'cheval', 'poule', 'lion', 'singe', 'grenouille', 'loup'];
export const CUSTOMERS = ANIMALS.filter((a) => FACES.includes(a.id));

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export const optionsOf = (kind: Kind): string[] => Object.keys(MENU[kind].options);

/** 3 clients différents : un plat, deux plats (les deux autres), puis le menu complet. */
export function makeOrders(rng: Rng): Order[] {
  const [a, b, c] = rng.shuffle(KINDS);
  const lists: Kind[][] = [[a], [b, c], rng.shuffle(KINDS)];
  return rng.sample(CUSTOMERS, lists.length).map((customer, i) => ({
    customer,
    dishes: lists[i].map((kind) => ({ kind, option: rng.pick(optionsOf(kind)) })),
  }));
}

/** « Le chat veut un burger, des frites et à boire ! » */
export function orderSaid({ customer, dishes }: Order): string {
  const names = dishes.map((d) => MENU[d.kind].said);
  const last = names.pop();
  return `${cap(customer.name)} veut ${names.length ? `${names.join(', ')} et ` : ''}${last} !`;
}

type Recipe = { pieces: string[]; steps: (Omit<Step, 'targets'> & { used?: boolean })[] };

/** Les étapes d'un plat. `used` : la cible n'en est plus une après cette étape. */
export function stepsOf({ kind, option }: Dish, customer: Animal): Step[] {
  const wants = `${cap(customer.name)} veut ${(MENU[kind].options as Record<string, string>)[option]} !`;
  const recipes: Record<Kind, Recipe> = {
    burger: {
      pieces: ['steak', 'pain', 'fromage', 'salade', 'chapeau'],
      steps: [
        { action: 'cuire', target: 'steak', say: 'Fais cuire le steak !' },
        { action: 'retourner', target: 'steak', say: 'Retourne le steak !' },
        { action: 'pain', target: 'pain', say: 'Prends le pain !', used: true },
        { action: 'poser', target: 'steak', say: 'Mets le steak sur le pain !', used: true },
        { action: 'garnir', target: option, say: wants, choice: true, used: true },
        { action: 'fermer', target: 'chapeau', say: 'Mets le pain du dessus !' },
      ],
    },
    frites: {
      pieces: ['patates', 'panier', 'ketchup', 'mayo'],
      steps: [
        { action: 'couper', target: 'patates', say: 'Coupe les pommes de terre !', used: true },
        { action: 'plonger', target: 'panier', say: 'Plonge les frites !' },
        { action: 'sortir', target: 'panier', say: 'Les frites sont dorées ! Sors-les !', used: true },
        { action: 'saucer', target: option, say: wants, choice: true },
      ],
    },
    boisson: {
      pieces: ['gobelet', 'orange', 'fraise', 'paille'],
      steps: [
        { action: 'gobelet', target: 'gobelet', say: 'Prends le gobelet !', used: true },
        { action: 'verser', target: option, say: wants, choice: true },
        { action: 'paille', target: 'paille', say: 'Mets la paille !' },
      ],
    },
  };
  let here = recipes[kind].pieces;
  return recipes[kind].steps.map(({ used, ...s }) => {
    const step = { ...s, targets: here };
    if (used) here = here.filter((t) => t !== s.target);
    return step;
  });
}
