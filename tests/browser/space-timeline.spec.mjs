import { test, expect } from '@playwright/test';

test('Fabric 四阶段空间变形与共享播放、减少动效', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto('/macrocosm/fabric/');
  const region = page.getByRole('region', { name: '空间织物轴' });
  const slider = region.getByRole('slider');
  const button = region.locator('[data-play]');
  const nodes = region.locator('[data-space-node]');
  const edges = region.locator('[data-space-edge]');
  await expect(nodes).toHaveCount(20);
  await expect(edges).toHaveCount(31);
  const initial = await nodes.first().getAttribute('cx');
  await slider.fill('100');
  await expect(slider).toHaveAttribute('aria-valuetext', '汇聚 · 33%');
  await expect(nodes.first()).not.toHaveAttribute('cx', initial);
  await slider.fill('200');
  await expect(region.locator('[data-space-weave]')).toHaveAttribute('opacity', '0.950');
  await slider.fill('300');
  await expect(slider).toHaveAttribute('aria-valuetext', '成形 · 100%');
  await slider.fill('0');
  await expect(nodes.first()).toHaveAttribute('cx', initial);
  await button.scrollIntoViewIfNeeded();
  await expect(button).toBeEnabled();
  await button.click();
  await page.clock.runFor(500);
  expect(Number(await slider.inputValue())).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(button).toBeDisabled();
  await expect(slider).toHaveAttribute('step', '100');
  await slider.focus();
  await page.keyboard.press('End');
  await expect(slider).toHaveAttribute('aria-valuetext', '成形 · 100%');
});

test.describe('Fabric 无脚本降级', () => {
  test.use({ javaScriptEnabled: false });
  test('四幅静态空间画面可通过键盘展开且保持章节隔离', async ({ page }) => {
    await page.goto('/macrocosm/fabric/');
    await expect(page.locator('[data-space-timeline]')).toBeHidden();
    const region = page.getByRole('region', { name: '空间如何交织成形' });
    const fields = region.locator('svg[data-space-field]');
    await expect(fields).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      const field = fields.nth(i);
      if (i > 0) {
        await region.locator('summary').nth(i).focus();
        await page.keyboard.press('Enter');
      }
      await expect(field).toBeVisible();
      await expect(field.locator('[data-space-node]')).toHaveCount(20);
      await expect(field.locator('[data-space-edge]')).toHaveCount(31);
    }
    await page.goto('/microcosm/fabric/');
    await expect(page.locator('svg[data-space-field]')).toHaveCount(0);
    await page.goto('/macrocosm/framix/');
    await expect(page.locator('svg[data-space-field]')).toHaveCount(0);
  });
});
