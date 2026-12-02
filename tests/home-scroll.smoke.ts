import { expect, test } from '@playwright/test';

// Défaut vu par Rudy (2 déc.) : faire défiler l'étagère lançait le jeu touché au départ.
test('accueil : glisser le doigt sur une étagère ne lance pas de jeu, toucher oui', async ({ page }) => {
  await page.goto('./?test&coins=0');
  const tile = page.locator('.shelf-earn .tile').first();
  await tile.waitFor();
  const b = (await tile.boundingBox())!;
  const x = b.x + b.width / 2;
  const y = b.y + b.height / 2;
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ty: number) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: ty }] });
  await touch('touchStart', y);
  for (let i = 1; i <= 8; i++) await touch('touchMove', y - i * 10);
  await touch('touchEnd', y - 80);
  await page.waitForTimeout(400);
  await expect(page.locator('.shelf-earn')).toBeVisible(); // toujours sur l'accueil
  await tile.tap();
  await expect(page.locator('.shelf-earn')).toHaveCount(0);
});
