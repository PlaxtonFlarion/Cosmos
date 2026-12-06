import {test,expect} from '@playwright/test';
import {universes} from '../../src/content/universes.ts';
import {planSummary} from '../../src/content/knowledge-plan.ts';
test.describe('知识星图原生导航',()=>{
  test.use({javaScriptEnabled:false});
  for(const {slug} of universes)test(slug+' 规划规模与现有入口区分',async({page})=>{
    await page.goto('/microcosm/'+slug+'/#knowledge-plan');
    const plan=page.locator('[data-knowledge-plan]');
    await expect(plan.locator('[data-plan-domains]')).toHaveText(String(planSummary(slug).domains));
    await expect(plan.locator('[data-planned-chapter]')).toHaveCount(planSummary(slug).chapters);
    await expect(plan.locator('[data-plan-readable]')).toHaveText('5');
    await expect(plan.locator('[data-plan-published]')).toHaveText(String(planSummary(slug).published));
    for(const trigger of await plan.locator('details > summary').all())expect((await trigger.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await expect(plan).toContainText('规划规模不是完成度');
  });
  test('Aether 权威应用连接独立 Lease 章节，待建原理不生成空页面',async({page})=>{
    await page.goto('/microcosm/aether/#knowledge-plan');
    const relation=page.locator('[data-knowledge-concept="authority"]');
    await relation.locator('summary').click();
    await expect(relation.locator('[data-concept-owner]')).toHaveAttribute('href','/microcosm/appserver/knowledge/authority/#chapter-lease');
    await relation.locator('[data-concept-owner]').click();
    await expect(page).toHaveURL(/\/microcosm\/appserver\/knowledge\/authority\/#chapter-lease$/);
    await expect(page.locator('#chapter-lease')).toBeVisible();
    await page.goto('/microcosm/fabric/#knowledge-plan');
    const planned=page.locator('[data-knowledge-domain="compute"]');
    await planned.locator('summary').click();
    await expect(planned.locator('[data-planned-chapter="compute-run"] a')).toHaveCount(0);
  });
});

test.describe('秩序创生独立章节',()=>{
  test.use({javaScriptEnabled:false});
  test('独立入口、冲突、队列与终态执行门',async({page})=>{
    await page.goto('/microcosm/appserver/#knowledge-plan');
    await page.locator('[data-knowledge-domain="genesis"] > summary').click();
    await page.locator('[data-planned-chapter="intent-identity"] [data-plan-published-link]').click();
    await expect(page).toHaveURL(/#chapter-intent-identity$/);
    await expect(page.locator('[data-published-chapter]')).toHaveCount(3);
    const c=page.locator('#chapter-intent-identity [data-genesis-case="2"]');
    await page.locator('#chapter-intent-identity input[value="2"]').check();
    await expect(c.locator('[data-genesis-outcome]')).toHaveText('拒绝冲突');
    await expect(c.locator('[data-genesis-turns]')).toHaveText('1');
    await page.goto('/microcosm/appserver/knowledge/lifecycle/#chapter-terminal-gate');
    const gate=page.locator('#chapter-terminal-gate');
    const blocked=gate.locator('[data-genesis-case="2"]');
    await gate.locator('input[value="2"]').check();
    await expect(blocked.locator('[data-genesis-gate]')).toHaveText('T1');
    const accepted=gate.locator('[data-genesis-case="3"]');
    await gate.locator('input[value="3"]').check();
    await expect(accepted.locator('[data-genesis-gate]')).toHaveText('T2');
    await expect(gate.locator('[data-genesis-case]:visible')).toHaveCount(1);
    await page.goto('/microcosm/appserver/#chapter-intent-identity');
    await expect(page.locator('#chapter-intent-identity')).toBeAttached();
    await expect(page.locator('#knowledge-identity')).toBeAttached();
  });
  test('跨世界稳定身份链接优先指向独立章节',async({page})=>{
    await page.goto('/microcosm/aether/#knowledge-plan');
    const relation=page.locator('[data-knowledge-concept="identity"]');
    await relation.locator('summary').click();
    await expect(relation.locator('[data-concept-owner]')).toHaveAttribute('href','/microcosm/appserver/knowledge/genesis/#chapter-intent-identity');
    await relation.locator('[data-concept-owner]').click();
    await expect(page.locator('#chapter-intent-identity')).toBeVisible();
  });
});

test.describe('权威动力学独立场景',()=>{
  test.use({javaScriptEnabled:false});
  test('续约、接管、旧令牌拒绝与未观察窗口',async({page})=>{
    await page.goto('/microcosm/appserver/knowledge/authority/#chapter-lease');
    const lease=page.locator('#chapter-lease');
    await expect(lease.locator('[data-dynamics-case="0"] [data-dynamics-value="2"]')).toHaveText('5');
    const stale=lease.locator('[data-dynamics-case="4"]');
    await stale.locator('summary').click();
    await expect(stale.locator('[data-dynamics-result]')).toHaveText('权威已转移');
    const fence=page.locator('#chapter-fencing');
    await expect(fence.locator('[data-dynamics-case="0"] [data-dynamics-value="1"]')).toHaveText('A');
    await fence.locator('[data-dynamics-case="2"] summary').click();
    await expect(fence.locator('[data-dynamics-case="2"] [data-dynamics-value="1"]')).toHaveText('B');
    await expect(fence.locator('[data-dynamics-case="2"] [data-dynamics-value="2"]')).toHaveText('1');
  });
  test('Worker 跨会话并行而同会话不可重复占用',async({page})=>{
    await page.goto('/microcosm/appserver/knowledge/orchestration/#chapter-worker-scheduling');
    const root=page.locator('#chapter-worker-scheduling');
    await root.locator('[data-dynamics-case="1"] summary').click();
    await expect(root.locator('[data-dynamics-case="1"] [data-dynamics-result]')).toHaveText('会话执行门占用');
    await root.locator('[data-dynamics-case="2"] summary').click();
    await expect(root.locator('[data-dynamics-case="2"] [data-dynamics-value="2"]')).toHaveText('2');
  });
});
