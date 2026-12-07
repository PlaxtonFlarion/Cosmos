import {test,expect} from '@playwright/test';
import {genesisScenes} from '../../src/engine/genesis-order.ts';
import {publishedChapterHref,publishedDomainRoutes} from '../../src/content/knowledge-publications.ts';
test.describe('鲜活知识场景统一契约',()=>{
  test.use({javaScriptEnabled:false,reducedMotion:'reduce'});
  for(const [kind,cases] of Object.entries(genesisScenes))test(kind+' 直接切换全部事件、证据一致及方向键',async({page})=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto(publishedChapterHref('appserver',kind));
    const lab=page.locator('[data-living-scene="'+kind+'"]');
    await expect(lab.locator('[data-scene-case]')).toHaveCount(cases.length);
    for(const i of [...cases.keys(),0]){
      const c=cases[i];
      await lab.getByRole('radio',{name:c.title,exact:true}).check();
      const panel=lab.locator('[data-genesis-case="'+i+'"]');
      await expect(panel).toBeVisible();
      await expect(lab.locator('[data-scene-case]:visible')).toHaveCount(1);
      await expect(panel.locator('[data-genesis-visual]')).toHaveAttribute('data-genesis-visual',kind);
      await expect(panel.locator('[data-genesis-outcome]')).toHaveText(c.outcome);
      if(kind==='intent-identity'){
        const svg=panel.locator('[data-genesis-visual]');
        const route=['create','reuse','conflict'][i];
        const focus=svg.locator('[data-knowledge-focus]');
        await expect(focus).toHaveCount(1);
        await expect(focus).toHaveAttribute('data-knowledge-focus',route==='conflict'?'identity-check':'durable-record');
        await expect(focus).toHaveAttribute('data-focus-warning',String(route==='conflict'));
        await expect(svg.locator('[data-identity-route]')).toHaveCount(1);
        await expect(svg.locator('[data-identity-route]')).toHaveAttribute('data-identity-route',route);
        await expect(svg.locator('[data-identity-request]')).toHaveAttribute('data-identity-request',i===2?'B':'A');
        await expect(svg.locator('[data-identity-record]')).toHaveCount(c.state.turns.length);
        const turn=c.state.turns.find(turn=>turn.id==='T1');
        await expect(svg.locator('[data-identity-record]')).toHaveAttribute('data-identity-record',turn.id);
        await expect(svg.locator('[data-identity-record]')).toHaveAttribute('data-identity-payload',turn.payload);
      }
      if(kind==='state-machine'){
        const svg=panel.locator('[data-genesis-visual]');
        expect(await svg.locator('[data-state-transition]').evaluateAll(nodes=>nodes.map(n=>n.dataset.stateTransition))).toEqual(['queued-running','running-interrupting','interrupting-terminal','running-terminal']);
        const active=svg.locator('[data-transition-active="true"]');
        await expect(active).toHaveCount(i===3?0:1);
        if(i!==3)await expect(active).toHaveAttribute('data-state-transition',['queued-running','running-interrupting','interrupting-terminal'][i]);
        await expect(svg.locator('[data-rejected-transition="terminal-running"]')).toHaveCount(i===3?1:0);
        await expect(svg.locator('[data-current-state="true"]')).toHaveAttribute('data-state-node',c.state.turns.find(turn=>turn.id==='T1').phase);
      }
      await expect(panel.locator('[data-genesis-turns]')).toHaveText(String(c.state.turns.length));
      await expect(panel.locator('[data-genesis-gate]')).toHaveText(c.state.gate??'空闲');
      await expect(panel.locator('[data-genesis-queue]')).toHaveText(c.state.queue.join(' → ')||'空');
      await expect(panel.locator('[data-genesis-connection]')).toContainText(c.state.connected?'已连接':'已断开');
      await expect.poll(()=>panel.locator('svg').evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0);
    }
    await lab.getByRole('radio').first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(lab.getByRole('radio').nth(1)).toBeChecked();
  });
  test('八领域共 24 章复用唯一选择契约，每页三个独立场景',async({page})=>{
    for(const r of publishedDomainRoutes().filter(r=>r.world==='appserver')){
      await page.goto(r.href);
      await expect(page.locator('[data-living-scene]')).toHaveCount(3);
      for(const scene of await page.locator('[data-living-scene]').all()){
        const radios=scene.getByRole('radio');
        expect(await radios.count()).toBeGreaterThanOrEqual(3);
        await expect(radios.first()).toBeChecked();
        await expect(scene.locator('[data-scene-case]:visible')).toHaveCount(1);
        await radios.last().check();
        await expect(scene.locator('[data-scene-case]:visible')).toHaveCount(1);
        await expect(radios.last()).toBeChecked();
      }
    }
  });
});
