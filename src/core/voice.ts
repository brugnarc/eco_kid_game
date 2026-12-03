// La voix du téléphone (speechSynthesis fr-FR), reprise du memory d'origine :
// - choix d'une voix fr-FR au chargement et à `voiceschanged` ;
// - `cancel()` avant chaque phrase (Chrome Android avale parfois un speak() qui suit
//   immédiatement cancel() : petit délai dans ce cas) ;
// - une file d'attente pour enchaîner des phrases ;
// - `count(n)` compte « un… deux… trois… » avec un rythme lent, un rappel par nombre.
// Aucun jeu ne touche speechSynthesis directement : tout passe par ici.

import { dur } from './time';

const NUMBERS = [
  'zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix',
  'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt',
];

/** Le nombre en toutes lettres (jusqu'à 20, au-delà en chiffres). */
export function numberWord(n: number): string {
  return NUMBERS[n] ?? String(n);
}

const TTS = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
let frVoice: SpeechSynthesisVoice | null = null;
let muted = false;
let token = 0; // change à chaque say() : annule la file en cours
const queueList: string[] = [];
let busy = false;

/** Historique des phrases (les tests de fumée le lisent). */
export const spoken: string[] = [];

function pickVoice(): void {
  try {
    const vs = speechSynthesis.getVoices();
    frVoice = vs.find((v) => /^fr[-_]FR/i.test(v.lang)) ?? vs.find((v) => /^fr/i.test(v.lang)) ?? null;
  } catch {
    frVoice = null;
  }
}

if (TTS) {
  pickVoice();
  try {
    speechSynthesis.addEventListener('voiceschanged', pickVoice);
  } catch {
    /* vieux navigateurs */
  }
}

/** Durée estimée d'une phrase, au cas où `onend` ne vient jamais (ça arrive). */
function estimate(text: string): number {
  return 700 + text.length * 75;
}

function speakNow(text: string): Promise<void> {
  spoken.push(text);
  if (spoken.length > 50) spoken.shift();
  if (muted || !TTS) return new Promise((r) => setTimeout(r, dur(Math.min(estimate(text), 1200))));
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        resolve();
      }
    };
    try {
      const s = speechSynthesis;
      const wasSpeaking = s.speaking || s.pending;
      if (wasSpeaking) s.cancel();
      s.resume();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'fr-FR';
      u.rate = 0.85;
      u.pitch = 1.2;
      if (frVoice) u.voice = frVoice;
      u.onend = finish;
      u.onerror = finish;
      setTimeout(() => s.speak(u), wasSpeaking ? 60 : 0);
    } catch {
      finish();
    }
    setTimeout(finish, Math.max(dur(estimate(text)), 200));
  });
}

async function drain(my: number): Promise<void> {
  if (busy) return;
  busy = true;
  while (queueList.length && my === token) {
    await speakNow(queueList.shift()!);
  }
  busy = false;
}

/** Dit une phrase tout de suite (coupe ce qui se disait et vide la file). */
export function say(text: string): Promise<void> {
  token++;
  queueList.length = 0;
  busy = false;
  return speakNow(text);
}

/**
 * Ajoute une phrase après celles en cours.
 * NB : jamais d'export nommé `then` dans un module — il deviendrait « thenable » et
 * tout `await import()` de ce module attendrait pour toujours.
 */
export function sayNext(text: string): void {
  queueList.push(text);
  void drain(token);
}

/** Se tait (et vide la file). */
export function stop(): void {
  token++;
  queueList.length = 0;
  busy = false;
  try {
    if (TTS) speechSynthesis.cancel();
  } catch {
    /* rien */
  }
}

/**
 * Compte de 1 à n, lentement. `onEach(i)` est appelé au moment où « i » est dit
 * (pour faire tomber une pièce, sauter un objet…). Rend une promesse à la fin.
 */
export async function count(n: number, onEach?: (i: number) => void, gapMs = 950): Promise<void> {
  const my = ++token;
  queueList.length = 0;
  for (let i = 1; i <= n; i++) {
    if (my !== token) return;
    onEach?.(i);
    void speakNow(numberWord(i));
    await new Promise((r) => setTimeout(r, dur(gapMs)));
  }
}

/** À appeler dans le premier geste de l'utilisateur (iOS n'autorise la voix qu'après). */
export function unlock(): void {
  if (!TTS) return;
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    speechSynthesis.speak(u);
    pickVoice();
  } catch {
    /* rien */
  }
}

/** Une phrase est-elle en train d’être dite ? */
export function isSpeaking(): boolean {
  return TTS && speechSynthesis.speaking;
}

export function setMuted(m: boolean): void {
  muted = m;
  if (m) stop();
}

export function isMuted(): boolean {
  return muted;
}
