import { test, expect } from '@playwright/test';

test('各章节共用控制结构并保留唯一滑块标签与刻度', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [slug, prefix, count, max, step] of [
    ['appserver', 'gravity', 5, '100', '25'],
    ['memrix', 'light', 4, '300', '100'],
    ['framix', 'time', 4, '300', '100'],
    ['fabric', 'space', 4, '300', '100'],
    ['mind', 'mind', 4, '300', '100'],
    ['aether', 'connection', 4, '300', '100'],
  ]) {
    await page.goto('/macrocosm/' + slug + '/');
    const region = page.locator('[data-' + prefix + '-timeline]');
    const slider = region.getByRole('slider', { name: '叙事进度' });
    await expect(region).toBeVisible();
    await expect(slider).toHaveAttribute('id', prefix + '-progress');
    await expect(slider).toHaveAttribute('max', max);
    await expect(slider).toHaveAttribute('step', step);
    await expect(region.locator('.stage-markers span')).toHaveCount(count);
    await expect(region.getByRole('button', { name: '播放' })).toBeDisabled();
  }
});
