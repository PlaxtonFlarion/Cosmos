import { test, expect } from '@playwright/test';
import { siteRoutes as routes } from '../../src/content/site-routes.ts';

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
        await expect(page.getByRole('heading', { name: 'COSMOS', exact: true, level: 1 })).toBeInViewport({ ratio: 1 });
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

test.describe('首屏品牌空间层级与静态布局', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  test('不同宽高比中 Cosmos 在地平线上方，Horizon 与继续入口不重叠', async ({ page }) => {
    for (const [width, height] of [[320, 568], [360, 800], [390, 844], [768, 900], [1440, 900], [1920, 720], [2560, 720]]) {
      await page.setViewportSize({ width, height });
      await page.goto('/');
      await expect(page.getByRole('heading', { name: 'COSMOS', exact: true, level: 1 })).toBeVisible();
      await expect(page.locator('.horizon-identity')).toHaveText('HORIZON');
      const layout = await page.evaluate(() => {
        const box = selector => document.querySelector(selector).getBoundingClientRect();
        const hero = box('.hero'), nav = box('.nav'), title = box('#hero-title');
        const actions = box('.hero-copy .actions'), mark = box('.horizon-emblem');
        const name = box('.horizon-name'), note = box('.hero-note');
        const cover = Math.max(hero.width / 1440, hero.height / 900);
        // 对应静态 SVG 与动态着色器的地平线曲线。
        const rimAt = x => {
          const u = .5 + (x - hero.left - hero.width / 2) / (1440 * cover);
          return hero.bottom - (85 + 290 * u * (1 - u)) * cover;
        };
        return {
          titleAbove: title.bottom < rimAt(hero.left + hero.width / 2),
          actionsAbove: actions.bottom <= rimAt(hero.left + hero.width / 2) - 4,
          groundBelow: [mark, name].every(r => r.top >= Math.max(rimAt(r.left), rimAt(r.right)) + 2),
          noteSeparate: Math.max(mark.bottom, name.bottom) + 2 <= note.top,
          navSeparate: title.top >= nav.bottom,
          centered: Math.abs((title.left + title.right) / 2 - (hero.left + hero.right) / 2) < 10,
          noOverflow: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
          heroContains: note.bottom <= hero.bottom
        };
      });
      expect(layout, width + '×' + height).toEqual({
        titleAbove: true, actionsAbove: true, groundBelow: true, noteSeparate: true,
        navSeparate: true, centered: true, noOverflow: true, heroContains: true
      });
    }
  });
});
