import { expect, test } from '@playwright/test';

// Fumée de l'accueil : étagères, tirelire, jeu trop cher voilé, paiement, zone parent.
test('accueil : un jeu trop cher est voilé et le dragon le dit', async ({ page }) => {
  await page.goto('./?test&coins=0');
  await page.locator('.shelf-earn .tile').first().waitFor();
  expect(await page.locator('.shelf-earn .tile').count()).toBeGreaterThanOrEqual(2);
  const billes = page.locator('.tile[data-game="billes"]');
  await expect(billes).toHaveClass(/is-locked/);
  await billes.tap();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.at(-1))).toBe('Il te manque une pièce !');
});

test('accueil : payer la course en touchant la tirelire', async ({ page }) => {
  await page.goto('./?test&coins=3');
  await page.locator('.tile[data-game="billes"]').tap();
  await page.locator('.payment .piggy').tap({ force: true });
  await expect(page.locator('canvas.billes-canvas')).toBeVisible({ timeout: 5000 });
});

test('zone parent : appui de 3 s dans le coin puis code parent', async ({ page }) => {
  await page.goto('./?test');
  const corner = page.locator('.parent-corner');
  const box = (await corner.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  await expect(page.locator('.pause-pad')).toBeVisible({ timeout: 3000 });
  await page.mouse.up();
  for (const n of '1234') {
    await page.locator('.pause-keys').getByRole('button', { name: n, exact: true }).tap();
    await page.waitForTimeout(100);
  }
  await expect(page.locator('.parent-panel')).toBeVisible({ timeout: 3000 });
  await expect(page.locator('.parent-panel')).toContainText('Gagné aujourd');
});
