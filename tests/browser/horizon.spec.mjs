import { test, expect } from '@playwright/test';

test('Horizon 真实 WebGL 绘制后显示画布，减少动态效果时停止连续绘制', async ({ page }) => {
  await page.addInitScript(() => {
    window.horizonDraws = 0;
    const original = WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      if (this.canvas.id === 'horizon-sky') window.horizonDraws++;
      return original.apply(this, args);
    };
  });
  // 明确设置并验证真实媒体查询，不能仅依赖项目默认配置。
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  const canvas = page.locator('#horizon-sky');
  await expect(canvas).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.horizonDraws)).toBeGreaterThan(0);
  // 等待初始尺寸及可见性通知稳定，再检查静态模式不持续绘制。
  await page.evaluate(() => new Promise(resolve => {
    let frames = 0;
    const next = () => ++frames === 8 ? resolve() : requestAnimationFrame(next);
    requestAnimationFrame(next);
  }));
  const before = await page.evaluate(() => window.horizonDraws);
  await page.evaluate(() => new Promise(resolve => {
    let frames = 0;
    const next = () => ++frames === 8 ? resolve() : requestAnimationFrame(next);
    requestAnimationFrame(next);
  }));
  expect(await page.evaluate(() => window.horizonDraws)).toBe(before);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(false);
  await expect.poll(() => page.evaluate(() => window.horizonDraws)).toBeGreaterThan(before + 1);

  // 运行中的动画切换回减少动态效果后也必须停止。
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  await page.evaluate(() => new Promise(resolve => {
    let frames = 0;
    const next = () => ++frames === 8 ? resolve() : requestAnimationFrame(next);
    requestAnimationFrame(next);
  }));
  const stopped = await page.evaluate(() => window.horizonDraws);
  await page.evaluate(() => new Promise(resolve => {
    let frames = 0;
    const next = () => ++frames === 8 ? resolve() : requestAnimationFrame(next);
    requestAnimationFrame(next);
  }));
  expect(await page.evaluate(() => window.horizonDraws)).toBe(stopped);
});

test('Shader 编译失败时隐藏画布并保留可阅读的静态内容', async ({ page }) => {
  await page.addInitScript(() => {
    const original = WebGL2RenderingContext.prototype.shaderSource;
    WebGL2RenderingContext.prototype.shaderSource = function (shader, source) {
      if (this.canvas.id === 'horizon-sky' && this.getShaderParameter(shader, this.SHADER_TYPE) === this.FRAGMENT_SHADER) {
        source += '\nINVALID_HORIZON_SHADER_SYNTAX';
      }
      return original.call(this, shader, source);
    };
  });
  const failed = page.waitForEvent('console', {
    predicate: message => message.text().includes('Horizon 渲染失败，保留静态背景。'),
  });
  await page.goto('/');
  await failed;
  await expect(page.locator('#horizon-sky')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'COSMOS', exact: true })).toBeVisible();
  await expect(page.locator('a.action[href="/macrocosm/"]')).toBeVisible();
});

for (const persisted of [false, true]) {
  test('动态导入期间 pagehide：' + (persisted ? '恢复后挂载' : '离开后不挂载'), async ({ page }) => {
    // 暂停真实模块请求，在导入未完成时注入生命周期事件。
    // 这是受控浏览器事件测试，不代表浏览器实际命中 BFCache。
    let release;
    const blocked = new Promise(resolve => { release = resolve; });
    let markRequested;
    const requested = new Promise(resolve => { markRequested = resolve; });
    await page.route(/\/_astro\/horizon\.[^/]+\.js$/, async route => {
      markRequested(route.request().url());
      await blocked;
      await route.continue();
    });
    await page.addInitScript(() => {
      window.horizonContextAttempts = 0;
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        if (this.id === 'horizon-sky' && /^webgl/.test(kind)) window.horizonContextAttempts++;
        return original.call(this, kind, ...args);
      };
    });
    try {
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      const url = await requested;
      await page.evaluate(persisted => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted })), persisted);
      release();
      // 同一模块的导入完成后再断言，避免仅检查尚未下载的瞬间。
      await page.evaluate(async url => { await import(url); }, url);
      await expect(page.locator('#horizon-sky')).toBeHidden();
      expect(await page.evaluate(() => window.horizonContextAttempts)).toBe(0);
      await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
      if (persisted) {
        await expect(page.locator('#horizon-sky')).toBeVisible();
        await expect.poll(() => page.evaluate(() => window.horizonContextAttempts)).toBeGreaterThan(0);
      } else {
        await expect(page.locator('#horizon-sky')).toBeHidden();
        expect(await page.evaluate(() => window.horizonContextAttempts)).toBe(0);
      }
      await expect(page.locator('main h1')).toBeVisible();
    } finally {
      release();
    }
  });
}
