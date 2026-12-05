import { test, expect } from '@playwright/test';

test('时间轴可连续正向及反向拖动，DOM 槽位保持稳定', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/macrocosm/appserver/');
  const timeline = page.getByRole('region', { name: '引力时间轴' });
  const slider = timeline.getByRole('slider', { name: '叙事进度' });
  const particle = timeline.locator('[data-particles] circle').first();
  const initial = await particle.getAttribute('cx');
  await expect(slider).toHaveAttribute('aria-valuetext', '混沌 · 0%');
  await slider.fill('37');
  await expect(slider).toHaveAttribute('aria-valuetext', '引力 · 37%');
  await expect(particle).not.toHaveAttribute('cx', initial);
  await slider.focus();
  await page.keyboard.press('End');
  await expect(slider).toHaveAttribute('aria-valuetext', '重建 · 100%');
  await page.keyboard.press('Home');
  await expect(slider).toHaveAttribute('aria-valuetext', '混沌 · 0%');
  await expect(particle).toHaveAttribute('cx', initial);
  await expect(timeline.locator('[data-particles] circle')).toHaveCount(72);
  await expect(timeline.locator('[data-orbits] ellipse')).toHaveCount(4);
});

test('减少动态效果时仅切换五个确定性关键帧', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/macrocosm/appserver/');
  const slider = page.getByRole('slider', { name: '叙事进度' });
  await expect(slider).toHaveAttribute('step', '25');
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext', '引力 · 25%');
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext', '秩序 · 50%');
});

test.describe('禁用脚本', () => {
  test.use({ javaScriptEnabled: false });
  test('隐藏未初始化时间轴，保留五阶段图文', async ({ page }) => {
    await page.goto('/macrocosm/appserver/');
    await expect(page.locator('[data-gravity-timeline]')).toBeHidden();
    await expect(page.locator('svg[data-gravity-field="chaos"]')).toBeVisible();
    await expect(page.getByRole('region', { name: '秩序如何诞生' }).locator('details')).toHaveCount(5);
  });
});
