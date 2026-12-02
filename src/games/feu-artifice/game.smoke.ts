import { expect, test } from '@playwright/test';

// Fumée : un toucher lance une fusée qui explose, la minute passe, le bouquet final part
// tout seul et la fin naturelle arrive.
test("feu d'artifice : toucher, bouquet, fin", async ({ page }) => {
  await page.goto('./?test&speed=0.05&seed=1&game=feu-artifice');
  const cv = page.locator('canvas.fa-canvas');
  await cv.tap({ position: { x: 300, y: 150 } });
  await expect(cv).toHaveAttribute('data-last-tap', '300,150');
  await expect.poll(async () => Number(await cv.getAttribute('data-bursts'))).toBeGreaterThan(0);
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 8000 });
  const spoken = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.join(' | '));
  expect(spoken).toContain('Le grand bouquet !');
});
