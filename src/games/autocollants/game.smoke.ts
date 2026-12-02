import { expect, test } from '@playwright/test';

// Fumée : choisir la mer, coller les 3 autocollants de la pochette (toucher l'un, toucher le
// décor), la partie finit et la page les garde pour la fois suivante.
test('autocollants : une pochette collée et gardée', async ({ page }) => {
  await page.goto('./?test&seed=1&game=autocollants');
  await page.locator('.choice[data-id="mer"]').tap();
  const scene = page.locator('.aut-scene.is-big');
  await expect(page.locator('.aut-slot')).toHaveCount(3);
  await expect(page.locator('.aut-slot.is-on')).toHaveCount(1);
  // la pochette arrive en glissant : on retouche tant qu'elle bouge encore
  const third = page.locator('.aut-slot').nth(2);
  await expect(async () => {
    await third.tap({ force: true });
    await expect(third).toHaveClass(/is-on/, { timeout: 400 });
  }).toPass({ timeout: 6000 });
  for (const [x, y] of [[80, 60], [200, 120], [320, 90]]) {
    await scene.tap({ position: { x, y } });
    await page.waitForTimeout(300); // l'anti-rebond du toucher
  }
  // (en mode test la fin arrive aussitôt et vide la scène : on vérifie l'album juste après)
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 8000 });
  // l'album s'en souvient : la vignette de la mer montre les 3 autocollants
  await page.locator('[data-action="home"]').tap();
  await page.goto('./?test&seed=2&game=autocollants');
  await expect(page.locator('.choice[data-id="mer"] .aut-sticker')).toHaveCount(3);
});
