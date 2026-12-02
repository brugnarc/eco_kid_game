// Nourris l'animal — la partie pure (testée par vitest) : les décors, les manches, le compte
// des aliments donnés et les phrases dites. L'écran est dans game.ts.

import type { Rng } from '../../core/rng';
import { animalById } from '../../content/animals';
import { OBJECTS, type Thing } from '../../content/objects';
import { numberWord } from '../../core/voice';

/** Par niveau : combien l'animal peut demander (le jeu le plus important pour compter). */
export const LEVELS = [
  { min: 1, max: 3 },
  { min: 2, max: 5 },
  { min: 3, max: 10 },
];

/** Le plateau ne dépasse jamais 12 aliments (cibles ≥ 76 px sur un téléphone en paysage). */
export const TRAY_MAX = 12;

/** Celui qui mange : un animal (bouche) ou le gâteau (les bougies se posent dessus). */
export interface Eater {
  id: string;
  emoji: string;
  /** Avec son article : « la girafe ». */
  name: string;
  /** Cri joué quand il est content (fichier de content/animals). */
  sound?: string;
  /** 'mouth' : l'aliment disparaît dans la bouche ; 'top' : il se pose dessus (bougies). */
  kind: 'mouth' | 'top';
}

export interface Scene {
  id: string;
  eater: Eater;
  food: Thing;
}

function thing(id: string): Thing {
  for (const list of Object.values(OBJECTS)) {
    const t = list.find((x) => x.id === id);
    if (t) return t;
  }
  throw new Error(`objet inconnu : ${id}`);
}

function animalEater(id: string): Eater {
  const a = animalById(id);
  if (!a) throw new Error(`animal inconnu : ${id}`);
  return { id, emoji: a.emoji, name: a.name, sound: a.sound, kind: 'mouth' };
}

/** Les décors, en rotation. */
export const SCENES: Scene[] = [
  { id: 'girafe', eater: animalEater('girafe'), food: thing('pomme') },
  { id: 'lapin', eater: animalEater('lapin'), food: thing('carotte') },
  { id: 'chat', eater: animalEater('chat'), food: thing('poisson') },
  (() => {
    const g = thing('gateau');
    return { id: 'gateau', eater: { id: 'gateau', emoji: g.emoji, name: g.name, kind: 'top' as const }, food: thing('bougie') };
  })(),
];

export interface FeedRound {
  scene: Scene;
  /** Combien il en veut. */
  target: number;
  /** Combien il y en a sur le plateau (toujours plus : on peut en donner une de trop). */
  tray: number;
}

/** Une manche : un autre décor et un autre nombre que la précédente. */
export function makeRound(level: number, rng: Rng, previous?: FeedRound): FeedRound {
  const { min, max } = LEVELS[Math.min(Math.max(level, 1), LEVELS.length) - 1];
  const all = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const numbers = previous && all.length > 1 ? all.filter((n) => n !== previous.target) : all;
  const target = rng.pick(numbers);
  const scenes = previous ? SCENES.filter((s) => s.id !== previous.scene.id) : SCENES;
  const scene = rng.pick(scenes);
  const tray = Math.min(TRAY_MAX, target + rng.int(1, 3));
  return { scene, target, tray };
}

export type GiveResult = 'count' | 'full' | 'extra' | 'refused';

/**
 * Le compte d'une manche. `give()` à chaque aliment touché :
 * 'count' (un de plus), 'full' (le bon nombre est atteint), 'extra' (un de trop : il le rendra),
 * 'refused' (manche close, ou déjà un de trop en cours).
 */
export class Feeding {
  given = 0;
  extra = false;
  closed = false;
  constructor(readonly target: number) {}

  give(): GiveResult {
    if (this.closed) return 'refused';
    if (this.given < this.target) {
      this.given++;
      return this.given === this.target ? 'full' : 'count';
    }
    if (this.extra) return 'refused';
    this.extra = true;
    return 'extra';
  }

  /** L'animal a mangé : plus rien ne se donne. Rend vrai si la manche est sans faute. */
  close(): boolean {
    this.closed = true;
    return !this.extra;
  }
}

// ---------- Les phrases ----------

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** « pomme » depuis « la pomme ». */
function noun(t: Thing): string {
  return t.name.replace(/^(le |la |les |l')/, '');
}

/** Le mot du compte : « une » pour la première pomme, sinon « deux », « trois »… */
export function countWord(i: number, food: Thing): string {
  if (i === 1) return food.feminine ? 'une' : 'un';
  return numberWord(i);
}

/** « une pomme », « 3 pommes ». */
export function quantity(n: number, food: Thing): string {
  return n === 1 ? `${countWord(1, food)} ${noun(food)}` : `${n} ${food.plural}`;
}

/** « La girafe veut 3 pommes ! » */
export function promptOf(r: FeedRound): string {
  return `${cap(r.scene.eater.name)} veut ${quantity(r.target, r.scene.food)} !`;
}

/** « Oh ! J'en voulais 3 ! » */
export function tooManyOf(r: FeedRound): string {
  return `Oh ! J'en voulais ${r.target === 1 ? countWord(1, r.scene.food) : r.target} !`;
}

/** Ce qu'il dit en mangeant : « Trois pommes ! Miam miam ! » */
export function doneOf(r: FeedRound): string {
  const what = cap(r.target === 1 ? quantity(1, r.scene.food) : `${numberWord(r.target)} ${r.scene.food.plural}`);
  return r.scene.eater.kind === 'top' ? `${what} ! Joyeux anniversaire !` : `${what} ! Miam miam !`;
}
