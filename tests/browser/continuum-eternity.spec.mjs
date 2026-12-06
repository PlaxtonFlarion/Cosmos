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
