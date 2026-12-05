import { test, expect } from '@playwright/test';

// 同一组真实 DOM 契约覆盖四章，静态参考与滑块关键帧必须保持一致。
const scenes = [
  { slug: 'framix', prefix: 'time', stages: ['slicing', 'capture', 'reconstruction', 'rewind'],
    attributes: [['[data-time-trail]', 'd', 1], ['[data-time-trail]', 'opacity', 1]] },
  { slug: 'fabric', prefix: 'space', stages: ['folding', 'convergence', 'weaving', 'formation'],
    attributes: [['[data-space-face]', 'd', 2], ['[data-space-surface]', 'opacity', 1]] },
  { slug: 'mind', prefix: 'mind', stages: ['perception', 'inference', 'decision', 'action'],
    attributes: [['[data-mind-halo]', 'r', 1], ['[data-mind-gate]', 'opacity', 1], ['[data-mind-receiver]', 'r', 1]] },
  { slug: 'aether', prefix: 'connection', stages: ['isolation', 'discovery', 'connection', 'collaboration'],
    attributes: [['[data-connection-halo]', 'opacity', 6]] },
];

for (const scene of scenes) {
  test(scene.slug + ' 精修层在关键帧与静态参考一致且可逆', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/macrocosm/' + scene.slug + '/');
    const region = page.locator('[data-' + scene.prefix + '-timeline]');
    const slider = region.getByRole('slider');
    await expect(region).toBeVisible();
    const snapshots = [];
    for (const i of [0, 1, 2, 3, 0]) {
      await slider.fill(String(i * 100));
      const still = page.locator('svg[data-' + scene.prefix + '-field="' + scene.stages[i] + '"]');
      const values = [];
      for (const [selector, attribute, count] of scene.attributes) {
        const live = region.locator(selector);
        const reference = still.locator(selector);
        await expect(live).toHaveCount(count);
        await expect(reference).toHaveCount(count);
        for (let n = 0; n < count; n++) {
          const raw = await reference.nth(n).getAttribute(attribute);
          expect(raw).not.toBeNull();
          const expected = attribute === 'd' ? raw : Number(raw).toFixed(3);
          await expect(live.nth(n)).toHaveAttribute(attribute, expected);
          values.push(await live.nth(n).getAttribute(attribute));
        }
      }
      snapshots.push(values);
    }
    expect(snapshots[0]).toEqual(snapshots[4]);
    expect(snapshots[0]).not.toEqual(snapshots[2]);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(region.locator('[data-play]')).toBeDisabled();
    await expect(slider).toHaveAttribute('step', '100');
  });
}
