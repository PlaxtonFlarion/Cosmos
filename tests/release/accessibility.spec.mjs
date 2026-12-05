import { test, expect } from '@playwright/test';
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { siteRoutes } from '../../src/content/site-routes.ts';

const require = createRequire(import.meta.url);
const axePath = require.resolve('axe-core/axe.min.js');
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const width of [390, 1440]) {
  test('WCAG 自动化专项：' + width, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'Chromium', 'axe 在 Chromium 的两个视口执行；跨引擎结构验收由独立用例覆盖');
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    const evidence = [];
    for (const route of siteRoutes) {
      await page.goto(route);
      await expect(page.locator('main h1')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await page.addScriptTag({ path: axePath });
      const result = await page.evaluate(async tags => {
        const results = await window.axe.run(document, { runOnly: { type: 'tag', values: tags } });
        const summarize = items => items.map(item => ({
          id: item.id, impact: item.impact, help: item.help, helpUrl: item.helpUrl,
          nodes: item.nodes.map(node => ({ target: node.target, impact: node.impact, failureSummary: node.failureSummary })),
        }));
        return { version: results.testEngine.version, violations: summarize(results.violations), incomplete: summarize(results.incomplete), passes: results.passes.map(rule => rule.id) };
      }, tags);
      evidence.push({ route, ...result });
      // 每页先保存证据，即使后续断言失败也可定位全部已执行的结果。
      await writeFile(testInfo.outputPath('axe-results.json'), JSON.stringify({ width, tags, pages: evidence }, null, 2));
      const blockers = result.violations.filter(rule => rule.impact === 'critical' || rule.impact === 'serious');
      expect.soft(blockers, route + ' 严重或关键无障碍问题').toEqual([]);
    }
  });
}
