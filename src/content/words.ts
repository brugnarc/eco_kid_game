// Les mots d'Arthur et l'alphabet. `say` = comment la voix prononce la lettre seule.

export interface Word {
  id: string;
  text: string;
  /** Ce que dit la voix. */
  spoken: string;
  emoji: string;
}

export const WORDS: Word[] = [
  { id: 'arthur', text: 'ARTHUR', spoken: 'Arthur', emoji: '👦' },
  { id: 'papa', text: 'PAPA', spoken: 'Papa', emoji: '👨' },
  { id: 'maman', text: 'MAMAN', spoken: 'Maman', emoji: '👩' },
];

export const LETTERS: { letter: string; say: string }[] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((l) => ({
  letter: l,
  say: l === 'A' ? 'a' : l,
}));

/** Les lettres des mots d'Arthur, dans l'ordre où on les introduit. */
export const FIRST_LETTERS = ['A', 'R', 'T', 'H', 'U', 'P', 'M', 'N'];
