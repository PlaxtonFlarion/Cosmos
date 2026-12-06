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
          const svg=panel.locator('svg');
          if(kind==='cas'){
            const focus=svg.locator('[data-knowledge-focus]');
            await expect(focus).toHaveCount(1);
            await expect(focus).toHaveAttribute('data-knowledge-focus',trial.accepted?'authority-record':trial.flow[0]?'lease-check':'version-check');
            await expect(focus).toHaveAttribute('data-focus-warning',String(!trial.accepted));
            await expect(svg.locator('[data-cas-version-check]')).toHaveAttribute('data-cas-version-check',trial.flow[0]?'match':'mismatch');
            await expect(svg.locator('[data-cas-lease-check]')).toHaveAttribute('data-cas-lease-check',!trial.flow[0]?'skipped':trial.accepted?'expired':'held');
            await expect(svg.locator('[data-cas-commit]')).toHaveAttribute('data-cas-commit',String(trial.accepted));
            await expect(svg.locator('[data-cas-authority]')).toHaveAttribute('data-cas-authority',trial.values[1]+'/'+trial.values[2]);
          }
          if(kind==='lease'){
            await expect(svg.locator('[data-lease-original]')).toHaveAttribute('data-lease-original',trial.values[1]);
            await expect(svg.locator('[data-lease-now]')).toHaveAttribute('data-lease-now',trial.values[0]);
            await expect(svg.locator('[data-lease-exclusive-end]')).toHaveAttribute('cx',String(40+56*Number(trial.values[2])));
            await expect(svg.locator('[data-renew-extension]')).toHaveCount(trial.accepted?1:0);
            await expect(svg.locator('[data-lease-decision]')).toHaveAttribute('data-lease-decision',trial.accepted?'renewed':trial.flow[0]?'version':'expired');
          }
          if(kind==='fencing'){
            const enabled=trial.id.endsWith('-1');
            await expect(svg.locator('[data-fencing-enabled]')).toHaveAttribute('data-fencing-enabled',String(enabled));
            await expect(svg.locator('[data-fencing-passage]')).toHaveAttribute('data-fencing-passage',trial.accepted?(enabled?'verified':'bypass'):'rejected');
            await expect(svg.locator('[data-fencing-highest]')).toHaveAttribute('data-fencing-highest',trial.values[0]+'/'+trial.values[1]);
          }
          for(let i=0;i<3;i++)await expect(panel.locator('[data-trial-value="'+i+'"]')).toHaveText(trial.values[i]);
          const inactive=lab.locator('[data-scene-case]:not(:visible)');
          await expect(inactive).toHaveCount(trials.length-1);
          expect(await inactive.evaluateAll(nodes=>nodes.flatMap(node=>node.getAnimations({subtree:true})))).toEqual([]);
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
