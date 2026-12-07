import {test,expect} from '@playwright/test';
import {universes} from '../../src/content/universes.ts';
import {getDomains,planSummary,plannedSeedHref,plannedChapterHref,conceptsFor} from '../../src/content/knowledge-plan.ts';
import {publishedChapterHref} from '../../src/content/knowledge-publications.ts';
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
  test('Aether 权威应用连接独立 Lease 章节',async({page})=>{
    await page.goto('/microcosm/aether/#knowledge-plan');
    const relation=page.locator('[data-knowledge-concept="authority"]');
    await relation.locator('summary').click();
    await expect(relation.locator('[data-concept-owner]')).toHaveAttribute('href','/microcosm/appserver/knowledge/authority/#chapter-lease');
    await relation.locator('[data-concept-owner]').click();
    await expect(page).toHaveURL(/\/microcosm\/appserver\/knowledge\/authority\/#chapter-lease$/);
    await expect(page.locator('#chapter-lease')).toBeVisible();
  });
  test('Fabric 全部独立章节链接与真实锚点一致',async({page})=>{
    await page.goto('/microcosm/fabric/#knowledge-plan');
    const plan=page.locator('[data-knowledge-plan]');
    const destinations=[];
    for(const [domain,,chapters] of getDomains('fabric')){
      const group=plan.locator('[data-knowledge-domain="'+domain+'"]');
      await group.locator('summary').click();
      const hrefs=[];
      for(const [id] of chapters){
        const node=group.locator('[data-planned-chapter="'+id+'"]');
        const expected='/microcosm/fabric/knowledge/'+domain+'/#chapter-'+id;
        expect(publishedChapterHref('fabric',id)).toBe(expected);
        await expect(node.locator('a')).toHaveCount(1);
        await expect(node.locator('[data-plan-published-link]')).toHaveAttribute('href',expected);
        hrefs.push(expected);
      }
      destinations.push({domain,hrefs});
    }
    expect(destinations.flatMap(d=>d.hrefs)).toHaveLength(25);
    for(const {domain,hrefs} of destinations){
      const response=await page.goto(hrefs[0]);
      expect(response?.status()).toBe(200);
      await expect(page.locator('[data-tutorial]')).toHaveAttribute('data-tutorial',domain);
      await expect(page.locator('[data-published-chapter]')).toHaveCount(hrefs.length);
      for(const href of hrefs)await expect(page.locator('#'+href.split('#')[1])).toBeVisible();
    }
  });
  test('Aether 八域二十四章、十项跨世界关系及五个历史导读保持可达',async({page})=>{
    test.setTimeout(60000);
    await page.goto('/microcosm/aether/#knowledge-plan');
    const plan=page.locator('[data-knowledge-plan="aether"]'),destinations=[];
    await expect(plan).toContainText('独立章节已全部实现');
    const concepts=conceptsFor('aether');
    expect(concepts).toHaveLength(10);
    for(const c of concepts){
      const group=plan.locator('[data-knowledge-concept="'+c.id+'"]');
      await group.locator('summary').click();
      const href=plannedChapterHref(c.owner);
      expect(href).toBeTruthy();
      await expect(group.locator('[data-concept-owner]')).toHaveAttribute('href',href);
      for(const address of c.applications.filter(a=>a[0]==='aether')){
        await expect(group.locator('li a')).toHaveAttribute('href',publishedChapterHref(...address));
      }
      await expect(group).toContainText(c.boundary);
      const response=await page.request.get(href);
      expect(response.status()).toBe(200);
      const anchor=href.split('#')[1];
      expect(await response.text()).toContain('id="'+anchor+'"');
      await group.locator('summary').click();
    }
    const seeds=new Set();
    for(const [domain,,chapters] of getDomains('aether')){
      const group=plan.locator('[data-knowledge-domain="'+domain+'"]');
      await group.locator('summary').click();
      const hrefs=[];
      for(const [id,,seed] of chapters){
        const href=publishedChapterHref('aether',id);
        expect(href).toBe('/microcosm/aether/knowledge/'+domain+'/#chapter-'+id);
        const node=group.locator('[data-planned-chapter="'+id+'"]');
        await expect(node.locator('a')).toHaveCount(1);
        await expect(node.locator('[data-plan-published-link]')).toHaveAttribute('href',href);
        hrefs.push(href);
        if(seed)seeds.add(plannedSeedHref(['aether',id]));
      }
      destinations.push({domain,hrefs});
    }
    expect(destinations.flatMap(d=>d.hrefs)).toHaveLength(24);
    expect(seeds.size).toBe(5);
    for(const href of seeds){
      const response=await page.request.get(href);
      expect(response.status()).toBe(200);
      expect(await response.text()).toContain('id="'+href.split('#')[1]+'"');
    }
    for(const {domain,hrefs} of destinations){
      const response=await page.goto(hrefs[0]);
      expect(response?.status()).toBe(200);
      await expect(page.locator('[data-tutorial]')).toHaveAttribute('data-tutorial',domain);
      await expect(page.locator('[data-published-chapter]')).toHaveCount(3);
      for(const href of hrefs)await expect(page.locator('#'+href.split('#')[1])).toBeVisible();
    }
  });
  test('待建主题保留真实导读入口，不生成空页面',async({page})=>{
    // Memrix 尚无独立章节；Aether 已实现并保留历史导读路径。
    await page.goto('/microcosm/memrix/#knowledge-plan');
    const group=page.locator('[data-knowledge-domain="observation"]');
    await group.locator('summary').click();
    const pending=group.locator('[data-planned-chapter="target-process"]');
    expect(publishedChapterHref('memrix','target-process')).toBeUndefined();
    expect(plannedSeedHref(['memrix','target-process'])).toBeUndefined();
    await expect(pending).toContainText('待建设');
    await expect(pending.locator('a')).toHaveCount(0);
    await page.goto('/microcosm/aether/#knowledge-plan');
    const scheduling=page.locator('[data-knowledge-domain="evidence"]');
    await scheduling.locator('summary').click();
    const seed=scheduling.locator('[data-planned-chapter="timeline"]');
    await expect(seed.locator('[data-plan-published-link]')).toHaveAttribute('href',publishedChapterHref('aether','timeline'));
    const historical=await page.request.get(plannedSeedHref(['aether','timeline']));
    expect(historical.status()).toBe(200);
    const response=await page.request.get('/microcosm/memrix/knowledge/observation/');
    expect(response.status()).toBe(404);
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
