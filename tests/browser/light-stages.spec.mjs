import { test, expect } from '@playwright/test';

test.describe('Memrix 静态光学叙事', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  test('四阶段可通过键盘展开，波前与接收端状态不同', async ({ page }) => {
    await page.goto('/macrocosm/memrix/');
    const region = page.getByRole('region', { name: '光如何留下痕迹' });
    const fields = region.locator('svg[data-light-field]');
    await expect(fields).toHaveCount(4);
    const ids = ['emission', 'propagation', 'attenuation', 'observation'];
    const titles = ['发光', '传播', '衰减', '观测'];
    for (let i = 0; i < ids.length; i++) {
      const field = fields.nth(i);
      const summary = region.locator('summary').nth(i);
      await expect(summary).toHaveText(String(i + 1).padStart(2, '0') + ' · ' + titles[i]);
      if (i > 0) {
        await expect(field).toBeHidden();
        await summary.focus();
        await page.keyboard.press('Enter');
      }
      await expect(field).toBeVisible();
      await expect(field).toHaveAttribute('data-light-field', ids[i]);
      await expect(field.locator('[data-wavefront]')).toHaveCount([1, 3, 5, 5][i]);
      await expect(field.locator('[data-detector]')).toHaveAttribute('opacity', i === 3 ? '1' : '0.12');
      const bounds = await field.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(page.viewportSize().width + 1);
    }
    await expect(page.locator('svg[data-gravity-field]')).toHaveCount(0);
    await page.locator('a.action[href="/microcosm/memrix/"]').click();
    await expect(page.getByRole('heading', { name: 'Memrix', exact: true })).toBeVisible();
    await expect(page.locator('svg[data-light-field]')).toHaveCount(0);
    await page.goto('/macrocosm/appserver/');
    await expect(page.locator('svg[data-light-field]')).toHaveCount(0);
  });
});
