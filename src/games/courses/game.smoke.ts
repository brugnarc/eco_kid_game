import { expect, test } from '@playwright/test';

test('courses : payer une pièce et chercher trois ingrédients dès la première partie', async ({ page }) => {
  await page.goto('./?test&coins=1&seed=2');
  await page.locator('.shelf-fun .tile[data-game="courses"]').tap();
  await expect(page.locator('.pay-slot')).toHaveCount(1);
  await page.locator('.payment .piggy').tap({ force: true });
  await expect(page.locator('.co-list > span')).toHaveCount(3);
  await page.locator('.co-go').tap();
  await expect(page.locator('.co-place[data-place="potager"] .co-badge')).toBeVisible();
  await expect(page.locator('.co-place[data-place="poulailler"] .co-badge')).toBeVisible();
});

test('courses : salade, détour, deux œufs, cuisine et souvenir dans le livre', async ({ page }) => {
  await page.goto('./?test&coins=1&level=4&speed=0.08&seed=2');
  const tile = page.locator('.tile[data-game="courses"]');
  await tile.tap();
  await page.locator('.payment .piggy').tap({ force: true });
  const phase = (name: string) => page.locator(`.co-game[data-phase="${name}"]`);
  const visit = (name: string) => page.locator(`.co-place[data-place="${name}"]`).tap();
  await page.locator('.co-go').tap();
  await visit('ruche');
  await page.locator('.co-food').tap();
  await expect(page.locator('.co-found')).toHaveCount(0);
  await page.locator('.co-back').tap();
  await visit('potager');
  await page.locator('[data-food="concombre"], [data-food="carotte"], [data-food="radis"]').tap();
  await expect(page.locator('.co-found')).toHaveCount(0);
  for (const f of ['oignon', 'tomates', 'haricots', 'laitue']) {
    const b = page.locator(`[data-food="${f}"]`);
    await b.tap();
    await expect(b).toBeHidden();
  }
  await visit('poulailler');
  await expect(page.locator('.co-found')).toHaveCount(4);
  await page.locator('.co-host').tap();
  await expect(page.locator('.co-found')).toHaveCount(5);
  await expect(page.locator('.co-food')).toBeVisible();
  await expect(page.locator('.co-pick')).toHaveCount(0);
  await page.locator('.co-food').tap();
  await expect(phase('cook')).toBeVisible();
  for (let i = 6; i > 0; i--) {
    const active = page.locator('.co-food:enabled');
    await expect(active).toHaveCount(i);
    await active.first().tap();
  }
  await page.locator('button.co-platter').tap();
  await expect(page.locator('.end-actions.is-on')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('[data-action="replay"]')).toHaveCount(0);
  await page.locator('[data-action="home"]').tap();
  await expect(tile).toHaveClass(/is-locked/);
  await page.goto('./?test&coins=1');
  await tile.tap();
  await page.locator('.payment .piggy').tap({ force: true });
  await page.locator('.co-book').tap();
  await expect(page.locator('.co-done')).toHaveAttribute('aria-label', 'la grande salade');
});

test('courses : choisir les crêpes et revoir la liste de mémoire à la ruche', async ({ page }) => {
  await page.goto('./?test&game=courses&level=5&speed=0.3');
  await page.locator('.co-book').tap();
  await page.getByRole('button', { name: 'les crêpes au miel' }).tap();
  await page.locator('.co-go').tap();
  await page.locator('.co-place[data-place="ruche"]').tap();
  await expect(page.locator('.co-covered')).toBeVisible();
  await page.locator('.co-peek').tap();
  await expect(page.locator('.co-covered')).toHaveCount(0);
  await page.locator('.co-host').tap();
  await expect(page.locator('.co-grid')).toBeVisible();
  await expect(page.locator('.co-found')).toHaveCount(1);
});

test('verger : un arbre par espèce, même après la cueillette', async ({ page }) => {
  await page.goto('./?test&game=courses&level=4&speed=0.1&seed=2');
  await page.locator('.co-book').tap();
  await page.getByRole('button', { name: 'la salade de fruits' }).tap();
  await page.locator('.co-go').tap();
  await page.locator('.co-place[data-place="verger"]').tap();
  const trees = page.locator('.co-tree');
  await expect(trees).toHaveCount(5);
  for (const id of ['pomme', 'poire', 'cerises', 'prune', 'peche']) {
    const tree = trees.filter({ has: page.locator(`[data-food="${id}"]`) });
    await expect(tree.locator('.co-food')).toHaveCount(1);
  }
  await page.locator('[data-food="pomme"]').tap();
  await expect(page.locator('[data-food="pomme"]')).toBeHidden();
  await expect(trees.locator('> svg:visible')).toHaveCount(5);
  await expect(trees.locator('.co-food:visible')).toHaveCount(4);
});
