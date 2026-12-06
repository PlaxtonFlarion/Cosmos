import { test, expect } from '@playwright/test';

test('时间轴可连续正向及反向拖动，DOM 槽位保持稳定', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/macrocosm/appserver/');
  const timeline = page.getByRole('region', { name: '引力时间轴' });
  const slider = timeline.getByRole('slider', { name: '叙事进度' });
  const particle = timeline.locator('[data-particles] circle').first();
  const initial = await particle.getAttribute('cx');
  await expect(slider).toHaveAttribute('aria-valuetext', '混沌 · 0%');
  await slider.fill('37');
  await expect(slider).toHaveAttribute('aria-valuetext', '引力 · 37%');
  await expect(particle).not.toHaveAttribute('cx', initial);
  await slider.focus();
  await page.keyboard.press('End');
  await expect(slider).toHaveAttribute('aria-valuetext', '重建 · 100%');
  await page.keyboard.press('Home');
  await expect(slider).toHaveAttribute('aria-valuetext', '混沌 · 0%');
  await expect(particle).toHaveAttribute('cx', initial);
  await expect(timeline.locator('[data-particles] circle')).toHaveCount(72);
  await expect(timeline.locator('[data-orbits] ellipse')).toHaveCount(4);
});

test('减少动态效果时仅切换五个确定性关键帧', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/macrocosm/appserver/');
  const slider = page.getByRole('slider', { name: '叙事进度' });
  await expect(slider).toHaveAttribute('step', '25');
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext', '引力 · 25%');
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext', '秩序 · 50%');
});

test.describe('禁用脚本', () => {
  test.use({ javaScriptEnabled: false });
  test('隐藏未初始化时间轴，保留五阶段图文', async ({ page }) => {
    await page.goto('/macrocosm/appserver/');
    await expect(page.locator('[data-gravity-timeline]')).toBeHidden();
    await expect(page.locator('svg[data-gravity-field="chaos"]')).toBeVisible();
    await expect(page.getByRole('region', { name: '秩序如何诞生' }).locator('details')).toHaveCount(5);
  });
});


test('主动播放、暂停、重播和手动定位互斥', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto('/macrocosm/appserver/');
  const timeline = page.getByRole('region', { name: '引力时间轴' });
  const slider = timeline.getByRole('slider');
  const button = timeline.locator('[data-play]');
  await button.scrollIntoViewIfNeeded();
  await expect(button).toBeEnabled();
  await page.clock.runFor(500);
  await expect(slider).toHaveValue('0');
  await button.click();
  await expect(button).toHaveText('暂停');
  await page.clock.runFor(800);
  expect(Number(await slider.inputValue())).toBeGreaterThan(0);
  await button.click();
  await expect(button).toHaveText('播放');
  const paused = await slider.inputValue();
  await page.clock.runFor(1000);
  await expect(slider).toHaveValue(paused);
  await slider.fill('99');
  await button.click();
  await page.clock.runFor(800);
  await expect(slider).toHaveValue('100');
  await expect(button).toHaveText('播放');
  await button.click();
  await page.clock.runFor(400);
  expect(Number(await slider.inputValue())).toBeLessThan(10);
  await slider.fill('37');
  await expect(button).toHaveText('播放');
  await page.clock.runFor(400);
  await expect(slider).toHaveValue('37');
});

test('离屏、页面挂起及减少动态效果均停止播放，且不会自行恢复', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto('/macrocosm/appserver/');
  const timeline = page.getByRole('region', { name: '引力时间轴' });
  const button = timeline.locator('[data-play]');
  const slider = timeline.getByRole('slider');
  await button.scrollIntoViewIfNeeded();
  await expect(button).toBeEnabled();
  await button.click();
  await page.clock.runFor(500);
  await page.locator('footer').scrollIntoViewIfNeeded();
  await expect(button).toBeDisabled();
  await expect(button).toHaveText('播放');
  const stopped = await slider.inputValue();
  await page.clock.runFor(1000);
  await expect(slider).toHaveValue(stopped);
  await button.scrollIntoViewIfNeeded();
  await expect(button).toBeEnabled();
  await expect(button).toHaveText('播放');
  await button.click();
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await expect(button).toBeDisabled();
  await expect(button).toHaveText('播放');
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await expect(button).toBeEnabled();
  await expect(button).toHaveText('播放');
  await button.click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(button).toBeDisabled();
  await expect(button).toHaveText('播放');
  await expect(slider).toHaveAttribute('step', '25');
  expect(Number(await slider.inputValue()) % 25).toBe(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(button).toBeEnabled();
  await expect(button).toHaveText('播放');
});


test('静态图与时间轴光学层一致，SVG 渐变标识隔离且远景不随帧更新', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/macrocosm/appserver/');
  const timeline = page.getByRole('region', { name: '引力时间轴' });
  const slider = timeline.getByRole('slider');
  const halo = timeline.locator('[data-halo]');
  const background = timeline.locator('[data-backdrop] path');
  await expect(background).toHaveCount(2);
  const original = await background.first().getAttribute('d');
  await slider.fill('50');
  await expect(halo).toHaveAttribute('opacity', '0.920');
  await expect(halo).toHaveAttribute('r', '55.000');
  await expect(background.first()).toHaveAttribute('d', original);
  await slider.fill('75');
  await expect(halo).toHaveAttribute('opacity', '0.380');
  const ids = await page.locator('svg[data-gravity-field] radialGradient, svg[data-timeline-field] radialGradient').evaluateAll(elements => elements.map(el => el.id));
  expect(ids).toHaveLength(18);
  expect(new Set(ids).size).toBe(ids.length);
  const references = await page.locator('svg[data-gravity-field], svg[data-timeline-field]').evaluateAll(fields => fields.every(field =>
    [...field.querySelectorAll('[data-halo], [data-core], [data-disk-glow]')].every(el => {
      const id = el.getAttribute('fill')?.match(/^url\(#(.+)\)$/)?.[1];
      return !!id && [...field.querySelectorAll('radialGradient')].some(gradient => gradient.id === id);
    })
  ));
  expect(references).toBe(true);
});


test('星尘盘在五个关键帧与静态参考一致，纹理固定且可逆', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/macrocosm/appserver/');
  const timeline = page.getByRole('region', { name: '引力时间轴' });
  const slider = timeline.getByRole('slider');
  const disk = timeline.locator('[data-disk]');
  const dust = disk.locator('[data-disk-dust]');
  const original = await dust.getAttribute('d');
  const initial = await disk.getAttribute('transform');
  const stages = ['chaos', 'gravity', 'order', 'disorder', 'reconstruction'];
  for (const [i, stage] of stages.entries()) {
    await slider.fill(String(i * 25));
    const still = page.locator('svg[data-gravity-field="' + stage + '"] [data-disk]');
    await expect(disk).toHaveAttribute('transform', await still.getAttribute('transform'));
    await expect(disk).toHaveAttribute('opacity', Number(await still.getAttribute('opacity')).toFixed(3));
    await expect(dust).toHaveAttribute('d', original);
    await expect(still.locator('[data-disk-dust]')).toHaveAttribute('d', original);
  }
  await slider.fill('0');
  await expect(disk).toHaveAttribute('transform', initial);
  await expect(disk).toHaveAttribute('opacity', '0.080');
});


test('引力关键帧由构建端提供，连续插值保持原有纯模型与无效数据静态回退', async ({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/macrocosm/appserver/');
  const timeline=page.locator('[data-gravity-timeline]'),svg=timeline.locator('[data-timeline-field]');
  const {gravityKeyframes,gravityFieldAt}=await import('../../src/engine/gravity-field.ts');
  const raw=await svg.getAttribute('data-scene-keyframes');
  expect(JSON.parse(raw)).toEqual(gravityKeyframes);
  for(const value of [0,13,37,50,74,100,37,0]){
    await timeline.getByRole('slider').fill(String(value));
    const expected=gravityFieldAt(value/100);
    const coordinates=await svg.locator('[data-particles] circle').evaluateAll(nodes=>nodes.map(node=>[node.getAttribute('cx'),node.getAttribute('cy')]));
    expect(coordinates).toEqual(expected.particles.map(p=>[p.x.toFixed(3),p.y.toFixed(3)]));
  }
  // 在初始化前破坏数据契约，仍保留五个原生静态阶段。
  await page.route('**/macrocosm/appserver/',async route=>{
    const response=await route.fetch();
    const html=(await response.text()).replace(/data-scene-keyframes="[^"]*"/,'data-scene-keyframes="invalid"');
    await route.fulfill({response,body:html});
  });
  await page.reload();
  await expect(timeline).toBeHidden();
  await expect(page.locator('svg[data-gravity-field="chaos"]')).toBeVisible();
});
