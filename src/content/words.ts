// Les mots à épeler (le prénom vient de core/child.ts) et l'alphabet. `say` = comment la voix prononce la lettre seule.

export interface Word {
  id: string;
  text: string;
  /** Ce que dit la voix. */
  spoken: string;
  emoji: string;
}

export const WORDS: Word[] = [
  { id: 'papa', text: 'PAPA', spoken: 'Papa', emoji: '👨' },
  { id: 'maman', text: 'MAMAN', spoken: 'Maman', emoji: '👩' },
];

export const LETTERS: { letter: string; say: string }[] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((l) => ({
  letter: l,
  say: l === 'A' ? 'a' : l,
}));
