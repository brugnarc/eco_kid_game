// Le générateur de manches de « Montre-moi » (logique pure, testée par vitest).
// Deux sortes de manche : des images d'objets parmi lesquelles toucher la bonne, ou un
// visage dessiné dont on touche la partie demandée.

import type { Rng } from '../../core/rng';
import { FACE_PARTS, OBJECTS, type Thing } from '../../content/objects';

export const LEVELS = [
  { choices: 2, themes: ['fruits', 'vehicules'], sameTheme: false, face: [] as string[], label: '2 images : fruits, véhicules' },
  {
    choices: 3,
    themes: ['fruits', 'vehicules', 'vetements', 'maison'],
    sameTheme: false,
    face: ['nez', 'yeux', 'bouche'],
    label: '3 images de thèmes différents ; nez, yeux, bouche',
  },
  {
    choices: 3,
    themes: ['fruits', 'vehicules', 'vetements', 'maison'],
    sameTheme: true,
    face: ['nez', 'yeux', 'bouche', 'oreilles'],
    label: '3 images du même thème ; + les oreilles',
  },
];

/** Une manche sur quatre est un visage (dès qu'il y a des parties au niveau). */
export const FACE_CHANCE = 0.25;

export type MmRound =
  | { kind: 'objects'; prompt: string; praise: string; answer: string; choices: Thing[] }
  | { kind: 'face'; prompt: string; praise: string; answer: string; parts: string[] };

export function levelOf(level: number) {
  return LEVELS[Math.min(Math.max(level, 1), LEVELS.length) - 1];
}

export function makeRound(level: number, rng: Rng, previous?: MmRound): MmRound {
  const lv = levelOf(level);
  if (lv.face.length && previous?.kind !== 'face' && rng.next() < FACE_CHANCE) {
    const id = rng.pick(lv.face);
    const part = FACE_PARTS.find((p) => p.id === id)!;
    return { kind: 'face', prompt: `Montre-moi ${part.name}`, praise: `Voilà ${part.name} !`, answer: id, parts: lv.face };
  }
  const theme = rng.pick(lv.themes);
  const answer = rng.pick(OBJECTS[theme].filter((t) => t.id !== previous?.answer));
  const pool = lv.sameTheme
    ? OBJECTS[theme]
    : lv.themes.filter((t) => t !== theme).flatMap((t) => OBJECTS[t]);
  // jamais deux objets qui se ressemblent par le nom (deux « ballons »…)
  const others = rng.sample(pool.filter((t) => t.id !== answer.id && t.name !== answer.name), lv.choices - 1);
  return {
    kind: 'objects',
    prompt: `Montre-moi ${answer.name}`,
    praise: `C'est ${answer.name} !`,
    answer: answer.id,
    choices: rng.shuffle([answer, ...others]),
  };
}
