// E8 — Les lettres : « Où est le A ? » parmi de grosses lettres capitales, en partant du prénom.
// Niveaux 3 et 4 : on cherche les lettres d'un mot (le prénom, puis PAPA et MAMAN), une par
// manche ; le mot s'affiche au-dessus, chaque lettre trouvée s'y allume, et quand il est
// complet il s'écrit en grand et est dit (« ARTHUR ! »).
// Suivi par lettre : le nom d'un choix est la lettre (zone parent : lettres sûres / à revoir).

import type { ChooseGame, ChoiceItem, Round } from '../../core/types';
import { LETTERS, WORDS, type Word } from '../../content/words';
import { childName, childWord } from '../../core/child';
import type { Rng } from '../../core/rng';
import { wordScene, letterVisual } from './scene';
import './lettres.css';

/** Lettres qui ne ressemblent pas du tout au A (niveau 1). */
const FAR_FROM_A = ['O', 'S', 'C', 'B', 'D', 'G', 'U'];
/** Paires qu'un petit confond : jamais ensemble aux niveaux 1 et 2, ni dans un même mot. */
const LOOKALIKE: Record<string, string> = {
  A: 'VMN', M: 'NW', N: 'MZH', W: 'M', P: 'RBF', R: 'PBK', B: 'PRD', E: 'F', F: 'EP', O: 'QCDG', Q: 'O',
  C: 'GO', G: 'CO', U: 'V', V: 'UY', I: 'LJT', L: 'IT', H: 'N', K: 'R', D: 'O', Y: 'V', Z: 'N', T: 'IL',
  J: 'I', S: 'Z', X: 'K',
};
/** Manches par partie (core/session.ts). */
const ROUNDS = 5;
const ALPHABET = LETTERS.map((l) => l.letter);

/** Une suite de mots par niveau (niveaux 3 et 4). Une manche = une lettre distincte du mot. */
function wordsOf(level: number): Word[] {
  const byId = (id: string) => WORDS.find((w) => w.id === id)!;
  if (level === 3) return [childWord()];
  return [byId('papa'), byId('maman')];
}

/** Les étapes d'un niveau à mots : [mot, lettre] dans l'ordre (ARTHUR → A, R, T, H, U). */
export function steps(level: number): { word: Word; letter: string }[] {
  return wordsOf(level).flatMap((word) => [...new Set(word.text.split(''))].map((letter) => ({ word, letter })));
}

export const LEVELS = [
  { choices: 2, label: 'La première lettre du prénom, parmi 2' },
  { choices: 3, label: 'Les 3 premières lettres du prénom' },
  { choices: 3, label: 'Tout le prénom' },
  { choices: 3, label: 'Les lettres de PAPA et MAMAN' },
];

export interface LetterRound extends Round {
  level: number;
  /** Étape dans `steps(level)` (niveaux à mots). */
  step: number;
}

const say = (letter: string) => LETTERS.find((l) => l.letter === letter)?.say ?? letter;

function distractors(rng: Rng, target: string, n: number, pool: string[]): string[] {
  const avoid = new Set([target, ...(LOOKALIKE[target] ?? '').split('')]);
  return rng.sample(pool.filter((l) => !avoid.has(l)), n);
}

function choice(letter: string): ChoiceItem {
  return { id: letter, name: letter, visual: letterVisual(letter) };
}

const game: ChooseGame = {
  type: 'choose',
  id: 'lettres',
  title: 'Les lettres',
  icon: '🔤',
  kind: 'earn',
  look: 'card',
  skill: { id: 'lettres', label: 'Reconnaître les lettres', levels: LEVELS.map((l) => l.label) },

  makeRound(level, rng, previous): Round {
    const lv = Math.min(Math.max(level, 1), LEVELS.length);
    const n = LEVELS[lv - 1].choices;
    const prev = previous as LetterRound | undefined;

    if (lv <= 2) {
      // les premières lettres du prénom (complétées par PAM pour un prénom très court)
      const first = [...new Set(`${childWord().text}PAM`)].slice(0, 3);
      const targets = lv === 1 ? [first[0]] : first.filter((l) => l !== prev?.answer);
      const answer = rng.pick(targets);
      const others = lv === 1 && answer === 'A' ? rng.sample(FAR_FROM_A, n - 1) : distractors(rng, answer, n - 1, ALPHABET);
      const r: LetterRound = {
        level: lv,
        step: 0,
        prompt: `Où est le ${say(answer)} ?`,
        choices: rng.shuffle([answer, ...others]).map(choice),
        answer,
        praise: answer === first[0] ? `C'est le ${say(answer)} ! ${say(answer)} comme ${childName()} !` : `C'est le ${say(answer)} !`,
      };
      return r;
    }

    // niveaux à mots : on reprend là où la manche précédente s'est arrêtée
    const all = steps(lv);
    // (prénom long : ses premières lettres sont déjà trouvées, pour finir le mot en 5 manches)
    const step = prev && prev.level === lv ? (prev.step + 1) % all.length : Math.max(0, all.length - ROUNDS);
    const { word, letter } = all[step];
    const found = all.filter((s, i) => s.word === word && i < step).map((s) => s.letter);
    const complete = step === all.length - 1 || all[step + 1].word !== word;
    const outside = ALPHABET.filter((l) => !word.text.includes(l));
    const others = distractors(rng, letter, n - 1, outside);
    const { scene, onWin } = wordScene(word, found, letter, complete);
    const r: LetterRound = {
      level: lv,
      step,
      prompt: `Où est le ${say(letter)} ?`,
      scene,
      onWin,
      choices: rng.shuffle([letter, ...others]).map(choice),
      answer: letter,
      praise: complete ? `C'est le ${say(letter)} ! ${word.spoken} !` : `C'est le ${say(letter)} !`,
    };
    return r;
  },
};

export default game;
