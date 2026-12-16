import { expect, test } from '@playwright/test';

// Fumée : choisir un lieu, conduire par taps (avec une mauvaise flèche), voir la scène, finir.
test('voiture : un trajet par taps', async ({ page }) => {
  await page.goto('./?test&speed=0.07&seed=3&game=voiture');
  await page.locator('.vo-bays [data-car=rouge]').tap();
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
  await page.locator('.vo-bays [data-car=rouge]').tap();
  await page.locator('.vo-place[data-id="licorne"]').tap();
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 15000 });
});

test('garage, mission du bus, bifurcation libre et arrivée à la plage', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./?test&game=voiture&seed=2&speed=0.055&stop=lavage');
  await expect(page.locator('.vo-place')).toHaveCount(0);
  await page.locator('.vo-bays [data-car=bus]').tap();
  await page.getByLabel('Garage', { exact: true }).tap();
  await page.locator('[data-car=bus]').tap();
  await page.getByLabel('Peinture', { exact: true }).tap();
  await page.getByLabel('Retour en ville').tap();
  await page.getByLabel('Autres destinations').tap();
  // Relever même les raccords très courts en mode accéléré.
  const journey = await page.evaluateHandle(() => {
    const trace: string[] = [];
    const observer = new MutationObserver((records) => {
      for (const r of records) {
        if (r.oldValue) trace.push(r.oldValue);
        for (const node of Array.from(r.addedNodes))
          if (node instanceof Element && node.matches('.vo-alight')) {
            trace.push('à pied');
            observer.disconnect();
          }
      }
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributeFilter: ['data-camera'],
      attributeOldValue: true,
    });
    return trace;
  });
  await page.locator('.vo-place[data-id=plage]').tap();
  const stops = page.locator('[data-activity=bus] .vo-ask button');
  for (let n = 0; n < 2; n++) {
    await stops.tap();
    await expect(stops).toHaveCount(0);
  }
  await page.locator('.vo-wrap > .vo-ask button').last().tap();
  await expect(page.locator('.vo-road')).toHaveAttribute('data-world', 'mer');
  await page.locator('[data-activity=lavage] .vo-ask button').tap();
  await stops.tap();
  const beach = page.locator('[data-activity=plage] .vo-ask button');
  await beach.first().tap();
  await beach.last().tap();
  await expect(page.locator('.end-actions.is-on')).toBeVisible();
  expect(await journey.jsonValue()).toEqual(['to-road', ...Array(4).fill(['to-side', 'to-road']).flat(), 'à pied']);
  expect(errors).toEqual([]);
});

test('la main apparaît après deux essais et la partie se termine seule', async ({ page }) => {
  await page.goto('./?test&game=voiture&car=colis&speed=0.075&seed=23&visit=maison');
  await page.locator('.vo-place[data-id=maison]').tap();
  const options = page.locator('[data-activity=colis] .vo-ask button');
  await options.first().waitFor();
  const name = await page.locator('[data-activity=colis] .vo-extra').getAttribute('aria-label');
  const other = options.locator(`xpath=self::*[@aria-label!="${name}"]`).first();
  await other.tap();
  await page.waitForTimeout(270);
  await other.tap();
  await expect(page.locator('.vo-ask .is-hint')).toHaveAttribute('aria-label', name!);
  await page.locator('.vo-ask .is-hint').tap();
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 24000 });
});

test('au carrefour, un tap au rouge ne démarre pas et le vert libère la route', async ({ page }) => {
  await page.goto('./?test&game=voiture&seed=2&speed=.09&car=rouge&visit=ferme&stop=feuVert');
  await page.locator('[data-id=ferme]').tap();
  await page.locator('.vo-wrap > .vo-ask button').first().tap();
  const road = page.locator('.vo-road');
  await expect(road).toHaveAttribute('data-signal', 'red', { timeout: 14000 });
  await expect(page.locator('.vo-stop')).toHaveCount(0);
  await page.touchscreen.tap(420, 315);
  await expect(road).toHaveAttribute('data-signal', 'green');
  await page.touchscreen.tap(420, 315);
  await expect(road).not.toHaveAttribute('data-signal', 'green');
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 14500 });
});
