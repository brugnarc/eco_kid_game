import { expect, test } from '@playwright/test';

// Fumée : le memory se charge, on retourne toutes les paires, la fin donne des pièces.
test('memory : une partie complète', async ({ page }) => {
  await page.goto('./?test&speed=0.05&seed=5&game=memory');
  const cards = page.locator('.mem-card');
  await expect(cards).toHaveCount(4); // niveau 1 : 2 paires
  await expect(page.locator('.mem-card.is-peek')).toHaveCount(0, { timeout: 5000 }); // fin de l'aperçu
  await page.waitForTimeout(150);
  const keys = await cards.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.k!));
  const done = new Set<string>();
  for (const k of keys) {
    if (done.has(k)) continue;
    done.add(k);
    const pair = page.locator(`.mem-card[data-k="${k}"]`);
    await pair.nth(0).tap({ force: true });
    await pair.nth(1).tap({ force: true });
    await expect(page.locator(`.mem-card.is-ok[data-k="${k}"]`)).toHaveCount(2);
  }
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('.end-screen .coin-pile')).toHaveAttribute('data-coins', '2');
});
