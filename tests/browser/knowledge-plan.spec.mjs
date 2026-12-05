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
    const planned=page.locator('[data-knowledge-domain="genesis"]');
    await planned.locator('summary').click();
    await expect(planned.locator('[data-planned-chapter="system-boundaries"] a')).toHaveCount(0);
  });
});
