import {test,expect} from '@playwright/test';
import {authorityTrials} from '../../src/engine/authority-trials.ts';
for(const reducedMotion of ['reduce','no-preference']){
  test.describe('权威条件实验 '+reducedMotion,()=>{
    test.use({javaScriptEnabled:false,reducedMotion});
    test('五章全部条件原生选择、图面与真实模型一致',async({page})=>{
      await page.emulateMedia({reducedMotion});
      for(const [kind,trials] of Object.entries(authorityTrials)){
        const domain=kind==='input-interrupt'||kind==='worker-scheduling'?'orchestration':'authority';
        await page.goto('/microcosm/appserver/knowledge/'+domain+'/#chapter-'+kind);
        expect(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(reducedMotion==='reduce');
        const lab=page.locator('[data-authority-lab="'+kind+'"]');
        const panels=lab.locator('[data-authority-trial]');
        await expect(panels).toHaveCount(4);
        for(const trial of [...trials,...trials.slice(0,1)]){
          const radio=lab.getByRole('radio',{name:trial.choice,exact:true});
          await radio.check();
          await expect(radio).toBeChecked();
          const panel=lab.locator('[data-authority-trial="'+trial.id+'"]');
          await expect(panel).toBeVisible();
          await expect(lab.locator('[data-authority-trial]:visible')).toHaveCount(1);
          await expect(panel.locator('[data-trial-result]')).toHaveText(trial.result);
          await expect(panel.getByRole('img')).toBeVisible();
          for(let i=0;i<3;i++)await expect(panel.locator('[data-trial-value="'+i+'"]')).toHaveText(trial.values[i]);
          if(reducedMotion==='reduce'){
            await expect.poll(()=>panel.locator('svg').evaluate(el=>el.getAnimations({subtree:true}).map(a=>a.animationName??a.transitionProperty??a.id))).toEqual([]);
          }
        }
        await lab.getByRole('radio').first().focus();
        await page.keyboard.press('ArrowRight');
        await expect(lab.getByRole('radio').nth(1)).toBeChecked();
      }
    });
  });
}
