import { expect, test } from '@playwright/test';

// Fumée : trois comptes à rebours, trois appuis sur le bouton rouge, trois décollages, fin.
test('fusée : trois lancements', async ({ page }) => {
  await page.goto('./?test&seed=1&game=fusee');
  const wrap = page.locator('.fu-wrap');
  for (let i = 1; i <= 3; i++) {
    await expect(wrap).toHaveClass(/is-armed/, { timeout: 5000 });
    await page.locator('.fu-go').tap({ force: true }); // il pulse : jamais « stable »
    await expect(wrap).toHaveAttribute('data-launches', String(i), { timeout: 5000 });
  }
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 8000 });
  const spoken = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.join(' | '));
  expect(spoken).toContain('cinq…');
});
