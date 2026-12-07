import { test, expect } from '@playwright/test';

test.describe('地平线与星图的原生双向探索', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  test('保留第一章入口，并从序章进入星图、返回首页', async ({ page }) => {
    await page.goto('/');
    const gateway = page.getByRole('region', { name: '引力的秩序' });
    await expect(gateway.getByRole('link', { name: '开启引力故事 ↗' })).toHaveAttribute('href', '/macrocosm/appserver/');
    const entry = gateway.getByRole('link', { name: '从地平线进入星图 ↗' });
    await entry.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/atlas\/$/);
    await expect(page.getByRole('navigation', { name: '星域导航' }).locator('a[data-atlas-node]')).toHaveCount(6);
    await expect(page.locator('[data-horizon-mark]')).toHaveCount(1);
    await page.getByRole('link', { name: '← 返回地平线' }).click();
    await expect(page.getByRole('heading', { name: 'COSMOS', exact: true, level: 1 })).toBeVisible();
  });
});

test('共享徽记几何一致且保持静态视觉锚点', async ({ page }) => {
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

  }
});

test('正常动效偏好下可连续往返地平线与星图', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  for (let i = 0; i < 2; i++) {
    await page.getByRole('link', { name: '从地平线进入星图 ↗' }).click();
    await expect(page).toHaveURL(/\/atlas\/$/);
    await page.getByRole('link', { name: '← 返回地平线' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'COSMOS', exact: true, level: 1 })).toBeVisible();
  }
});
