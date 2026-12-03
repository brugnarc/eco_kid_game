import { expect, test } from '@playwright/test';

// Fumée : choisir un lieu, conduire par taps (avec une mauvaise flèche), voir la scène, finir.
test('voiture : un trajet par taps', async ({ page }) => {
  await page.goto('./?test&speed=0.07&seed=3&game=voiture');
  await page.locator('.vo-place[data-id="courses"]').tap();
  const tap = (side: string) => page.touchscreen.tap(side === 'left' ? 120 : 724, 220);
  // une mauvaise flèche au premier carrefour attrapé, puis les bonnes, et la main pour doubler
  let wrong = false;
  for (;;) {
    const at = await page.evaluate(() => {
      if (document.querySelector('.vo-scene, .end-screen')) return { scene: true };
      const d = document.querySelector<HTMLElement>('.vo-road')?.dataset;
      return { answer: d?.answer, help: d?.help, wrong: !!d?.wrong };
    });
    if (at.scene) break;
    wrong ||= !!at.wrong;
    if (at.answer && !wrong) await tap(at.answer === 'left' ? 'right' : 'left');
    else if (at.answer ?? at.help) await tap((at.answer ?? at.help)!);
    await page.waitForTimeout(50);
  }
  expect(wrong).toBe(true);
  await expect(page.locator('.end-actions.is-on')).toBeVisible();
});

test('voiture : sans aucun toucher, elle arrive quand même', async ({ page }) => {
  await page.goto('./?test&speed=0.02&seed=5&game=voiture');
  await page.locator('.vo-place[data-id="licorne"]').tap();
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 15000 });
});
