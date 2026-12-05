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
  await page.goto('/');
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
  await expect.poll(() => page.evaluate(() => window.horizonDraws)).toBeGreaterThan(before + 1);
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
