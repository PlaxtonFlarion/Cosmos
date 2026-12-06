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
  test('Aether 权威应用连接 AppServer 已有导读，待建原理不生成空页面',async({page})=>{
    await page.goto('/microcosm/aether/#knowledge-plan');
    const relation=page.locator('[data-knowledge-concept="authority"]');
    await relation.locator('summary').click();
    await expect(relation.locator('[data-concept-owner]')).toHaveAttribute('href','/microcosm/appserver/#knowledge-authority');
    await relation.locator('[data-concept-owner]').click();
    await expect(page).toHaveURL(/\/microcosm\/appserver\/#knowledge-authority$/);
    const target=page.locator('#knowledge-authority');
    if(await target.getAttribute('open')===null)await target.locator(':scope > summary').click();
    await expect(target.locator('[data-authority-field]')).toBeVisible();
    const planned=page.locator('[data-knowledge-domain="orchestration"]');
    await planned.locator('summary').click();
    await expect(planned.locator('[data-planned-chapter="worker-scheduling"] a')).toHaveCount(0);
  });
});

test.describe('秩序创生独立章节',()=>{
  test.use({javaScriptEnabled:false});
  test('独立入口、冲突、队列与终态执行门',async({page})=>{
    await page.goto('/microcosm/appserver/#knowledge-plan');
    await page.locator('[data-knowledge-domain="genesis"] > summary').click();
    await page.locator('[data-planned-chapter="intent-identity"] [data-plan-published-link]').click();
    await expect(page).toHaveURL(/#chapter-intent-identity$/);
    await expect(page.locator('[data-published-chapter]')).toHaveCount(7);
    const c=page.locator('#chapter-intent-identity [data-genesis-case="2"]');
    await c.locator('summary').click();
    await expect(c.locator('[data-genesis-outcome]')).toHaveText('拒绝冲突');
    await expect(c.locator('[data-genesis-turns]')).toHaveText('1');
    const gate=page.locator('#chapter-terminal-gate');
    const blocked=gate.locator('[data-genesis-case="2"]');
    await blocked.locator('summary').click();
    await expect(blocked.locator('[data-genesis-gate]')).toHaveText('T1');
    const accepted=gate.locator('[data-genesis-case="3"]');
    await accepted.locator('summary').click();
    await expect(accepted.locator('[data-genesis-gate]')).toHaveText('T2');
    await expect(gate.locator('[data-genesis-case][open]')).toHaveCount(1);
    await expect(page.locator('#knowledge-identity')).toBeAttached();
  });
  test('跨世界稳定身份链接优先指向独立章节',async({page})=>{
    await page.goto('/microcosm/aether/#knowledge-plan');
    const relation=page.locator('[data-knowledge-concept="identity"]');
    await relation.locator('summary').click();
    await expect(relation.locator('[data-concept-owner]')).toHaveAttribute('href','/microcosm/appserver/#chapter-intent-identity');
    await relation.locator('[data-concept-owner]').click();
    await expect(page.locator('#chapter-intent-identity')).toBeVisible();
  });
});
