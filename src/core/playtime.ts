// Le temps de jeu par session (réglé dans la zone parent, 30 min par défaut).
// - Seul le temps passé appli ouverte et écran allumé compte (main.ts appelle addPlay).
// - Temps écoulé : l'accueil est remplacé par l'écran de pause (screens/pause.ts), qui ne
//   s'ouvre qu'avec le code. Fermer et rouvrir l'appli ne remet rien à zéro.
// - La partie en cours peut se finir, dans la limite de GRACE_MIN.
// - Une vraie pause (BREAK_MIN sans jouer) avant la fin du temps ouvre une nouvelle session.

import { load, update } from './storage';

export const PARENT_CODE = '1234';
export const GRACE_MIN = 5;
export const BREAK_MIN = 60;
const MIN = 60_000;

/** Code parental actuel (4 chiffres, réglable dans la zone parent). */
export function parentCode(): string {
  const c = load().settings.parentCode;
  return /^\d{4}$/.test(c) ? c : PARENT_CODE;
}

/** Change le code parental (4 chiffres requis). Rend vrai si accepté. */
export function setParentCode(code: string): boolean {
  const clean = code.replace(/\D/g, '');
  if (clean.length !== 4) return false;
  update((d) => {
    d.settings.parentCode = clean;
  });
  return true;
}

/** Minutes par session ; 0 = sans limite. */
export function sessionMinutes(): number {
  return load().settings.sessionMinutes;
}

export function setSessionMinutes(n: number): void {
  if (!Number.isFinite(n)) return;
  update((d) => {
    d.settings.sessionMinutes = Math.max(0, Math.round(n));
  });
}

/** Temps déjà joué dans la session, en ms. */
export function playedMs(): number {
  return load().play.ms;
}

export function isExpired(): boolean {
  const limit = sessionMinutes();
  return limit > 0 && playedMs() >= limit * MIN;
}

/** Réinitialise le temps joué si une vraie pause (> BREAK_MIN) a eu lieu avant expiration. */
export function checkBreak(now: number = Date.now()): void {
  if (isExpired()) return;
  const d = load();
  if (d.play.ms > 0 && d.play.lastAt > 0 && now - d.play.lastAt > BREAK_MIN * MIN) {
    update((s) => {
      s.play.ms = 0;
      s.play.lastAt = now;
    });
  }
}

/** Ajoute du temps joué. */
export function addPlay(ms: number, now: number = Date.now()): void {
  if (!Number.isFinite(ms)) return;
  const ended = isExpired();
  update((d) => {
    if (!ended && d.play.lastAt > 0 && now - d.play.lastAt > BREAK_MIN * MIN) d.play.ms = 0;
    d.play.ms += Math.max(0, ms);
    d.play.lastAt = now;
  });
}

/** La partie commencée à `startedAtMs` (temps joué) a-t-elle épuisé son délai pour finir ? */
export function graceOver(startedAtMs: number): boolean {
  return isExpired() && playedMs() - Math.max(sessionMinutes() * MIN, startedAtMs) >= GRACE_MIN * MIN;
}

/** Nouvelle session (code parent saisi ou remise à zéro en zone parent). */
export function restartSession(now: number = Date.now()): void {
  update((d) => {
    d.play.ms = 0;
    d.play.lastAt = now;
  });
}
