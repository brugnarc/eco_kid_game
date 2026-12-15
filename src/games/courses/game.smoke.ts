import { expect, test, type Page } from '@playwright/test';

const spoken = (page: Page) => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken);

test('Papa annonce les achats du lieu et actualise la liste après chaque choix', async ({ page }) => {
  await page.goto('./?test&game=courses&level=3&speed=0.15');
  await page.locator('.co-book').tap();
  await page.getByRole('button', { name: 'la tarte aux pommes' }).tap();
  await page.locator('.co-go').tap();
  const shop = page.locator('.co-place[data-place="epicerie"]');
  await shop.tap();
  expect((await spoken(page)).at(-1)).toBe('Nous voilà à l’épicerie ! Il nous faut de la farine et du sucre.');
  await page.locator('[data-food="farine"]').tap();
  await expect.poll(async () => (await spoken(page)).at(-1)).toContain('Il nous manque encore du sucre.');
  await page.locator('[data-food="sucre"]').tap();
  await expect.poll(async () => (await spoken(page)).at(-1)).toContain('passer à la caisse');
  await page.locator('.co-cart').tap();
  await page.locator('.co-pay').first().tap();
  await expect(page.locator('.co-paid')).toHaveCount(1);
  await page.locator('.co-pay').last().tap();
  await shop.tap();
  expect((await spoken(page)).at(-1)).toContain('On a déjà tout pris ici');
});

test('Papa laisse réfléchir, répond au haut-parleur et annule les rappels périmés', async ({ page }) => {
  await page.goto('./?test&game=courses&level=5&speed=0.25');
  await page.locator('.co-go').tap();
  await page.locator('.co-place[data-place="poulailler"]').tap();
  expect((await spoken(page)).at(-1)).toBe('Bonjour les poules !');
  await page.getByRole('button', { name: 'Répéter la consigne' }).tap();
  expect((await spoken(page)).at(-1)).toBe('Il nous faut deux œufs.');
  await page.locator('.co-back').tap();
  await page.locator('.co-place[data-place="potager"]').tap();
  await expect.poll(async () => (await spoken(page)).at(-1)).toBe('Il nous faut des tomates cerises, une laitue, des haricots verts et un oignon.');
  expect((await spoken(page)).filter(s => s === 'Il nous faut deux œufs.')).toHaveLength(1);
});

test('courses : payer une pièce et chercher trois ingrédients dès la première partie', async ({ page }) => {
  await page.goto('./?test&coins=1&seed=2');
  await page.locator('.shelf-fun .tile[data-game="courses"]').tap();
  await expect(page.locator('.pay-slot')).toHaveCount(1);
  await page.locator('.payment .piggy').tap({ force: true });
  await expect(page.locator('.co-list > span')).toHaveCount(3);
  await expect(page.locator('.co-speech')).toBeVisible();
  await expect(page.locator('.co-platter')).toHaveCount(0);
  await page.locator('.co-go').tap();
  await expect(page.locator('.co-place[data-place="potager"] .co-badge')).toBeVisible();
  await expect(page.locator('.co-place[data-place="poulailler"] .co-badge')).toBeVisible();
});

test('courses : rayons, chariot et trois pièces de Papa à la caisse de l’épicerie', async ({ page }) => {
  await page.goto('./?test&game=courses&level=4&speed=0.1&coins=0');
  await page.locator('.co-book').tap();
  await page.getByRole('button', { name: 'le gâteau au chocolat' }).tap();
  await page.locator('.co-go').tap();
  await page.locator('.co-place[data-place="epicerie"]').tap();
  await expect(page.locator('.co-cart')).toBeDisabled();
  await page.locator('[data-food="riz"]').tap();
  await expect(page.locator('.co-in-cart')).toHaveCount(0);
  for (const id of ['farine', 'sucre', 'chocolat']) {
    const food = page.locator(`[data-food="${id}"]`);
    await food.tap();
    await expect(food).toBeHidden();
  }
  await expect(page.locator('.co-in-cart')).toHaveCount(3);
  await page.locator('.co-cart').tap();
  for (let n = 3; n > 0; n--) {
    const coins = page.locator('.co-pay:enabled');
    await expect(coins).toHaveCount(n);
    await coins.last().tap();
  }
  await expect(page.locator('.co-grid')).toBeVisible();
  await expect(page.locator('.co-found')).toHaveCount(3);
});

test('courses : la ferme et la boulangerie ont chacune leur vendeur, même en fin de liste', async ({ page }) => {
  await page.goto('./?test&game=courses&level=4&speed=0.1&coins=0');
  await page.locator('.co-book').tap();
  await page.getByRole('button', { name: 'les sandwichs du pique-nique' }).tap();
  await page.locator('.co-go').tap();
  const visit = (place: string) => page.locator(`.co-place[data-place="${place}"]`).tap();
  await visit('potager');
  await page.locator('[data-food="laitue"]').tap();
  await expect(page.locator('[data-food="laitue"]')).toBeHidden();
  await page.locator('[data-food="tomates"]').tap();
  await visit('ferme');
  await page.locator('.co-host').tap();
  await page.locator('[data-food="fromage"]').tap();
  await page.locator('.co-cart').tap();
  const farmer = await page.locator('.co-seller').innerHTML();
  await page.locator('.co-pay').tap();
  await visit('boulangerie');
  const bread = page.locator('[data-food="pain"]');
  await bread.tap();
  await expect(page.locator('.co-in-cart')).toHaveCount(1);
  await expect(page.locator('.co-pick')).toHaveCount(0);
  await bread.tap();
  await expect(page.locator('.co-in-cart')).toHaveCount(2);
  await page.locator('.co-cart').tap();
  expect(await page.locator('.co-seller').innerHTML()).not.toBe(farmer);
  await page.locator('.co-pay').first().tap();
  await expect(page.locator('.co-paid')).toHaveCount(1);
  await page.locator('.co-pay').last().tap();
  await expect(page.locator('.co-bowl')).toBeVisible();
  expect(await spoken(page)).toContain('Merci monsieur le boulanger ! Au revoir !');
  expect((await spoken(page)).at(-1)).toContain('Rentrons préparer les sandwichs du pique-nique');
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
  expect((await spoken(page)).at(-1)).toContain('On n’a besoin de rien ici');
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
  expect(await spoken(page)).toContain('Un œuf ! Encore un et on en aura deux !');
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
