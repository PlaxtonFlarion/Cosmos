import { test, expect } from '@playwright/test';
import { guideIndex, referenceIndex } from '../../src/content/microcosm-catalog.ts';
import { universes } from '../../src/content/universes.ts';

test('技术检索支持命令、中文、产品过滤与无结果恢复', async ({ page }) => {
  await page.goto('/microcosm/');
  const search = page.getByRole('searchbox', { name: '搜索技术文档' });
  await search.fill('MEMRIX --storm');
  const entries = page.locator('[data-guide-entry]:visible');
  await expect(entries).toHaveCount(1);
  await expect(entries.first()).toContainText('Memrix');
  await search.fill('帧率');
  await expect(entries.first()).toBeVisible();
  await page.getByLabel('产品范围').selectOption('framix');
  await expect(entries.first()).toContainText('Framix');
  await search.fill('不存在的关键词XYZ');
  await expect(entries).toHaveCount(0);
  await expect(page.locator('[data-guide-count]')).toContainText('没有匹配');
  await search.fill('');
  await expect(entries).toHaveCount(2);
  await entries.first().getByRole('link').click();
  await expect(page).toHaveURL(/\/microcosm\/framix\/#getting-started$/);
});

test('六章实验使用真实滑块输入且不访问外部网络', async ({ page }) => {
  const external = [];
  page.on('request', request => { if (!request.url().startsWith('http://127.0.0.1:4321/')) external.push(request.url()); });
  for (const { slug } of universes) {
    await page.goto('/microcosm/' + slug + '/');
    const lab = page.locator('[data-micro-lab]');
    const slider = lab.getByRole('slider');
    const before = await lab.locator('[data-lab-result]').textContent();
    const maximum = await slider.getAttribute('max');
    await slider.fill(maximum);
    await expect(lab.locator('[data-lab-result]')).not.toHaveText(before);
  }
  expect(external).toEqual([]);
});

test.describe('静态技术指南', () => {
  test.use({ javaScriptEnabled: false });
  test('六章目录、概念边界、版本来源与旧站入口无需脚本', async ({ page }) => {
    await page.goto('/microcosm/');
    await expect(page.locator('[data-guide-controls]')).toBeHidden();
    await expect(page.locator('[data-guide-entry]')).toHaveCount(guideIndex.length + referenceIndex.length);
    for (const { slug } of universes) {
      await page.goto('/microcosm/' + slug + '/');
      const guide = page.locator('[data-product-guide]');
      await expect(guide.getByRole('navigation', { name: '技术目录' })).toBeVisible();
      await expect(guide.locator('[data-lab-result]')).toBeVisible();
      await expect(guide.locator('[data-lab-control]')).toBeHidden();
      if (['memrix','framix','mind'].includes(slug)) await expect(guide.getByRole('link', { name: '公开手册原文 ↗' }).first()).toHaveAttribute('href', /\/blob\/[a-f0-9]{40}\//);
      else await expect(guide.locator('.notice')).toContainText('通用教学示例');
    }
    await page.goto('/microcosm/mind/');
    await expect(page.locator('#references li')).toHaveCount(27);
    await expect(page.getByRole('link', { name: '打开现有 Mind 文档站 ↗' })).toHaveAttribute('href','https://www.appserverx.com/');
  });
});
