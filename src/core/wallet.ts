// La tirelire : solde, gagner (sans limite par jour), payer, réglages par jeu.

import { load, update, type GameSettings } from './storage';

export function today(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export function balance(): number {
  return load().coins;
}

export function earnedToday(now: Date = new Date()): number {
  const d = load();
  return d.day === today(now) ? d.earnedToday : 0;
}

/** Ajoute `n` pièces (aucune limite par jour, décision de Rudy du 2 déc.). Rend le nombre gagné. */
export function earn(n: number, now: Date = new Date()): number {
  if (!Number.isFinite(n)) return 0;
  let got = 0;
  update((d) => {
    const t = today(now);
    if (d.day !== t) {
      d.day = t;
      d.earnedToday = 0;
    }
    got = Math.max(0, Math.round(n));
    d.earnedToday += got;
    d.coins += got;
  });
  return got;
}

export function canPay(n: number): boolean {
  return Number.isFinite(n) && n >= 0 && load().coins >= n;
}

/** Retire `n` pièces si le solde suffit. */
export function pay(n: number): boolean {
  if (!canPay(n)) return false;
  const cost = Math.round(n);
  update((d) => {
    d.coins -= cost;
  });
  return true;
}

/** Zone parent : ajouter (ou retirer, n < 0) des pièces. */
export function adjust(n: number): number {
  if (!Number.isFinite(n)) return balance();
  return update((d) => {
    d.coins = Math.max(0, Math.round(d.coins + n));
  }).coins;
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
