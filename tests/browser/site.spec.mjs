import { test, expect } from '@playwright/test';

import { universes } from '../../src/content/universes.ts';

const chapters = universes.map(({ slug }) => slug);

test('首页可阅读、无横向溢出，并能通过链接切换宇宙尺度', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page).toHaveTitle('Cosmos · 尺度之外');
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.svg?v=3');
  const brandMarks = page.locator('.brand-mark');
  await expect(brandMarks).toHaveCount(2);
  for (const mark of await brandMarks.all()) {
    await expect(mark).toHaveCSS('background-image', /favicon\.svg\?v=3/);
  }
  const favicon = await page.request.get('/favicon.svg?v=3');
  expect(favicon.ok()).toBe(true);
  expect(favicon.headers()['content-type']).toContain('image/svg+xml');
  // 标签栏通常以 16px 显示：验证有效图形占比及透明镂空。
  const iconPixels = await page.evaluate(async () => {
    const image = new Image();
    image.src = document.querySelector('link[rel="icon"]').href;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 16;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, 16, 16);
    const { data } = ctx.getImageData(0, 0, 16, 16);
    const alpha = (x, y) => data[(y * 16 + x) * 4 + 3];
    const xs = [], ys = [];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (alpha(x, y) >= 128) { xs.push(x); ys.push(y); }
      }
    }
    return {
      width: Math.max(...xs) - Math.min(...xs) + 1,
      height: Math.max(...ys) - Math.min(...ys) + 1,
      center: alpha(8, 8),
      corners: [alpha(0, 0), alpha(15, 0), alpha(0, 15), alpha(15, 15)]
    };
  });
  expect(iconPixels.width).toBeGreaterThanOrEqual(12);
  expect(iconPixels.height).toBeGreaterThanOrEqual(14);
  expect(iconPixels.center).toBeLessThan(32);
  expect(iconPixels.corners).toEqual([0, 0, 0, 0]);
  await expect(page.getByRole('heading', { name: 'COSMOS', exact: true, level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Cosmos 首页', exact: true })).toBeVisible();
  await expect(page.locator('.horizon-emblem')).toBeVisible();
  await expect(page.locator('.horizon-identity')).toHaveText('HORIZON');
  await expect(page.getByRole('heading', { name: '站在地平线，仰望星空' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await page.locator('a.action[href="/macrocosm/"]').click();
  await expect(page).toHaveURL(/\/macrocosm\/$/);
  await page.locator('a.chapter[href="/macrocosm/appserver/"]').click();
  await expect(page.getByRole('heading', { name: '引力的秩序', exact: true })).toBeVisible();
  await page.locator('a.action[href="/microcosm/appserver/"]').click();
  await expect(page.getByRole('heading', { name: 'AppServer', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('所有章节保留双向尺度入口', async ({ page }) => {
  for (const slug of chapters) {
    await page.goto('/macrocosm/' + slug + '/');
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('a.action[href="/microcosm/' + slug + '/"]')).toBeVisible();
    await page.goto('/microcosm/' + slug + '/');
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('a.action[href="/macrocosm/' + slug + '/"]')).toBeVisible();
  }
});

test('进入视口前不下载或初始化 WebGL，初始化失败仍保留静态背景', async ({ page }) => {
  const rendererRequests = [];
  page.on('request', request => {
    if (/^\/_astro\/horizon\.[^/]+\.js$/.test(new URL(request.url()).pathname)) rendererRequests.push(request.url());
  });
  await page.addInitScript(() => {
    window.horizonContextAttempts = 0;
    window.IntersectionObserver = class {
      constructor(callback) {
        window.enterHorizon = () => callback([{ target: this.target, isIntersecting: true }]);
      }
      observe(target) { this.target = target; }
      disconnect() {}
    };
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      if (kind === 'webgl' || kind === 'webgl2' || kind === 'experimental-webgl') {
        window.horizonContextAttempts++;
        return null;
      }
      return original.call(this, kind, ...args);
    };
  });
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => typeof window.enterHorizon)).toBe('function');
  await expect(page.locator('#horizon-sky')).toBeHidden();
  expect(await page.evaluate(() => window.horizonContextAttempts)).toBe(0);
  expect(rendererRequests).toHaveLength(0);
  await page.evaluate(() => window.enterHorizon());
  await expect.poll(() => rendererRequests.length).toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(() => window.horizonContextAttempts)).toBeGreaterThan(0);
  await expect(page.locator('#horizon-sky')).toBeHidden();
  await expect(page.locator('main h1')).toBeVisible();
});

test('无 WebGL 时保留静态内容和导航', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      if (kind === 'webgl' || kind === 'webgl2' || kind === 'experimental-webgl') return null;
      return original.call(this, kind, ...args);
    };
  });
  await page.goto('/');
  await expect(page.locator('#horizon-sky')).toBeHidden();
  await expect(page.locator('main h1')).toBeVisible();
  await expect(page.locator('a.action[href="/microcosm/"]')).toBeVisible();
});

test.describe('无 JavaScript 的静态体验', () => {
  test.use({ javaScriptEnabled: false });
  test('正文与真实链接不依赖客户端渲染', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#horizon-sky')).toBeHidden();
    await expect(page.locator('main h1')).toBeVisible();
    await page.locator('a.action[href="/microcosm/"]').click();
    await expect(page).toHaveURL(/\/microcosm\/$/);
    await expect(page.locator('a.chapter')).toHaveCount(chapters.length);
  });
});

test('键盘可以访问跳过导航入口', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.locator('a.skip')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
});


test.describe('静态章节连续导航', () => {
  test.use({ javaScriptEnabled: false });
  for (const mode of ['macrocosm', 'microcosm']) {
    test(mode + ' 可按章节顺序完整阅读并返回上一章', async ({ page }) => {
      await page.goto('/' + mode + '/' + chapters[0] + '/');
      for (let index = 0; index < chapters.length; index++) {
        const nav = page.getByRole('navigation', { name: '章节导航' });
        await expect(page).toHaveURL(new RegExp('/' + mode + '/' + chapters[index] + '/$'));
        await expect(nav.getByRole('link', { name: '全部章节' })).toHaveAttribute('href', '/' + mode + '/');
        await expect(nav.locator('[data-chapter-position]')).toHaveText('第 ' + (index + 1) + ' 章，共 ' + chapters.length + ' 章');
        await expect(nav.locator('[data-chapter-position]')).not.toHaveAttribute('aria-label');
        if (index === 0) await expect(nav.locator('a[rel="prev"]')).toHaveCount(0);
        else await expect(nav.locator('a[rel="prev"]')).toHaveAttribute('href', '/' + mode + '/' + chapters[index - 1] + '/');
        if (index < chapters.length - 1) {
          const next = nav.locator('a[rel="next"]');
          await expect(next).toHaveAttribute('href', '/' + mode + '/' + chapters[index + 1] + '/');
          await next.click();
        } else await expect(nav.locator('a[rel="next"]')).toHaveCount(0);
      }
      await page.getByRole('navigation', { name: '章节导航' }).locator('a[rel="prev"]').click();
      await expect(page).toHaveURL(new RegExp('/' + mode + '/' + chapters.at(-2) + '/$'));
      await page.getByRole('navigation', { name: '章节导航' }).getByRole('link', { name: '全部章节' }).click();
      await expect(page).toHaveURL(new RegExp('/' + mode + '/$'));
    });
  }
});


test.describe('Horizon 静态艺术降级', () => {
  test.use({ javaScriptEnabled: false });
  test('无脚本时实际加载轻量星空素材并保留入口', async ({ page }) => {
    const image = page.waitForResponse(response => new URL(response.url()).pathname === '/horizon.svg');
    await page.goto('/');
    const response = await image;
    expect(response.ok()).toBe(true);
    expect(response.headers()['content-type']).toContain('image/svg+xml');
    // 限制原始素材体积，避免静态首屏背景膨胀。
    expect((await response.body()).length).toBeLessThanOrEqual(8 * 1024);
    await expect(page.locator('.hero')).toHaveCSS('background-image', /horizon\.svg/);
    await expect(page.getByRole('heading', { name: 'COSMOS', exact: true, level: 1 })).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.horizon-emblem')).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('link', { name: 'Cosmos 首页', exact: true })).toBeVisible();
    await expect(page.locator('#horizon-sky')).toBeHidden();
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('a.action[href="/macrocosm/"]')).toBeVisible();
    await expect(page.locator('a.action[href="/microcosm/"]')).toBeVisible();
  });
});


test.describe('Horizon 至第一章的静态叙事过渡', () => {
  test.use({ javaScriptEnabled: false });
  test('通过首屏入口及键盘开启第一章', async ({ page }) => {
    await page.goto('/');
    const entrance = page.getByRole('link', { name: '继续旅程 · CONTINUE ↓：光的重量' });
    await expect(entrance).toHaveAttribute('href', '#first-chapter');
    await expect(entrance).toHaveAccessibleName('继续旅程 · CONTINUE ↓：光的重量');
    await entrance.focus();
    await expect(entrance).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#first-chapter$/);
    const gateway = page.getByRole('region', { name: '光的重量' });
    await expect(gateway).toBeVisible();
    await expect(gateway.locator('svg')).toBeVisible();
    const start = gateway.getByRole('link', { name: '开启光的故事 ↗' });
    await expect(start).toHaveAttribute('href', '/macrocosm/memrix/');
    await start.click();
    await expect(page).toHaveURL(/\/macrocosm\/memrix\/$/);
    await expect(page.getByRole('heading', { name: '光的重量', exact: true })).toBeVisible();
    await expect(page.locator('a.action[href="/microcosm/memrix/"]')).toBeVisible();
  });
});


test.describe('AppServer 静态引力叙事', () => {
  test.use({ javaScriptEnabled: false });
  test('五阶段可通过键盘展开和折叠，其他章节不展示引力叙事', async ({ page }) => {
    await page.goto('/macrocosm/appserver/');
    const region = page.getByRole('region', { name: '秩序如何诞生' });
    const stages = region.locator('details');
    await expect(stages).toHaveCount(5);
    const titles = ['混沌', '引力', '秩序', '失序', '重建'];
    for (let index = 0; index < titles.length; index++) {
      const stage = stages.nth(index);
      const summary = stage.locator('summary');
      const description = stage.locator('p');
      await expect(summary).toHaveText(String(index + 1).padStart(2, '0') + ' · ' + titles[index]);
      if (index === 0) await expect(description).toBeVisible();
      else await expect(description).toBeHidden();
      await summary.focus();
      await expect(summary).toBeFocused();
      await page.keyboard.press('Enter');
      if (index === 0) await expect(description).toBeHidden();
      else await expect(description).toBeVisible();
      await page.keyboard.press('Enter');
      if (index === 0) await expect(description).toBeVisible();
      else await expect(description).toBeHidden();
    }
    for (const slug of chapters.filter(slug => slug !== 'appserver')) {
      await page.goto('/macrocosm/' + slug + '/');
      await expect(page.getByRole('region', { name: '秩序如何诞生' })).toHaveCount(0);
    }
  });
});


test.describe('AppServer 五阶段静态视觉', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  test('五个不同的星尘与轨道画面随阶段展开，无需渲染器', async ({ page }) => {
    await page.goto('/macrocosm/appserver/');
    const region = page.getByRole('region', { name: '秩序如何诞生' });
    const fields = region.locator('svg[data-gravity-field]');
    await expect(fields).toHaveCount(5);
    const ids = ['chaos', 'gravity', 'order', 'disorder', 'reconstruction'];
    for (let index = 0; index < ids.length; index++) {
      const field = fields.nth(index);
      await expect(field).toHaveAttribute('data-gravity-field', ids[index]);
      await expect(field).toHaveAttribute('aria-hidden', 'true');
      await expect(field.locator('ellipse')).toHaveCount([0, 2, 4, 1, 3][index]);
      if (index > 0) {
        await expect(field).toBeHidden();
        await region.locator('summary').nth(index).click();
      }
      await expect(field).toBeVisible();
      await expect(field.locator('circle')).toHaveCount(74);
      const bounds = await field.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(page.viewportSize().width + 1);
    }
  });
});

test('窄屏首页与双尺度六章保持可读宽度及一致焦点',async({page})=>{
  await page.setViewportSize({width:360,height:780});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#voyage-appserver');
  const nav=page.getByRole('navigation',{name:'星际旅程章节'});
  await expect(nav.locator('a')).toHaveCount(6);
  for(const link of await nav.locator('a').all())expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
  for(const mode of ['macrocosm','microcosm'])for(const slug of chapters){
    await page.goto('/'+mode+'/'+slug+'/');
    await expect(page.locator('[data-chapter-prelude] h1')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    await expect(page.locator('.chapter-rail [aria-current=page]')).toHaveCount(1);
  }
});

test('首页、双尺度目录及展厅按难度顺序排列，Mind 对外名称一致',async({page})=>{
 const order=['memrix','framix','mind','aether','fabric','appserver'];
 await page.goto('/');
 expect(await page.locator('[data-voyage-chapter]').evaluateAll(nodes=>nodes.map(n=>n.dataset.voyageChapter))).toEqual(order);
 expect(await page.locator('[data-voyage-link]').evaluateAll(nodes=>nodes.map(n=>n.dataset.voyageLink))).toEqual(order);
 expect(await page.locator('[data-gallery-select]').evaluateAll(nodes=>nodes.map(n=>n.dataset.gallerySelect))).toEqual(order);
 for(const mode of ['macrocosm','microcosm']){
  await page.goto('/'+mode+'/');
  expect(await page.locator('[data-chapter-index] [data-world]').evaluateAll(nodes=>nodes.map(n=>n.dataset.world))).toEqual(order);
 }
 await page.goto('/microcosm/mind/');await expect(page.locator('main h1')).toHaveText('Mind');
});
