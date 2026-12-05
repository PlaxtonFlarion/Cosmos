import { test, expect } from '@playwright/test';

test('Aether 信号前沿可连续推进、回退并复用共享生命周期', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto('/macrocosm/aether/');
  const region = page.getByRole('region', { name: '群星连接轴' });
  const slider = region.getByRole('slider', { name: '叙事进度' });
  const button = region.locator('[data-play]');
  const links = region.locator('[data-connection-link]');
  const fronts = region.locator('[data-connection-front]');
  await expect(region.locator('[data-connection-star]')).toHaveCount(6);
  await expect(links).toHaveCount(7);
  await expect(links.first()).toHaveAttribute('opacity', '0.000');
  await slider.fill('100');
  await expect(slider).toHaveAttribute('aria-valuetext', '发现 · 33%');
  await expect(links.first()).toHaveAttribute('opacity', '1.000');
  await slider.fill('300');
  await expect(slider).toHaveAttribute('aria-valuetext', '协同 · 100%');
  await expect(fronts.first()).toHaveAttribute('cx', '151.000');
  await expect(fronts.last()).toHaveAttribute('cx', '321.000');
  await slider.fill('0');
  await expect(links.first()).toHaveAttribute('opacity', '0.000');
  await button.scrollIntoViewIfNeeded();
  await expect(button).toBeEnabled();
  await button.click();
  await page.clock.runFor(500);
  expect(Number(await slider.inputValue())).toBeGreaterThan(0);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await expect(button).toBeDisabled();
  const stopped = await slider.inputValue();
  await page.clock.runFor(500);
  await expect(slider).toHaveValue(stopped);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await expect(button).toBeEnabled();
  await expect(button).toHaveText('播放');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(button).toBeDisabled();
  await expect(slider).toHaveAttribute('step', '100');
  await slider.focus();
  await page.keyboard.press('End');
  await expect(slider).toHaveAttribute('aria-valuetext', '协同 · 100%');
});

test.describe('Aether 无脚本降级', () => {
  test.use({ javaScriptEnabled: false });
  test('四幅静态画面可键盘展开且只在宏观 Aether 展示', async ({ page }) => {
    await page.goto('/macrocosm/aether/');
    await expect(page.locator('[data-connection-timeline]')).toBeHidden();
    const region = page.getByRole('region', { name: '群星如何彼此连接' });
    const fields = region.locator('svg[data-connection-field]');
    await expect(fields).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      if (i > 0) {
        await region.locator('summary').nth(i).focus();
        await page.keyboard.press('Enter');
      }
      await expect(fields.nth(i)).toBeVisible();
      await expect(fields.nth(i).locator('[data-connection-star]')).toHaveCount(6);
      await expect(fields.nth(i).locator('[data-connection-link]')).toHaveCount(7);
    }
    await page.goto('/microcosm/aether/');
    await expect(page.locator('svg[data-connection-field]')).toHaveCount(0);
  });
});
