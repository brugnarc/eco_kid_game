import { expect, test, type Page } from '@playwright/test';

/** Joue 5 manches : images (`.choice`) ou visage (`.mm-part`), une erreur d'abord à la 1re. */
async function playFive(page: Page) {
  const kinds: string[] = [];
  for (let i = 0; i < 5; i++) {
    const board = page.locator('[data-answer]');
    await expect(board).toHaveCount(1);
    const answer = await board.getAttribute('data-answer');
    const face = (await board.locator('.mm-part').count()) > 0;
    kinds.push(face ? 'visage' : 'images');
    // visage : on touche la zone de toucher elle-même (les deux oreilles ont leur centre au milieu du nez)
    const sel = face ? '.mm-part' : '.choice';
    const hit = face ? ' .mm-hit' : '';
    if (i === 0) await board.locator(`${sel}:not([data-id="${answer}"])${hit}`).first().tap();
    await board.locator(`${sel}[data-id="${answer}"]${hit}`).first().tap();
    await expect(page.locator('.star.is-on')).toHaveCount(i + 1);
  }
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('.end-screen .coin-pile')).toHaveAttribute('data-coins', '2');
  return kinds;
}

test('montre-moi : une partie complète (images)', async ({ page }) => {
  await page.goto('./?test&seed=3&game=montre-moi');
  expect(await playFive(page)).not.toContain('visage');
});

// Niveau 3 : des manches « visage » (on touche la partie demandée) se mêlent aux images.
test('montre-moi : le visage au niveau 3', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('arthur-jeux', JSON.stringify({
      version: 1, coins: 0, day: '', earnedToday: 0,
      settings: { dailyCap: 10, defaultReward: 2, defaultPrice: 1, games: {} },
      skills: { vocabulaire: { level: 3, streak: 0, items: {} } },
    }));
  });
  await page.goto('./?test&seed=1&game=montre-moi');
  expect(await playFive(page)).toContain('visage');
});
