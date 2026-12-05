import { test, expect } from '@playwright/test';

test.describe('地平线与星图的原生双向探索', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  test('保留第一章入口，并从序章进入星图、返回首页', async ({ page }) => {
    await page.goto('/');
    const gateway = page.getByRole('region', { name: '引力的秩序' });
    await expect(gateway.getByRole('link', { name: '开启第一章 ↗' })).toHaveAttribute('href', '/macrocosm/appserver/');
    const entry = gateway.getByRole('link', { name: '从地平线进入星图 ↗' });
    await entry.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/atlas\/$/);
    await expect(page.getByRole('navigation', { name: '星域导航' }).locator('a[data-atlas-node]')).toHaveCount(6);
    await expect(page.locator('[data-horizon-mark]')).toHaveCount(1);
    await page.getByRole('link', { name: '← 返回地平线' }).click();
    await expect(page.getByRole('heading', { name: 'HORIZON', exact: true })).toBeVisible();
  });
});

test('共享徽记几何一致且减少动态效果时不启用过渡标识', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  let geometry;
  for (const route of ['/', '/atlas/']) {
    await page.goto(route);
    const mark = page.locator('[data-horizon-mark]');
    await expect(mark).toHaveCount(1);
    await expect(mark).toBeVisible();
    const paths = await mark.locator('path').evaluateAll(nodes => nodes.map(node => node.getAttribute('d')));
    if (geometry) expect(paths).toEqual(geometry);
    else geometry = paths;
    if (await page.evaluate(() => CSS.supports('view-transition-name', 'horizon-origin'))) {
      await expect(mark).toHaveCSS('view-transition-name', 'horizon-origin');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect(mark).toHaveCSS('view-transition-name', 'none');
      await page.emulateMedia({ reducedMotion: 'no-preference' });
    }
  }
});
