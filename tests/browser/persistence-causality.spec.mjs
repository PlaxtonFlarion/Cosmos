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
      for(let i=0;i<3;i++)await expect(panel.locator('[data-persistence-value="'+i+'"]')).toHaveText(t.values[i]);
      await expect.poll(()=>panel.locator('svg').evaluate(el=>el.getAnimations({subtree:true}).map(a=>a.animationName??a.transitionProperty??a.id))).toEqual([]);
    }
    await root.getByRole('radio').first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(root.getByRole('radio').nth(1)).toBeChecked();
  });
});
