// Niveau par compétence. +1 après 5 réussites d'affilée, -1 après 3 erreurs dans une partie.
// Arthur ne voit rien de tout ça : il joue, le niveau suit.

import { load, update, type SkillState } from './storage';

export const UP_AFTER = 5;
export const DOWN_AFTER = 3;

export function skillState(skill: string): SkillState {
  return load().skills[skill] ?? { level: 1, streak: 0, items: {} };
}

export function levelOf(skill: string, maxLevel: number): number {
  return Math.min(maxLevel, Math.max(1, skillState(skill).level));
}

export function setLevel(skill: string, level: number): void {
  if (!Number.isFinite(level)) return;
  update((d) => {
    const s = (d.skills[skill] ??= { level: 1, streak: 0, items: {} });
    s.level = Math.max(1, Math.round(level));
    s.streak = 0;
  });
}

/**
 * Le suivi d'une partie. Une partie = une instance : les erreurs se comptent par partie.
 * `success()` = manche réussie du premier coup ; `error()` = une mauvaise réponse.
 */
export class SkillTracker {
  private errors = 0;
  constructor(
    readonly skill: string,
    readonly maxLevel: number,
  ) {}

  get level(): number {
    return levelOf(this.skill, this.maxLevel);
  }

  success(item?: string): void {
    update((d) => {
      const s = (d.skills[this.skill] ??= { level: 1, streak: 0, items: {} });
      s.level = Math.min(this.maxLevel, Math.max(1, s.level));
      s.streak += 1;
      if (item) (s.items[item] ??= { ok: 0, err: 0 }).ok += 1;
      if (s.streak >= UP_AFTER) {
        s.streak = 0;
        if (s.level < this.maxLevel) s.level += 1;
      }
    });
  }

  error(item?: string): void {
    this.errors += 1;
    const drop = this.errors >= DOWN_AFTER;
    if (drop) this.errors = 0;
    update((d) => {
      const s = (d.skills[this.skill] ??= { level: 1, streak: 0, items: {} });
      s.level = Math.min(this.maxLevel, Math.max(1, s.level));
      s.streak = 0;
      if (item) (s.items[item] ??= { ok: 0, err: 0 }).err += 1;
      if (drop && s.level > 1) s.level -= 1;
    });
  }
}
