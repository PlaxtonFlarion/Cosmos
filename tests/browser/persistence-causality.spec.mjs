import {test,expect} from '@playwright/test';
import {persistenceTrials} from '../../src/engine/persistence-causality.ts';
import {publishedChapterHref} from '../../src/content/knowledge-publications.ts';
test.describe('持久性与因果秩序原生实验',()=>{
  test.use({javaScriptEnabled:false,reducedMotion:'reduce'});
  for(const [kind,trials] of Object.entries(persistenceTrials))test(kind+' 条件切换、模型证据与键盘导航',async({page})=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto(publishedChapterHref('appserver',kind));
    expect(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
    const root=page.locator('[data-persistence-lab="'+kind+'"]');
    await expect(root.locator('[data-persistence-trial]')).toHaveCount(trials.length);
    for(const t of [...trials,trials[0]]){
      await root.getByRole('radio',{name:t.choice,exact:true}).check();
      const panel=root.locator('[data-persistence-trial="'+t.id+'"]');
      await expect(panel).toBeVisible();
      await expect(root.locator('[data-persistence-trial]:visible')).toHaveCount(1);
      await expect(panel.locator('[data-persistence-result]')).toHaveText(t.result);
      await expect(panel.getByRole('img')).toBeVisible();
      const svg=panel.locator('svg');
      if(kind==='transaction'){
        await expect(svg.locator('[data-transaction-boundary]')).toHaveAttribute('data-transaction-boundary',t.flow[0]?'committed':'uncommitted');
        await expect(svg.locator('[data-atomic-commit]')).toHaveAttribute('data-atomic-commit',String(t.flow[0]));
      }
      if(kind==='checkpoint'){
        const cursor=Number(t.values[1]),discarded=['before','crash','wrong'].includes(t.id);
        await expect(svg.locator('[data-durable-snapshot]')).toHaveCount(cursor+1);
        await expect(svg.locator('[data-checkpoint-current]')).toHaveAttribute('data-checkpoint-current',String(cursor));
        await expect(svg.locator('[data-checkpoint-chain]')).toHaveCount(cursor>0?1:0);
        await expect(svg.locator('[data-checkpoint-discarded]')).toHaveCount(discarded?1:0);
        if(discarded)await expect(svg.locator('[data-checkpoint-discarded]')).toHaveAttribute('data-checkpoint-discarded',String(cursor+1));
      }
      if(kind==='outbox'){
        await expect(svg.locator('[data-delivery]')).toHaveCount(Number(t.values[1]));
        await expect(svg.locator('[data-publish-ack]')).toHaveAttribute('data-publish-ack',String(t.flow[1]));
      }
      if(kind==='tool-lifecycle'){
        await expect(svg.locator('[data-tool-history]')).toHaveAttribute('data-tool-history',Number(t.values[2])>0?'effect':t.flow[0]?'prepared':'intent');
        await expect(svg.locator('[data-effect-particle]')).toHaveCount(Number(t.values[2]));
        await expect(svg.locator('[data-receipt-state]')).toHaveAttribute('data-receipt-state',t.values[1]);
      }
      if(kind==='effect-ledger'){
        const focus=svg.locator('[data-knowledge-focus]'),retry=Number(t.values[2])>0;
        await expect(focus).toHaveCount(1);
        await expect(focus).toHaveAttribute('data-knowledge-focus',retry?'duplicate-effect':t.flow[1]?'durable-confirmation':'unresolved-ledger');
        await expect(focus).toHaveAttribute('data-focus-warning',String(retry||!t.flow[1]));
        await expect(svg.locator('[data-ledger-history]')).toHaveAttribute('data-ledger-history',String(t.flow[0]));
        await expect(svg.locator('[data-effect-particle]')).toHaveCount(Number(t.values[1]));
        await expect(svg.locator('[data-ledger-retry]')).toHaveCount(Number(t.values[2])>0?1:0);
        await expect(svg.locator('[data-ledger-reconciliation]')).toHaveCount(t.id==='proof'?1:0);
        await expect(svg.locator('[data-ledger-confirmed]')).toHaveAttribute('data-ledger-confirmed',String(t.flow[1]));
      }
      for(let i=0;i<3;i++)await expect(panel.locator('[data-persistence-value="'+i+'"]')).toHaveText(t.values[i]);
      await expect.poll(()=>panel.locator('svg').evaluate(el=>el.getAnimations({subtree:true}).map(a=>a.animationName??a.transitionProperty??a.id))).toEqual([]);
    }
    await root.getByRole('radio').first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(root.getByRole('radio').nth(1)).toBeChecked();
  });
});
