import { expect, test } from '@playwright/test';

// Fumée : choisir la voiture, la frotter en zigzag (souris = un doigt qui glisse) jusqu'à 90 %,
// elle brille, la partie finit. Le zigzag part du coin : hors de la boîte arrondie, il doit
// quand même frotter en y entrant.
test('lavage : une voiture toute propre', async ({ page }) => {
  await page.goto('./?test&seed=1&game=lavage');
  await page.locator('.choice[data-id="voiture"]').tap();
  const cv = page.locator('canvas.lav-mud');
  await expect(cv).toBeVisible();
  await page.waitForTimeout(400); // fin de l'animation d'entrée de la boîte
  const box = (await cv.boundingBox())!;
  await page.mouse.move(box.x + 2, box.y + 2);
  await page.mouse.down();
  for (let row = 0, y = 0; y <= box.height; y += box.height / 9, row++) {
    const [a, b] = row % 2 ? [box.width - 2, 2] : [2, box.width - 2];
    await page.mouse.move(box.x + a, box.y + y, { steps: 2 });
    await page.mouse.move(box.x + b, box.y + y, { steps: 8 });
  }
  await page.mouse.up();
  // (en mode test, la brillance passe trop vite pour être attrapée : on attend la fin)
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 8000 });
});
