// Le prénom de l'enfant (zone parent). Le SEUL endroit qui le connaît : les phrases dites,
// l'écran de démarrage et le jeu des lettres passent par ici.

import { load, update } from './storage';
import type { Word } from '../content/words';

export function childName(): string {
  return load().settings.childName;
}

/** Garde lettres, espaces, tirets et apostrophes. Un prénom vide est ignoré. Rend le prénom retenu. */
export function setChildName(raw: string): string {
  const clean = raw.replace(/[^\p{L}' -]/gu, '').trim().slice(0, 14);
  if (clean) {
    update((d) => {
      d.settings.childName = clean;
    });
  }
  return childName();
}

/** « d'Arthur », « de Léo ». */
export function ofChild(): string {
  const n = childName();
  return /^[aeiouyh]/i.test(plain(n)) ? `d'${n}` : `de ${n}`;
}

function plain(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '');
}

/** Le prénom comme mot à épeler : capitales sans accents. */
export function childWord(): Word {
  const text = plain(childName()).toUpperCase().replace(/[^A-Z]/g, '') || 'MOI';
  return { id: 'prenom', text, spoken: childName(), emoji: '⭐' };
}
