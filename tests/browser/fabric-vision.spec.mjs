import {test,expect} from '@playwright/test';
import {fabricVision} from '../../src/engine/fabric-vision.ts';
test.describe('Fabric 视觉智能原生实验',()=>{
 test.use({javaScriptEnabled:false,reducedMotion:'reduce'});
 test('三章十一切面与检测、分类、采样证据一致',async({page})=>{
  await page.goto('/microcosm/fabric/knowledge/vision/');
  await expect(page.locator('[data-published-chapter]')).toHaveCount(3);
  for(const [kind,trials] of Object.entries(fabricVision)){
   const lab=page.locator('[data-fabric-lab="'+kind+'"]');
   for(const trial of trials){
    await lab.getByRole('radio',{name:trial.choice,exact:true}).check();
    const panel=lab.locator('[data-fabric-case="'+trial.id+'"]');
    await expect(panel).toBeVisible();
    await expect(lab.getByRole('img')).toHaveCount(1);
    await expect(panel.locator('[data-fabric-result]')).toHaveText(trial.result);
    await expect(panel.locator('[data-fabric-value]')).toHaveText([...trial.values]);
    if(trial.kind==='detection'){
      await expect(panel.locator('[data-detection]')).toHaveCount(trial.objects.length);
      for(const o of trial.objects){
        const group=panel.locator('[data-detection="'+o.id+'"]'),rect=group.locator('[data-detection-box]');
        await expect(group).toHaveAttribute('data-position',o.position);
        await expect(group).toHaveAttribute('data-size',o.size);
        await expect(group).toHaveAttribute('data-confidence',o.level);
        await expect(rect).toHaveAttribute('x',String(o.box[0]));
        await expect(rect).toHaveAttribute('width',String(o.box[2]-o.box[0]));
      }
    }
    if(trial.kind==='classification'){
      await expect(panel.locator('[data-channel-match]')).toHaveAttribute('data-channel-match',String(trial.matched));
      await expect(panel.locator('[data-class-score]')).toHaveCount(trial.scores.length);
      await expect(panel.locator('[data-predicted="true"]')).toHaveCount(trial.prediction===null?0:1);
    }
    if(trial.kind==='sequence'){
      expect(await panel.locator('[data-sampled-frame]').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.sampledFrame)))).toEqual(trial.samples);
      await expect(panel.locator('[data-in-range="true"]')).toHaveCount(trial.end-trial.start+1);
    }
   }
  }
  await expect(page.locator('#chapter-detection [data-chapter-previous]')).toHaveAttribute('href','/microcosm/fabric/knowledge/intelligence/#chapter-compute-resources');
 });
});
