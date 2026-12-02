import { expect, test } from '@playwright/test';

// Fumée : le jeu se charge, 5 manches se jouent par taps, la fin donne des pièces.
test('éclate le chiffre : une partie complète', async ({ page }) => {
  await page.goto('./?test&seed=3&game=eclate-chiffre');
  for (let i = 0; i < 5; i++) {
    const board = page.locator('.choices[data-answer]');
    await expect(board).toHaveCount(1);
    const answer = await board.getAttribute('data-answer');
    // à la première manche, une erreur d'abord (le jeu ne doit rien casser), puis la bonne réponse
    if (i === 0) await board.locator(`.choice:not([data-id="${answer}"])`).first().tap({ force: true });
    await board.locator(`.choice[data-id="${answer}"]`).tap({ force: true });
    await expect(page.locator('.star.is-on')).toHaveCount(i + 1);
  }
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('.end-screen .coin-pile')).toHaveAttribute('data-coins', '2');
});
