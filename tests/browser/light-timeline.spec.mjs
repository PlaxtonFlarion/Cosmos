import { test, expect } from '@playwright/test';

test('Memrix 连续光场可拖动、反向定位及主动播放', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto('/macrocosm/memrix/');
  const timeline = page.getByRole('region', { name: '光学时间轴' });
  const slider = timeline.getByRole('slider');
  const button = timeline.locator('[data-play]');
  const detector = timeline.locator('[data-detector]');
  await expect(slider).toHaveAttribute('aria-valuetext', '发光 · 0%');
  await expect(timeline.locator('[data-wavefront]')).toHaveCount(5);
  await slider.fill('100');
  await expect(slider).toHaveAttribute('aria-valuetext', '传播 · 33%');
  await slider.fill('300');
  await expect(detector).toHaveAttribute('opacity', '1.000');
  await slider.fill('0');
  await expect(detector).toHaveAttribute('opacity', '0.120');
  await button.scrollIntoViewIfNeeded();
  await expect(button).toBeEnabled();
  await button.click();
  await page.clock.runFor(800);
  expect(Number(await slider.inputValue())).toBeGreaterThan(0);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await expect(button).toHaveText('播放');
  const stopped = await slider.inputValue();
  await page.clock.runFor(500);
  await expect(slider).toHaveValue(stopped);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await expect(button).toBeEnabled();
  await expect(button).toHaveText('播放');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(button).toBeDisabled();
  await expect(slider).toHaveAttribute('step', '100');
  await slider.focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext', '传播 · 33%');
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext', '衰减 · 67%');
  await page.keyboard.press('End');
  await expect(slider).toHaveAttribute('aria-valuetext', '观测 · 100%');
});

test.describe('Memrix 无脚本降级', () => {
  test.use({ javaScriptEnabled: false });
  test('仅显示可阅读的四阶段静态图文', async ({ page }) => {
    await page.goto('/macrocosm/memrix/');
    await expect(page.locator('[data-light-timeline]')).toBeHidden();
    await expect(page.locator('svg[data-light-field="emission"]')).toBeVisible();
    await expect(page.locator('svg[data-light-field]')).toHaveCount(4);
  });
});

test('光束包络及接收端光晕在四个关键帧与静态参考一致', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/macrocosm/memrix/');
  const region = page.getByRole('region', { name: '光学时间轴' });
  const slider = region.getByRole('slider');
  const envelope = region.locator('[data-envelope]');
  const glow = region.locator('[data-receiver-glow]');
  const initial = await envelope.getAttribute('d');
  for (const [i, stage] of ['emission', 'propagation', 'attenuation', 'observation'].entries()) {
    await slider.fill(String(i * 100));
    const still = page.locator('svg[data-light-field="' + stage + '"]');
    await expect(envelope).toHaveAttribute('d', await still.locator('[data-envelope]').getAttribute('d'));
    await expect(envelope).toHaveAttribute('opacity', Number(await still.locator('[data-envelope]').getAttribute('opacity')).toFixed(3));
    await expect(glow).toHaveAttribute('r', Number(await still.locator('[data-receiver-glow]').getAttribute('r')).toFixed(3));
  }
  await expect(glow).toHaveAttribute('r', '40.000');
  await slider.fill('0');
  await expect(envelope).toHaveAttribute('d', initial);
  await expect(glow).toHaveAttribute('r', '20.640');
  const refs = await page.locator('svg[data-light-field], svg[data-light-timeline-field]').evaluateAll(fields => fields.map(field => {
    const id = field.querySelector('[data-envelope]').getAttribute('fill').match(/^url\(#(.+)\)$/)?.[1];
    return { id, local: [...field.querySelectorAll('linearGradient')].some(gradient => gradient.id === id) };
  }));
  expect(refs).toHaveLength(5);
  expect(refs.every(ref => ref.local)).toBe(true);
  expect(new Set(refs.map(ref => ref.id)).size).toBe(5);
});
