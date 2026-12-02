import { expect, test } from '@playwright/test';

// Fumée : choisir le poisson, changer de couleur, peindre toutes les zones → galerie → fin.
test('coloriage : un dessin complet', async ({ page }) => {
  await page.goto('./?test&seed=1&game=coloriage');
  await page.locator('.choice[data-id="poisson"]').tap();
  const zones = page.locator('.col-zone');
  await expect(zones).toHaveCount(6);
  await page.locator('.col-swatch[data-color="bleu"]').tap();
  await expect(page.locator('.col-swatch.is-on')).toHaveAttribute('data-color', 'bleu');
  await page.locator('.col-zone[data-zone="queue"]').tap(); // un vrai toucher
  await expect(page.locator('.col-zone[data-zone="queue"]')).toHaveAttribute('data-color', 'bleu');
  // les zones recouvertes par d'autres : un clic clavier suffit (même chemin de code)
  const ids = await zones.evaluateAll((els) => els.map((e) => (e as SVGElement).dataset.zone!));
  for (const id of ids) await page.locator(`.col-zone[data-zone="${id}"]`).dispatchEvent('click');
  await expect(page.locator('.col-gallery')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('.col-frame.is-new')).toHaveCount(1);
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 8000 });
});
