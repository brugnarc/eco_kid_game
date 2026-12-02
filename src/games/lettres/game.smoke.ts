import { expect, test } from '@playwright/test';

// Fumée : le jeu se charge, 5 manches se jouent par taps, la fin donne des pièces.
test('lettres : une partie complète', async ({ page }) => {
  await page.goto('./?test&seed=3&game=lettres');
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

// Niveau 3 (ARTHUR) : chaque lettre trouvée s'allume dans le mot, le mot complet s'écrit en grand.
test('lettres : ARTHUR s\'épelle et s\'écrit en grand', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('arthur-jeux', JSON.stringify({
      version: 1, coins: 0, day: '', earnedToday: 0,
      settings: { dailyCap: 10, defaultReward: 2, defaultPrice: 1, games: {} },
      skills: { lettres: { level: 3, streak: 0, items: {} } },
    }));
  });
  await page.goto('./?test&seed=3&game=lettres');
  const letters: string[] = [];
  for (let i = 0; i < 5; i++) {
    const board = page.locator('.choices[data-answer]');
    await expect(board).toHaveCount(1);
    await expect(page.locator('.lt-slot.is-found')).toHaveCount(i === 0 ? 0 : i + (i >= 2 ? 1 : 0));
    const answer = (await board.getAttribute('data-answer'))!;
    letters.push(answer);
    await board.locator(`.choice[data-id="${answer}"]`).tap({ force: true });
    if (i === 4) await expect(page.locator('.lt-big')).toHaveCount(1);
    await expect(page.locator('.star.is-on')).toHaveCount(i + 1);
  }
  expect(letters.join('')).toBe('ARTHU');
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 8000 });
});
