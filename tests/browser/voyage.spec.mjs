import { test, expect } from '@playwright/test';
import { universes } from '../../src/content/universes.ts';

test('首页六章真实场景支持手动接管与恢复跟随滚动', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const chapters = page.locator('[data-voyage-chapter]');
  await expect(chapters).toHaveCount(6);
  for (const u of universes) {
    const section = page.locator('#voyage-' + u.slug);
    await expect(section.locator('[data-voyage-scene] svg')).toHaveCount(1);
    await expect(section.getByRole('link', {name:'进入完整故事 ↗'})).toHaveAttribute('href','/macrocosm/' + u.slug + '/');
    const slider = section.getByRole('slider', {name:'场景进度'});
    await slider.scrollIntoViewIfNeeded();
    await slider.fill('0');
    const follow = section.getByRole('button', {name:'跟随滚动'});
    await expect(follow).toHaveAttribute('aria-pressed','false');
    const first = await section.locator('[data-voyage-scene] svg').innerHTML();
    await slider.fill(await slider.getAttribute('max'));
    await expect(section.locator('[data-voyage-percent]')).toHaveText('100%');
    expect(await section.locator('[data-voyage-scene] svg').innerHTML()).not.toEqual(first);
    await follow.click();
    await expect(follow).toHaveAttribute('aria-pressed','true');
  }
});

test.describe('无脚本的六章旅程', () => {
  test.use({ javaScriptEnabled: false });
  test('每章保留可见画面、叙事与双尺度链接', async ({ page }) => {
    await page.goto('/');
    for (const u of universes) {
      const chapter = page.locator('#voyage-' + u.slug);
      await expect(chapter.locator('svg')).toBeVisible();
      await expect(chapter.locator('[data-voyage-control]')).toBeHidden();
      await expect(chapter.getByRole('link', {name:'探索技术 ↘'})).toHaveAttribute('href','/microcosm/' + u.slug + '/');
    }
  });
});
