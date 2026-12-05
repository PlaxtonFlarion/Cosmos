import { test, expect } from '@playwright/test';

test('ProxyMind 分支收束与行动光路可连续定位并播放', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto('/macrocosm/mind/');
  const region = page.getByRole('region', { name: '星辰意识轴' });
  const slider = region.getByRole('slider', { name: '叙事进度' });
  const button = region.getByRole('button', { name: '播放' });
  const channel = name => region.locator('[data-mind-channel="' + name + '"]');
  await expect(channel('signals')).toHaveAttribute('opacity', '1.000');
  await slider.fill('100');
  await expect(slider).toHaveAttribute('aria-valuetext', '推演 · 33%');
  await expect(channel('branches')).toHaveAttribute('opacity', '0.920');
  await slider.fill('200');
  await expect(channel('selected')).toHaveAttribute('opacity', '1.000');
  await slider.fill('300');
  await expect(channel('action')).toHaveAttribute('opacity', '1.000');
  await slider.fill('0');
  await button.scrollIntoViewIfNeeded();
  await expect(button).toBeEnabled();
  await button.click();
  await page.clock.runFor(500);
  expect(Number(await slider.inputValue())).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(region.locator('[data-play]')).toBeDisabled();
  await expect(slider).toHaveAttribute('step', '100');
  await slider.focus();
  await page.keyboard.press('End');
  await expect(slider).toHaveAttribute('aria-valuetext', '行动 · 100%');
});

test.describe('ProxyMind 无脚本降级', () => {
  test.use({ javaScriptEnabled: false });
  test('四阶段静态图文可键盘展开且保留既有 Mind 路由', async ({ page }) => {
    await page.goto('/macrocosm/mind/');
    await expect(page.locator('[data-mind-timeline]')).toBeHidden();
    const region = page.getByRole('region', { name: '星辰如何触及现实' });
    const fields = region.locator('svg[data-mind-field]');
    await expect(fields).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      if (i > 0) {
        await region.locator('summary').nth(i).focus();
        await page.keyboard.press('Enter');
      }
      await expect(fields.nth(i)).toBeVisible();
      await expect(fields.nth(i).locator('[data-mind-channel]')).toHaveCount(4);
    }
    await page.locator('a.action[href="/microcosm/mind/"]').click();
    await expect(page).toHaveURL(/\/microcosm\/mind\/$/);
    await expect(page.locator('svg[data-mind-field]')).toHaveCount(0);
  });
});
