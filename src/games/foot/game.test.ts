import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { BALL_FAR_R, BEAR_CENTER_Y, GOAL, SAVE_MAX, SWAY_MS, aimAt, bearAt, farCorner, isSaved, saveChance } from './logic';

const m = BALL_FAR_R;
const CORNERS = [
  { x: GOAL.left + m, y: GOAL.top + m },
  { x: GOAL.right - m, y: GOAL.top + m },
  { x: GOAL.left + m, y: GOAL.bottom - m },
  { x: GOAL.right - m, y: GOAL.bottom - m },
];

describe("la chance d'arrêt de l'ours", () => {
  it("vaut 0,8 au centre de l'ours et décroît avec la distance", () => {
    expect(saveChance(0)).toBeCloseTo(SAVE_MAX);
    expect(SAVE_MAX).toBe(0.8);
    let before = saveChance(0);
    for (let d = 5; d <= 500; d += 5) {
      const c = saveChance(d);
      expect(c).toBeLessThanOrEqual(before);
      before = c;
    }
    expect(saveChance(120)).toBeLessThan(0.6);
  });

  it("reste vers 0,05 contre les poteaux et dans les coins, où que soit l'ours", () => {
    for (let ms = 0; ms < SWAY_MS; ms += SWAY_MS / 40) {
      const bear = bearAt(ms);
      for (const p of [...CORNERS, { x: GOAL.left + m, y: BEAR_CENTER_Y }, { x: GOAL.right - m, y: BEAR_CENTER_Y }]) {
        const far = Math.abs(p.x - bear.x) > 300; // le poteau loin de l'ours
        const c = saveChance(Math.hypot(p.x - bear.x, p.y - bear.y));
        expect(c).toBeGreaterThanOrEqual(0.05);
        expect(c).toBeLessThan(far ? 0.051 : 0.1);
      }
    }
  });

  it('1000 tirs dans les coins : au moins 85 % de buts', () => {
    const rng = createRng(7);
    let goals = 0;
    for (let i = 0; i < 1000; i++) {
      const bear = bearAt(rng.next() * SWAY_MS);
      if (!isSaved(rng.pick(CORNERS), bear, rng)) goals++;
    }
    expect(goals).toBeGreaterThanOrEqual(850);
  });

  it("1000 tirs sur l'ours : au plus 30 % de buts", () => {
    const rng = createRng(11);
    let goals = 0;
    for (let i = 0; i < 1000; i++) {
      const bear = bearAt(rng.next() * SWAY_MS);
      const target = { x: bear.x + (rng.next() - 0.5) * 40, y: bear.y + (rng.next() - 0.5) * 40 };
      if (!isSaved(target, bear, rng)) goals++;
    }
    expect(goals).toBeLessThanOrEqual(300);
  });
});

describe('viser', () => {
  it('un toucher dans le but (ou juste à côté) vise un point du but ; ailleurs, rien', () => {
    const mid = { x: (GOAL.left + GOAL.right) / 2, y: (GOAL.top + GOAL.bottom) / 2 };
    expect(aimAt(mid)).toEqual(mid);
    const post = aimAt({ x: GOAL.left - 10, y: GOAL.top - 10 })!;
    expect(post).toEqual({ x: GOAL.left + m, y: GOAL.top + m });
    expect(aimAt({ x: mid.x, y: GOAL.bottom + 80 })).toBeNull();
    expect(aimAt({ x: 20, y: mid.y })).toBeNull();
  });

  it("la main d'aide montre un coin loin de l'ours", () => {
    for (let ms = 0; ms < SWAY_MS; ms += 100) {
      const bear = bearAt(ms);
      const c = farCorner(bear);
      expect(Math.abs(c.x - bear.x)).toBeGreaterThan(250);
      expect(aimAt(c)).toEqual(c);
    }
  });
});
