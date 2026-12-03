import { expect, test } from '@playwright/test';

// Fumée : une partie complète par taps, au rythme accéléré. Au premier plat, une erreur puis
// l'attente font venir l'indice sur la bonne cible ; ensuite on touche toujours la cible attendue.
test('food truck : trois clients servis', async ({ page }) => {
  await page.goto('./?test&seed=4&speed=0.05&game=food-truck');
  const kitchen = page.locator('.ft-kitchen');
  await expect(kitchen).toHaveAttribute('data-answer', /./);
  const first = (await kitchen.getAttribute('data-answer'))!;
  await kitchen.locator(`[data-id]:not([data-id="${first}"]) .ft-hit`).last().tap({ force: true });
  await expect(kitchen.locator(`[data-id="${first}"].is-hint`)).toHaveCount(1);
  await expect(page.locator('.ft-hand.is-on')).toHaveCount(1);
  await expect(kitchen).toHaveAttribute('data-answer', first); // une erreur ne change rien

  // la cible change très vite à ce rythme : les taps partent de la page elle-même
  await page.evaluate(() => {
    setInterval(() => {
      const id = document.querySelector<HTMLElement>('.ft-kitchen')?.dataset.answer;
      const hit = id && document.querySelector(`.ft-kitchen [data-id="${id}"] .ft-hit`);
      if (hit) hit.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, isPrimary: true, pointerType: 'touch' }));
    }, 40);
  });
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 20000 });
  const spoken = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.join(' | '));
  expect(spoken.match(/Miam ! Merci/g)).toHaveLength(3);
});
