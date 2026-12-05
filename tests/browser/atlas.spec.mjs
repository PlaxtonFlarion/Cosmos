import { test, expect } from '@playwright/test';
import { universes } from '../../src/content/universes.ts';

test.describe('原生星图交互', () => {
  test.use({ javaScriptEnabled: false });
  test('六颗星可用键盘访问，锚点可分享且双尺度真实链接有效', async ({ page }) => {
    await page.goto('/atlas/');
    const map = page.getByRole('navigation', { name: '星域导航' });
    const nodes = map.locator('a[data-atlas-node]');
    await expect(nodes).toHaveCount(universes.length);
    for (const [i, universe] of universes.entries()) {
      const node = nodes.nth(i);
      await expect(node).toHaveAccessibleName(universe.name + ' · ' + universe.title);
      await expect(node).toHaveAttribute('href', '#sector-' + universe.slug);
      await node.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(new RegExp('#sector-' + universe.slug + '$'));
      const sector = page.locator('article.atlas-sector:target');
      await expect(sector).toHaveAttribute('id', 'sector-' + universe.slug);
      await expect(sector.getByRole('heading', { name: universe.title })).toBeVisible();
      await expect(sector.getByRole('link', { name: '探索宏观故事 ↗' })).toHaveAttribute('href', '/macrocosm/' + universe.slug + '/');
      await expect(sector.getByRole('link', { name: '进入微观技术 ↘' })).toHaveAttribute('href', '/microcosm/' + universe.slug + '/');
      await sector.getByRole('link', { name: '返回星图 ↑' }).click();
      await expect(page).toHaveURL(/#atlas-map$/);
    }
    await page.goto('/atlas/#sector-mind');
    await expect(page.locator('article.atlas-sector:target')).toHaveAttribute('id', 'sector-mind');
    await page.locator('article.atlas-sector:target a[href="/microcosm/mind/"]').click();
    await expect(page).toHaveURL(/\/microcosm\/mind\/$/);
    await page.goto('/atlas/#sector-aether');
    await page.locator('article.atlas-sector:target a[href="/macrocosm/aether/"]').click();
    await expect(page).toHaveURL(/\/macrocosm\/aether\/$/);
  });

  test('不同视口的星图节点拥有足够点击区域且不重叠', async ({ page }) => {
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/atlas/');
      const map = page.locator('#atlas-map');
      const bounds = await map.boundingBox();
      expect(bounds).not.toBeNull();
      const nodes = await map.locator('a[data-atlas-node]').all();
      const boxes = await Promise.all(nodes.map(node => node.boundingBox()));
      const labels = await Promise.all(nodes.map(node => node.locator('.atlas-node-label').boundingBox()));
      for (const [i, box] of boxes.entries()) {
        expect(box).not.toBeNull();
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
        const label = labels[i];
        expect(label).not.toBeNull();
        for (const item of [box, label]) {
          expect(item.x).toBeGreaterThanOrEqual(bounds.x - 1);
          expect(item.x + item.width).toBeLessThanOrEqual(bounds.x + bounds.width + 1);
          expect(item.y).toBeGreaterThanOrEqual(bounds.y - 1);
          expect(item.y + item.height).toBeLessThanOrEqual(bounds.y + bounds.height + 1);
        }
        for (const other of boxes.slice(i + 1)) {
          expect(box.x + box.width <= other.x || other.x + other.width <= box.x || box.y + box.height <= other.y || other.y + other.height <= box.y).toBe(true);
        }
      }
    }
  });
});
