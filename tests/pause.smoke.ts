import { expect, test, type Page } from '@playwright/test';

const openPad = async (page: Page) => {
  const box = (await page.locator('.parent-corner').boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  await expect(page.locator('.pause-pad')).toBeVisible();
  await page.mouse.up();
};
const type = async (page: Page, code: string) => {
  for (const n of code) {
    await page.locator('.pause-keys').getByRole('button', { name: n, exact: true }).tap();
    await page.waitForTimeout(100);
  }
};

test('temps écoulé : seul le bon code rouvre les jeux, recharger ne suffit pas', async ({ page }) => {
  await page.goto('./?test&played=30');
  await expect(page.locator('.pause')).toBeVisible();
  await expect(page.locator('.tile')).toHaveCount(0);
  await page.goto('./?test');
  await expect(page.locator('.pause')).toBeVisible();

  await openPad(page);
  await type(page, '9999');
  await expect(page.locator('.pause')).toBeVisible();
  await type(page, '1234');
  await expect(page.locator('.pause')).toHaveCount(0);
  await expect(page.locator('.tile').first()).toBeVisible();
});

test('en pleine partie : rappel dit, la partie peut finir, puis le dragon se couche', async ({ page }) => {
  await page.clock.install();
  await page.goto('./?test&played=29.5&game=memory');
  await page.clock.runFor(20_000);
  const spoken = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.join(' '));
  expect(spoken).toContain('dernière partie');
  await page.clock.runFor(60_000); // temps écoulé : on peut finir
  await expect(page.locator('.game-screen')).toBeVisible();
  await page.clock.runFor(5 * 60_000);
  await expect(page.locator('.pause')).toBeVisible();
});

test('recharger la page garde le temps joué', async ({ page }) => {
  await page.goto('./?test&played=12');
  await page.locator('.tile').first().waitFor();
  await page.waitForTimeout(1500);
  await page.goto('./?test');
  await page.locator('.tile').first().waitFor();
  const ms = await page.evaluate(() => JSON.parse(localStorage['arthur-jeux']).play.ms as number);
  expect(ms).toBeGreaterThan(12 * 60_000 + 1000);
  expect(ms).toBeLessThan(13 * 60_000);
});
