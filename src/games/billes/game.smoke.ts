import { expect, test } from '@playwright/test';

// Fumée : la course se charge, les billes partent, un toucher fait réagir ce qu'il touche
// (bille lâchée dans le vide, ou obstacle), la course finit d'elle-même (fin naturelle)
// et le bouton maison ramène à l'accueil.
test('billes : une course complète', async ({ page }) => {
  await page.goto('./?test&seed=1&game=billes');
  const cv = page.locator('canvas.billes-canvas');
  await cv.tap({ position: { x: 422, y: 40 } });
  await expect(cv).toHaveAttribute('data-last-tap', /.+/);
  await expect(cv).toHaveAttribute('data-drops', /[3-8]/);
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 8000 });
  await page.locator('[data-action="home"]').tap();
  await expect(page.locator('.home')).toBeVisible();
});
