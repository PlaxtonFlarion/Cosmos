import { test, expect } from '@playwright/test';
import { universes } from '../../src/content/universes.ts';

test.describe('尺度跃迁原生导航', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  test('六个星域保持同章双向跃迁与精确星图返回地址', async ({ page }) => {
    for (const { slug } of universes) {
      await page.goto('/macrocosm/' + slug + '/');
      const portal = page.getByRole('navigation', { name: '尺度跃迁' });
      await expect(portal).toHaveAttribute('data-scale-portal', slug);
      const inward = portal.getByRole('link', { name: '尺度跃迁 · 进入微观宇宙 ↘' });
      await expect(inward).toHaveAttribute('href', '/microcosm/' + slug + '/');
      await expect(portal.getByRole('link', { name: '返回所属星域 ↗' })).toHaveAttribute('href', '/atlas/#sector-' + slug);
      await inward.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(new RegExp('/microcosm/' + slug + '/$'));
      await expect(portal).toHaveAttribute('data-scale-portal', slug);
      const outward = portal.getByRole('link', { name: '返回宏观宇宙 ↗' });
      await expect(outward).toHaveAttribute('href', '/macrocosm/' + slug + '/');
      await expect(portal.getByRole('link', { name: '返回所属星域 ↗' })).toHaveAttribute('href', '/atlas/#sector-' + slug);
      await outward.click();
      await expect(page).toHaveURL(new RegExp('/macrocosm/' + slug + '/$'));
    }
    await page.goto('/microcosm/mind/');
    await page.getByRole('navigation', { name: '尺度跃迁' }).getByRole('link', { name: '返回所属星域 ↗' }).click();
    await expect(page).toHaveURL(/\/atlas\/#sector-mind$/);
    await expect(page.locator('article.atlas-sector:target')).toHaveAttribute('id', 'sector-mind');
  });
});

// 旧版跨文档过渡会在连续导航中拦截点击；保持真实链接与默认动作。
for (const reducedMotion of ['no-preference', 'reduce']) {
  test('尺度门户连续点击不受过渡遮罩影响：' + reducedMotion, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto('/macrocosm/aether/');
    const portal = page.getByRole('navigation', { name: '尺度跃迁' });
    for (let i = 0; i < 3; i++) {
      await expect(portal).toBeVisible();
      await portal.getByRole('link', { name: '尺度跃迁 · 进入微观宇宙 ↘' }).click();
      await expect(page).toHaveURL(/\/microcosm\/aether\/$/);
      await portal.getByRole('link', { name: '返回宏观宇宙 ↗' }).click();
      await expect(page).toHaveURL(/\/macrocosm\/aether\/$/);
    }
  });
}

test('参与叙事导航的页面不启用跨文档动画规则', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const route of ['/', '/atlas/', '/macrocosm/aether/', '/microcosm/aether/']) {
    await page.goto(route);
    const rules = await page.evaluate(() => {
      const collect = list => Array.from(list).flatMap(rule => [
        rule.cssText, ...(rule.cssRules ? collect(rule.cssRules) : []),
      ]);
      return Array.from(document.styleSheets).flatMap(sheet => collect(sheet.cssRules))
        .filter(text => /@view-transition\s*\{[^}]*navigation\s*:\s*auto\b/i.test(text));
    });
    expect(rules, route).toEqual([]);
    if (await page.evaluate(() => CSS.supports('view-transition-name', 'example'))) {
      const mark = page.locator(route === '/' || route === '/atlas/' ? '[data-horizon-mark]' : '.scale-mark');
      await expect(mark).toHaveCSS('view-transition-name', 'none');
    }
  }
});
