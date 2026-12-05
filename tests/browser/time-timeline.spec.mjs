import { test, expect } from '@playwright/test';

test('Framix 时间轴重构后回溯，并复用主动播放与减少动效', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto('/macrocosm/framix/');
  const region = page.getByRole('region', { name: '时间切片轴' });
  const slider = region.getByRole('slider');
  const button = region.locator('[data-play]');
  const cursor = region.locator('[data-time-cursor]');
  await expect(cursor).toHaveAttribute('transform', 'translate(55.000 142.000)');
  await expect(region.locator('[data-time-slice]')).toHaveCount(6);
  await slider.fill('200');
  await expect(slider).toHaveAttribute('aria-valuetext', '重构 · 67%');
  await expect(cursor).toHaveAttribute('transform', 'translate(425.000 113.000)');
  await slider.fill('300');
  await expect(slider).toHaveAttribute('aria-valuetext', '回溯 · 100%');
  await expect(cursor).toHaveAttribute('transform', 'translate(129.000 103.000)');
  await button.scrollIntoViewIfNeeded();
  await expect(button).toBeEnabled();
  await button.click();
  await page.clock.runFor(500);
  expect(Number(await slider.inputValue())).toBeLessThan(100);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(button).toBeDisabled();
  await expect(slider).toHaveAttribute('step', '100');
  await slider.focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext', '凝结 · 33%');
});

test.describe('Framix 无脚本降级', () => {
  test.use({ javaScriptEnabled: false });
  test('四幅静态画面仍可用键盘展开，且仅在 Framix 宏观章节展示', async ({ page }) => {
    await page.goto('/macrocosm/framix/');
    await expect(page.locator('[data-time-timeline]')).toBeHidden();
    const region = page.getByRole('region', { name: '时间如何成为轨迹' });
    const fields = region.locator('svg[data-time-field]');
    await expect(fields).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      const field = fields.nth(i);
      if (i > 0) {
        await expect(field).toBeHidden();
        await region.locator('summary').nth(i).focus();
        await page.keyboard.press('Enter');
      }
      await expect(field).toBeVisible();
      await expect(field.locator('[data-time-slice]')).toHaveCount(6);
    }
    await page.goto('/microcosm/framix/');
    await expect(page.locator('svg[data-time-field]')).toHaveCount(0);
    await page.goto('/macrocosm/memrix/');
    await expect(page.locator('svg[data-time-field]')).toHaveCount(0);
  });
});
