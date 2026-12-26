import { expect, test, type Page } from '@playwright/test';
import { STORAGE_KEY } from './state';

const screen = (page: Page) => page.locator('.matin-screen');
const action = (page: Page, name: string) => page.locator(`[data-parent-action="${name}"]`);
const validate = (page: Page) => page.locator('.matin-validate');
const saved = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), STORAGE_KEY);

async function freezeAt(page: Page, time = new Date(2026, 11, 26, 7, 45)) {
  await page.clock.install({ time: new Date(time.getTime() - 60_000) });
  await page.clock.pauseAt(time);
}

test('cinq étapes du matin, Papa Dragon pipette et Bonne journée', async ({ page }) => {
  await freezeAt(page);
  await page.goto('/matin.html?test');
  const step = async (id: string, count: number) => {
    await expect(screen(page)).toHaveAttribute('data-step', id);
    await expect(page.locator('.matin-step.is-done')).toHaveCount(count);
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(count));
    await expect(page.locator('.matin-dragon')).toHaveCount(1);
    if (count < 5) await expect(page.locator('[aria-current="step"]')).toHaveAttribute('data-step', id);
  };

  await step('pot', 0);
  for (const [i, id] of ['habiller', 'debarbouiller', 'nez', 'vitamine', 'done'].entries()) {
    await validate(page).tap();
    await page.clock.fastForward(350);
    await step(id, i + 1);
    if (id === 'nez') {
      await expect(page.locator('.mc-papa')).toHaveCount(1);
      await expect(page.locator('.mc-pipette-hand')).toHaveCount(1);
    }
  }

  await expect(page.locator('.matin-done-msg')).toBeVisible();
  await expect(validate(page)).toHaveCount(0);
  await page.reload();
  await step('done', 5);
});

test('accueil réel, pas de plein écran forcé, double tap et reprise', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await freezeAt(page);
  await page.goto('/matin.html');
  await page.locator('.matin-splash-go').tap();
  await expect(screen(page)).toHaveAttribute('data-step', 'pot');
  await page.locator('.matin-hero').tap();
  await expect(page.locator('.mc-heart')).toHaveCount(1);
  expect(await page.evaluate(() => document.fullscreenElement)).toBeNull();

  // Pendant le délai anti-clic juste après l'accueil
  await validate(page).tap();
  expect(await saved(page)).toBeNull();
  await page.clock.fastForward(700);
  await validate(page).tap();
  await page.clock.fastForward(700);
  await validate(page).tap();
  expect((await saved(page)).step).toBe(1);

  await page.reload();
  await page.locator('.matin-splash-go').tap();
  await expect(screen(page)).toHaveAttribute('data-step', 'habiller');
  await expect(page.locator('.matin-step.is-done')).toHaveCount(1);
  await expect(page.locator('.matin-step')).toHaveCount(5);
});

test('parents, appui long, navigation, son, recommencer et clavier', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/matin.html?test&step=3');

  const corner = page.locator('.parent-corner');
  await corner.tap();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await corner.hover();
  await page.mouse.down();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.mouse.up();

  const panel = page.getByRole('dialog');
  expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await action(page, 'mute').tap();
  await expect(action(page, 'mute')).toHaveText('Activer le son');
  await action(page, 'prev').tap();
  await expect(screen(page)).toHaveAttribute('data-step', 'debarbouiller');
  await action(page, 'next').tap();
  await expect(screen(page)).toHaveAttribute('data-step', 'nez');
  await page.keyboard.press('Escape');
  await expect(panel).not.toBeVisible();

  // Rouvrir et tester Recommencer
  await page.goto('/matin.html?test&parent');
  await expect(panel).toBeVisible();
  await action(page, 'reset').tap();
  await expect(panel).not.toBeVisible();
  await expect(screen(page)).toHaveAttribute('data-step', 'pot');
  expect(await saved(page)).toMatchObject({ step: 0, muted: true });
});

test('minuit en pleine transition remet la frise au Pot sans perdre le son', async ({ page }) => {
  await freezeAt(page, new Date(2026, 11, 31, 23, 59, 59, 900));
  await page.goto('/matin.html?test&step=3&parent');
  await action(page, 'mute').tap();
  await page.getByRole('button', { name: 'Fermer' }).tap();
  await validate(page).tap();
  await page.clock.fastForward(2000);
  await expect(screen(page)).toHaveAttribute('data-step', 'pot');
  expect(await saved(page)).toMatchObject({ day: '2027-01-01', step: 0, muted: true });
});

test('tailles tactiles, frise sans chevauchement et mouvement réduit', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/matin.html?test&step=3');
  await expect(page.locator('.mc-papa')).toHaveCount(1);

  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1180, 820],
    [568, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    const ok = await page.evaluate(() => {
      const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const bounds = ['.matin-hero', '.matin-speak', '.parent-corner', '.matin-validate'].map(rect);
      const boxes = [...document.querySelectorAll('.matin-step-box')].map((e) => e.getBoundingClientRect());
      const btn = rect('.matin-validate');
      const dragon = rect('.matin-dragon');
      const noOverlap = boxes.every((a, i) =>
        boxes.slice(i + 1).every((b) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top),
      );
      return (
        bounds.every((r) => r.height >= 76 && r.width >= 76 && r.x >= 0 && r.right <= innerWidth) &&
        noOverlap &&
        boxes.every((r) => r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.top > btn.bottom) &&
        (dragon.bottom <= btn.top || dragon.right <= btn.left) &&
        !document.getAnimations().some((a) => a.effect?.getTiming().iterations === Infinity)
      );
    });
    expect(ok, `${width} × ${height}`).toBe(true);
  }
});
