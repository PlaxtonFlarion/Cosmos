import { test, expect } from '@playwright/test';
import { universes } from '../../src/content/universes.ts';

const routes = ['/', '/macrocosm/', '/microcosm/', '/atlas/', '/downloads/',
  ...universes.flatMap(({ slug }) => ['/macrocosm/' + slug + '/', '/microcosm/' + slug + '/'])];

for (const width of [360, 768, 1440]) {
  test('全站响应式布局：' + width + ' CSS px', async ({ page }, testInfo) => {
    // 360 使用移动端上下文；其余使用桌面上下文，避免重复运行全站矩阵。
    test.skip((width === 360) !== (testInfo.project.name === '移动端 Chromium'), '由对应视口项目执行');
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: width === 360 ? 800 : 900 });
    for (const route of routes) {
      const response = await page.goto(route);
      expect(response?.ok(), route).toBe(true);
      await expect(page.locator('main h1'), route).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      if (route === '/') {
        await expect(page.getByRole('heading', { name: 'HORIZON', exact: true })).toBeInViewport({ ratio: 1 });
        await expect(page.locator('.horizon-emblem')).toBeInViewport({ ratio: 1 });
        await expect(page.getByRole('link', { name: 'Cosmos 首页', exact: true })).toBeVisible();
      }
      const layout = await page.evaluate(() => {
        const root = document.documentElement;
        const outside = [...document.querySelectorAll('header.nav a, main h1, main a.action, main .chapter-navigation a')]
          .filter(element => {
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && (rect.left < -1 || rect.right > root.clientWidth + 1);
          }).map(element => element.textContent?.trim());
        return { width: window.innerWidth, overflow: Math.max(root.scrollWidth, document.body.scrollWidth) - root.clientWidth, outside };
      });
      expect(layout.width, route).toBe(width);
      expect(layout.overflow, route).toBeLessThanOrEqual(1);
      expect(layout.outside, route).toEqual([]);
    }
  });
}
