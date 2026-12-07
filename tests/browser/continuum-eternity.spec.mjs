import {test,expect} from '@playwright/test';
import {eternityTrials} from '../../src/engine/continuum-eternity.ts';
import {publishedChapterHref} from '../../src/content/knowledge-publications.ts';
test.describe('连续性与永续原生实验',()=>{
  test.use({javaScriptEnabled:false,reducedMotion:'reduce'});
  for(const [kind,trials] of Object.entries(eternityTrials))test(kind+' 条件、图面与模型一致',async({page})=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto(publishedChapterHref('appserver',kind));
    expect(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
    const lab=page.locator('[data-eternity-lab="'+kind+'"]');
    await expect(lab.locator('[data-eternity-trial]')).toHaveCount(trials.length);
    for(const trial of [...trials,trials[0]]){
      await lab.getByRole('radio',{name:trial.choice,exact:true}).check();
      const panel=lab.locator('[data-eternity-trial="'+trial.id+'"]');
      await expect(panel).toBeVisible();
      await expect(lab.locator('[data-eternity-trial]:visible')).toHaveCount(1);
      await expect(panel.locator('[data-eternity-result]')).toHaveText(trial.result);
      await expect(panel.getByRole('img')).toBeVisible();
      const svg=panel.locator('svg');
      const warning=kind==='context-compaction'?!trial.flow[0]:kind==='event-replay'?['gap','foreign','conflict'].includes(trial.id):!trial.flow[1];
      await expect(svg.locator('[data-eternity-warning]')).toHaveAttribute('data-eternity-warning',String(warning));
      if(kind==='event-replay'){
        await expect(svg.locator('[data-replay-applied="true"]')).toHaveCount(Number(trial.values[1]));
        expect(await svg.locator('[data-replay-applied="true"]').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.replayEvent)))).toEqual(Array.from({length:Number(trial.values[1])},(_,i)=>i+1));
      }
      if(kind==='context-compaction'){
        const capacity=Number(trial.values[0]),required=trial.required,reserve=Number(trial.values[2]),used=Number(trial.values[1]);
        await expect(svg.locator('[data-context-reserve]')).toHaveAttribute('width',String(312*reserve/capacity));
        const segments=svg.locator('[data-context-segment]');
        await expect(segments).toHaveCount(trial.flow[0]?2:0);
        if(trial.flow[0]){
          const widths=await segments.evaluateAll(nodes=>nodes.map(n=>Number(n.getAttribute('width'))));
          expect(widths[0]).toBeCloseTo(312*required/capacity,6);
          expect(widths[0]+widths[1]).toBeCloseTo(312*used/capacity,6);
        }
      }
      if(kind==='provider-stream'){
        await expect(svg.locator('[data-stream-fragment]')).toHaveCount(Number(trial.values[0]));
        await expect(svg.locator('[data-independent-attempt]')).toHaveCount(trial.flow[1]?1:0);
      }
      if(kind==='failover'){
        await expect(svg.locator('[data-failover-owner]')).toHaveAttribute('data-failover-owner',trial.values[0]);
        await expect(svg.locator('[data-failover-transfer]')).toHaveAttribute('data-failover-transfer',String(trial.flow[0]));
        await expect(svg.locator('[data-failover-confirmed]')).toHaveAttribute('data-failover-confirmed',String(trial.flow[1]));
      }
      if(kind==='reconciliation'){
        const route=svg.locator('[data-recovery-route]');
        await expect(route).toHaveAttribute('data-recovery-route',trial.flow[1]?(trial.id==='retry'?'retry':trial.id==='done'?'history':'confirmation'):'unresolved');
        if(trial.id==='done'||trial.id==='proof')expect(await route.getAttribute('style')).toBe('animation:none');
      }
      if(kind==='observability'){
        expect(await svg.locator('[data-observation-kind]').evaluateAll(nodes=>nodes.map(n=>n.dataset.observationKind))).toEqual(trial.observations);
        await expect(svg.locator('[data-observation-kind="receipt"]')).toHaveCount(trial.flow[1]?1:0);
      }
      for(let i=0;i<3;i++)await expect(panel.locator('[data-eternity-value="'+i+'"]')).toHaveText(trial.values[i]);
      await expect.poll(()=>panel.locator('svg').evaluate(el=>el.getAnimations({subtree:true}).map(a=>a.animationName??a.transitionProperty??a.id))).toEqual([]);
    }
    await lab.getByRole('radio').first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(lab.getByRole('radio').nth(1)).toBeChecked();
  });
  test('跨世界恢复原理进入独立章节并保留旧联合导读',async({page})=>{
    await page.goto('/microcosm/aether/#knowledge-plan');
    const relation=page.locator('[data-knowledge-concept="recovery"]');
    await relation.locator('summary').click();
    await expect(relation.locator('[data-concept-owner]')).toHaveAttribute('href','/microcosm/appserver/knowledge/eternity/#chapter-reconciliation');
    await relation.locator('[data-concept-owner]').click();
    await expect(page.locator('#chapter-reconciliation')).toBeVisible();
    await page.goto('/microcosm/appserver/#knowledge-recovery');
    await expect(page.locator('#knowledge-recovery')).toBeAttached();
  });
});
