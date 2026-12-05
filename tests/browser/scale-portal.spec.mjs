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

test('支持时共享星域过渡标识，减少动效时不启用', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const mode of ['macrocosm', 'microcosm']) {
    await page.goto('/' + mode + '/aether/');
    const mark = page.locator('.scale-mark');
    const supported = await page.evaluate(() => CSS.supports('view-transition-name', 'scale-aether'));
    if (supported) {
      await expect(mark).toHaveCSS('view-transition-name', 'scale-aether');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect(mark).toHaveCSS('view-transition-name', 'none');
      await page.emulateMedia({ reducedMotion: 'no-preference' });
    }
  }
});
