import { expect, test, type Page } from '@playwright/test';

/** Un coin du but, en pixels de la page (à 8 % des bords de l'intérieur du but). */
async function corner(page: Page, i: number): Promise<{ x: number; y: number }> {
  const g = (await page.locator('.fo-goal-zone').boundingBox())!;
  const right = i % 2 === 1;
  const bottom = i % 4 >= 2;
  return { x: g.x + g.width * (right ? 0.92 : 0.08), y: g.y + g.height * (bottom ? 0.85 : 0.15) };
}

// Fumée : 5 touchers dans les coins du but, chaque tir est compté, l'écran de fin arrive.
test('foot : cinq tirs dans les coins', async ({ page }) => {
  await page.goto('./?test&speed=0.05&seed=2&game=foot');
  const wrap = page.locator('.fo-wrap');
  for (let i = 0; i < 5; i++) {
    await expect(wrap).toHaveAttribute('data-state', 'aim');
    const p = await corner(page, i);
    await page.touchscreen.tap(p.x, p.y);
    await expect(page.locator('.fo-dot.is-goal, .fo-dot.is-save')).toHaveCount(i + 1);
  }
  await expect(wrap).toHaveAttribute('data-state', 'end');
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 15000 });
  const spoken = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.join(' | '));
  expect(spoken).toMatch(/But !/);
});

// Sans aucun toucher pendant 10 s (temps du jeu), la main montre un coin et la voix redit la consigne.
test("foot : sans toucher, la main d'aide", async ({ page }) => {
  await page.goto('./?test&seed=3&game=foot');
  await expect(page.locator('.fo-wrap')).toHaveAttribute('data-state', 'aim');
  await expect(page.locator('.fo-hand.is-on')).toBeVisible({ timeout: 2000 });
  const hand = (await page.locator('.fo-hand').boundingBox())!;
  const goal = (await page.locator('.fo-goal-zone').boundingBox())!;
  expect(hand.x > goal.x && hand.x < goal.x + goal.width).toBe(true);
  const spoken = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken);
  expect(spoken.filter((s) => s.includes('Touche le but pour tirer')).length).toBeGreaterThanOrEqual(2);
});
