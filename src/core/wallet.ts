// La tirelire : solde, gagner (avec plafond du jour), payer, réglages par jeu.

import { load, update, type GameSettings } from './storage';

export function today(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export function balance(): number {
  return load().coins;
}

/** Ce qui reste gagnable aujourd'hui. */
export function remainingToday(now: Date = new Date()): number {
  const d = load();
  const earned = d.day === today(now) ? d.earnedToday : 0;
  return Math.max(0, d.settings.dailyCap - earned);
}

export function earnedToday(now: Date = new Date()): number {
  const d = load();
  return d.day === today(now) ? d.earnedToday : 0;
}

/** Ajoute jusqu'à `n` pièces sans dépasser le plafond du jour. Rend le nombre réellement gagné. */
export function earn(n: number, now: Date = new Date()): number {
  let got = 0;
  update((d) => {
    const t = today(now);
    if (d.day !== t) {
      d.day = t;
      d.earnedToday = 0;
    }
    got = Math.max(0, Math.min(n, d.settings.dailyCap - d.earnedToday));
    d.earnedToday += got;
    d.coins += got;
  });
  return got;
}

export function canPay(n: number): boolean {
  return load().coins >= n;
}

/** Retire `n` pièces si le solde suffit. */
export function pay(n: number): boolean {
  if (!canPay(n)) return false;
  update((d) => {
    d.coins -= n;
  });
  return true;
}

/** Zone parent : ajouter (ou retirer, n < 0) des pièces, hors plafond. */
export function adjust(n: number): number {
  return update((d) => {
    d.coins = Math.max(0, d.coins + n);
  }).coins;
}

export function dailyCap(): number {
  return load().settings.dailyCap;
}

export function setDailyCap(n: number): void {
  update((d) => {
    d.settings.dailyCap = Math.max(0, Math.round(n));
  });
}

export function gameSettings(id: string): GameSettings {
  return load().settings.games[id] ?? {};
}

export function setGameSettings(id: string, patch: GameSettings): void {
  update((d) => {
    d.settings.games[id] = { ...(d.settings.games[id] ?? {}), ...patch };
  });
}

/** Gain d'un jeu pour gagner : réglage parent, sinon défaut du jeu, sinon défaut global. */
export function rewardOf(id: string, gameDefault?: number): number {
  return gameSettings(id).reward ?? gameDefault ?? load().settings.defaultReward;
}

/** Prix d'un jeu pour s'amuser. */
export function priceOf(id: string, gameDefault?: number): number {
  return gameSettings(id).price ?? gameDefault ?? load().settings.defaultPrice;
}
