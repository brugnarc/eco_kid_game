import { expect, test, type Page } from '@playwright/test';
import { STORAGE_KEY } from './state';

const screen = (page: Page) => page.locator('.soir-screen');
const action = (page: Page, name: string) => page.locator(`[data-parent-action="${name}"]`);
const validate = (page: Page) => page.locator('.soir-validate');
const saved = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), STORAGE_KEY);

async function freezeAt(page: Page, time = new Date(2026, 11, 22, 19, 30)) {
  await page.clock.install({ time: new Date(time.getTime() - 60_000) });
  await page.clock.pauseAt(time);
}

test('huit étapes, chrono protégé, réponse au toucher et Bonne nuit', async ({ page }) => {
  await freezeAt(page);
  await page.goto('/soir.html?test');
  const step = async (id: string, count: number) => {
    await expect(screen(page)).toHaveAttribute('data-step', id);
    await expect(page.locator('.soir-step.is-done')).toHaveCount(count);
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(count));
    await expect(page.locator('.soir-dragon')).toHaveCount(1);
    if (count < 8) await expect(page.locator('[aria-current="step"]')).toHaveAttribute('data-step', id);
  };

  await step('pot', 0);
  for (const [i, id] of ['pyjama', 'dents', 'visage', 'creme', 'jouer'].entries()) {
    await validate(page).tap();
    await page.clock.fastForward(350);
    await step(id, i + 1);
  }
  await expect(page.locator('.soir-timer-core')).toHaveText('10:00');
  // Les 350 premières millisecondes ont passé pendant la transition de la crème.
  await page.clock.fastForward(300_000 - 350);
  await expect(page.locator('.soir-timer-core')).toHaveText('05:00');
  await expect(page.locator('.soir-timer-pie')).toHaveCSS('--p', '0.5');
  await validate(page).tap();
  await page.locator('.soir-hero').tap();
  await page.locator('.soir-speak').tap();
  await step('jouer', 5);
  await expect(validate(page)).toHaveAttribute('data-ready', '0');
  await page.clock.fastForward(200_000);
  await expect(page.locator('.soir-timer')).toHaveClass(/is-soon/);
  await page.clock.fastForward(100_000);
  await expect(validate(page)).toHaveAttribute('data-ready', '1');
  await expect(page.locator('.soir-timer')).toHaveCount(0);
  expect((await saved(page)).timerDone).toBe(true);
  await step('jouer', 5);
  for (const [i, id] of ['histoire', 'dodo', 'done'].entries()) {
    await validate(page).tap();
    await page.clock.fastForward(350);
    await step(id, i + 6);
  }
  await expect(page.locator('.soir-goodnight')).toBeVisible();
  await expect(validate(page)).toHaveCount(0);
  await page.reload();
  await step('done', 8);
});

test('accueil réel, double tap et rechargement pendant les étoiles', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await freezeAt(page);
  await page.goto('/soir.html');
  await page.locator('.soir-splash-go').tap();
  await expect(screen(page)).toHaveAttribute('data-step', 'pot');
  await page.locator('.soir-hero').tap();
  await expect(page.locator('.sc-heart')).toHaveCount(1);
  // Ne force pas le plein écran navigateur au toucher.
  expect(await page.evaluate(() => document.fullscreenElement)).toBeNull();
  await validate(page).tap();
  expect(await saved(page)).toBeNull();
  await page.clock.fastForward(700);
  await validate(page).tap();
  await page.clock.fastForward(700);
  await validate(page).tap();
  expect((await saved(page)).step).toBe(1);
  await page.reload();
  await page.locator('.soir-splash-go').tap();
  await expect(screen(page)).toHaveAttribute('data-step', 'pyjama');
  await expect(page.locator('.soir-step.is-done')).toHaveCount(1);
  await expect(page.locator('.soir-step')).toHaveCount(8);
});

test('parents, pause persistante, durée, son, heure et correction', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await freezeAt(page);
  await page.goto('/soir.html?test&step=5&parent');
  const panel = page.getByRole('dialog');
  await expect(panel).toBeVisible();
  expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await action(page, 'pause').tap();
  await page.locator('[data-play-minutes="5"]').tap();
  await action(page, 'plus').tap();
  await panel.getByText('20h30', { exact: true }).tap();
  await action(page, 'mute').tap();
  await page.clock.fastForward(70_000);
  await page.goto('/soir.html?test&parent');
  await expect(page.locator('.soir-timer-core')).toHaveText('06:00');
  await expect(page.locator('.soir-timer')).toHaveClass(/is-paused/);
  await expect(page.locator('[data-play-minutes="5"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.soir-bedtime')).toHaveText('20h30');
  await expect(action(page, 'mute')).toHaveText('Activer le son');
  await action(page, 'minus').tap();
  await action(page, 'pause').tap();
  await page.clock.fastForward(60_000);
  await expect(page.locator('.soir-timer-core')).toHaveText('04:00');
  await action(page, 'finish-timer').tap();
  await expect(validate(page)).toHaveAttribute('data-ready', '1');
  await action(page, 'next').tap();
  await expect(screen(page)).toHaveAttribute('data-step', 'histoire');
  await action(page, 'prev').tap();
  await expect(validate(page)).toHaveAttribute('data-ready', '1');
  await action(page, 'reset').tap();
  await expect(panel).not.toBeVisible();
  await expect(screen(page)).toHaveAttribute('data-step', 'pot');
  expect(await saved(page)).toMatchObject({ muted: true, playMinutes: 5, bedtime: '20h30', timerDone: false });
});

test('appui long réservé aux parents, fermeture au clavier', async ({ page }) => {
  await page.goto('/soir.html?test&step=2');
  const corner = page.locator('.parent-corner');
  await corner.tap();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await corner.hover();
  await page.mouse.down();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.mouse.up();
  await action(page, 'prev').tap();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(screen(page)).toHaveAttribute('data-step', 'pyjama');
});

test('minuit en pleine transition remet la frise au Pot sans perdre les réglages', async ({ page }) => {
  await freezeAt(page, new Date(2026, 11, 31, 23, 59, 59, 900));
  await page.goto('/soir.html?test&step=2&parent');
  await page.locator('[data-play-minutes="15"]').tap();
  await page.getByRole('button', { name: 'Fermer' }).tap();
  await validate(page).tap();
  await page.clock.fastForward(2000);
  await expect(screen(page)).toHaveAttribute('data-step', 'pot');
  expect(await saved(page)).toMatchObject({ day: '2027-01-01', playMinutes: 15, timerEndAt: null, step: 0 });
});

test('Wake Lock tardif, pause, reprise et expiration au retour du cache de navigation', async ({ page }) => {
  await freezeAt(page);
  await page.addInitScript(() => {
    let requests = 0;
    let releases = 0;
    Object.defineProperty(navigator, 'wakeLock', { value: {
      request: async () => {
        document.documentElement.dataset.requests = String(++requests);
        if (requests === 1) await new Promise(resolve => setTimeout(resolve, 1000));
        return { release: async () => { document.documentElement.dataset.releases = String(++releases); } };
      },
    } });
  });
  await page.goto('/soir.html?test&step=5&parent');
  await action(page, 'pause').tap();
  await page.clock.fastForward(2000);
  await expect(page.locator('html')).toHaveAttribute('data-releases', '1');
  await action(page, 'pause').tap();
  await expect(page.locator('html')).toHaveAttribute('data-requests', '2');
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await expect(page.locator('html')).toHaveAttribute('data-releases', '2');
  await page.clock.fastForward(660_000);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await expect(validate(page)).toHaveAttribute('data-ready', '1');
  await expect(action(page, 'pause')).toBeDisabled();
  await expect(page.locator('html')).toHaveAttribute('data-requests', '2');
});

test('tailles tactiles, frise sans chevauchement et mouvement réduit', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/soir.html?test&step=5');
  await expect(page.locator('.soir-timer')).toBeVisible();
  for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [1180, 820], [568, 320], [844, 390]]) {
    await page.setViewportSize({ width, height });
    const ok = await page.evaluate(() => {
      const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const bounds = ['.soir-hero', '.soir-speak', '.parent-corner', '.soir-validate'].map(rect);
      const boxes = [...document.querySelectorAll('.soir-step-box')].map(e => e.getBoundingClientRect());
      const btn = rect('.soir-validate');
      const dragon = rect('.soir-dragon');
      const noOverlap = boxes.every((a, i) =>
        boxes.slice(i + 1).every(b => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top),
      );
      return bounds.every(r => r.height >= 76 && r.width >= 76 && r.x >= 0 && r.right <= innerWidth) &&
        noOverlap && boxes.every(r => r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.top > btn.bottom) &&
        (dragon.bottom <= btn.top || dragon.right <= btn.left) && !document.getAnimations().some(a =>
          a.effect?.getTiming().iterations === Infinity);
    });
    expect(ok, `${width} × ${height}`).toBe(true);
  }
});

test('consignes adaptées au temps restant, une seule annonce à zéro, même sans Wake Lock', async ({ page }) => {
  await freezeAt(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'wakeLock', { value: {
      request: async () => { throw new DOMException('Économie de batterie', 'NotAllowedError'); },
    } });
  });
  const spoken = () => page.evaluate(() => (window as Window & { __spoken?: string[] }).__spoken ?? []);
  await page.goto('/soir.html?test&step=5');
  await page.clock.fastForward(480_000);
  await page.locator('.soir-hero').tap();
  expect((await spoken()).at(-1)).toContain('deux minutes');
  await page.goto('/soir.html?test&parent');
  await action(page, 'pause').tap();
  await page.keyboard.press('Escape');
  await validate(page).tap();
  expect((await spoken()).at(-1)).toContain('en pause');
  await page.goto('/soir.html?test&parent');
  await action(page, 'pause').tap();
  await page.keyboard.press('Escape');
  await page.clock.fastForward(119_000);
  await validate(page).tap();
  await expect(screen(page)).toHaveAttribute('data-step', 'jouer');
  await page.clock.fastForward(1000);
  await page.clock.fastForward(5000);
  expect((await spoken()).filter(s => s.includes('range les jouets'))).toHaveLength(1);
  await page.reload();
  await expect(validate(page)).toHaveAttribute('data-ready', '1');
  expect(await spoken()).toEqual([]);
});
