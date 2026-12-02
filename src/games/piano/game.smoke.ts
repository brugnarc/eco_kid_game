import { expect, test } from '@playwright/test';

// Fumée : le piano se charge, une touche réagit, la bascule passe en notes, le concert finit seul.
test('piano : un concert complet', async ({ page }) => {
  await page.goto('./?test&speed=0.05&seed=1&game=piano');
  const keys = page.locator('.pia-key');
  await expect(keys).toHaveCount(8);
  await keys.nth(2).tap();
  await expect(page.locator('.pia-wrap')).toHaveAttribute('data-last', '2');
  await page.locator('.pia-toggle').tap();
  await expect(page.locator('.pia-wrap')).toHaveAttribute('data-mode', 'notes');
  await keys.nth(5).tap();
  await expect(page.locator('.pia-wrap')).toHaveAttribute('data-last', '5');
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 12000 });
});
