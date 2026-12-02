import { expect, test, type Page } from '@playwright/test';

// Fumée du socle : chaque numéro de fête s'ouvre et se ferme sans erreur ; le haut-parleur
// répète la consigne des jeux sur mesure (ctx.setPrompt).

/** Erreurs de page et erreurs console relevées pendant le test. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

test('fête : tous les numéros se jouent sans erreur', async ({ page }) => {
  test.setTimeout(90000);
  const errors = watchErrors(page);
  await page.goto('./?test');
  // la liste vient du code (serveur de dev) : un numéro ajouté est joué sans toucher ce test
  const ids = await page.evaluate(async () => {
    const url = '/src/mascot/celebrations/index.ts';
    const m = await import(/* @vite-ignore */ url);
    return (m.CELEBRATIONS as { id: string }[]).map((c) => c.id);
  });
  expect(ids.length).toBeGreaterThanOrEqual(10);
  for (const id of ids) {
    await page.goto(`./?test&celebrate=${id}`);
    await expect(page.locator(`.celebration[data-celebration="${id}"]`)).toBeAttached();
    await expect(page.locator('.celebration')).toHaveCount(0, { timeout: 15000 });
    expect(errors, `numéro ${id}`).toEqual([]);
  }
});

const spoken = (page: Page) => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.slice());

for (const id of ['nourris', 'montre-moi', 'piano', 'coloriage', 'autocollants', 'lavage']) {
  test(`${id} : le haut-parleur du socle répète la consigne`, async ({ page }) => {
    await page.goto(`./?test&seed=2&game=${id}`);
    await expect.poll(async () => (await spoken(page)).length).toBeGreaterThan(0);
    const first = (await spoken(page)).at(-1)!;
    await page.locator('.game-top .icon-btn').tap({ force: true });
    await expect.poll(async () => (await spoken(page)).length).toBeGreaterThan(1);
    expect((await spoken(page)).at(-1)).toBe(first);
  });
}
