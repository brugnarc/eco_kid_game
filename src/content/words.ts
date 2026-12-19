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

const LETTER_SAY: Record<string, string> = {
  A: 'a', B: 'bé', C: 'cé', D: 'dé', E: 'e', F: 'effe', G: 'gé', H: 'hache',
  I: 'i', J: 'ji', K: 'ka', L: 'elle', M: 'emme', N: 'enne', O: 'o', P: 'pé',
  Q: 'ku', R: 'erre', S: 'esse', T: 'té', U: 'u', V: 'vé', W: 'double vé',
  X: 'ixe', Y: 'i grec', Z: 'zède',
};

export const LETTERS: { letter: string; say: string }[] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((l) => ({
  letter: l,
  say: LETTER_SAY[l] ?? l,
}));
