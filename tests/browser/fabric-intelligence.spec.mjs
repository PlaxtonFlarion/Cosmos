import {test,expect} from '@playwright/test';
import {fabricIntelligence} from '../../src/engine/fabric-intelligence.ts';
test.describe('Fabric 智能计算场原生实验',()=>{
 test.use({javaScriptEnabled:false,reducedMotion:'reduce'});
 test('三章十一切面与装载、批次、资源证据一致',async({page})=>{
  await page.goto('/microcosm/fabric/knowledge/intelligence/');
  await expect(page.locator('[data-published-chapter]')).toHaveCount(3);
  for(const [kind,trials] of Object.entries(fabricIntelligence)){
   const lab=page.locator('[data-fabric-lab="'+kind+'"]');
   for(const trial of trials){
    await lab.getByRole('radio',{name:trial.choice,exact:true}).check();
    const panel=lab.locator('[data-fabric-case="'+trial.id+'"]');
    await expect(panel).toBeVisible();
    await expect(lab.getByRole('img')).toHaveCount(1);
    await expect(panel.locator('[data-fabric-result]')).toHaveText(trial.result);
    await expect(panel.locator('[data-fabric-value]')).toHaveText([...trial.values]);
    if(trial.kind==='load')expect(await panel.locator('[data-load-stage]').evaluateAll(nodes=>nodes.map(n=>n.dataset.stageState))).toEqual(trial.stages);
    if(trial.kind==='batch'){
      for(let i=0;i<3;i++){
       const group=panel.locator('[data-batch-index="'+i+'"]');
       await expect(group.locator('[data-batch-slot]')).toHaveCount(16);
       await expect(group.locator('[data-filled="true"]')).toHaveCount(trial.batches[i]??0);
      }
    }
    if(trial.kind==='resource'){
      await expect(panel.locator('[data-memory-block="true"]')).toHaveCount(trial.config.memory/1024);
      await expect(panel.locator('[data-config-gpu]')).toHaveAttribute('data-config-gpu',trial.config.gpu??'none');
      await expect(panel.locator('[data-config-containers]')).toHaveText(String(trial.config.maxContainers));
    }
   }
  }
  await expect(page.locator('#chapter-inference [data-chapter-previous]')).toHaveAttribute('href','/microcosm/fabric/knowledge/cognition/#chapter-rerank');
 });
});
