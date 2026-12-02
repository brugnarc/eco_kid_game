import { expect, test } from '@playwright/test';

// Fumée : 5 manches où l'on donne le bon nombre d'aliments, la fin donne des pièces.
test("nourris l'animal : une partie complète", async ({ page }) => {
  await page.goto('./?test&seed=3&game=nourris');
  const wrap = page.locator('.nr-wrap');
  for (let i = 1; i <= 5; i++) {
    await expect(wrap).toHaveAttribute('data-round', String(i));
    await expect(wrap).toHaveAttribute('data-given', '0');
    const n = Number(await wrap.getAttribute('data-target'));
    for (let k = 0; k < n; k++) await page.locator('.nr-item:not(.is-gone)').first().tap({ force: true });
    await expect(page.locator('.star.is-on')).toHaveCount(i, { timeout: 5000 });
  }
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('.end-screen .coin-pile')).toHaveAttribute('data-coins', '2');
  const spoken = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.join(' | '));
  expect(spoken).toMatch(/veut/);
});
