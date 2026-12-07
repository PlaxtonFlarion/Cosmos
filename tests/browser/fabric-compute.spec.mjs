import {test,expect} from '@playwright/test';
import {fabricCompute} from '../../src/engine/fabric-compute.ts';
test.describe('Fabric 计算秩序原生实验',()=>{
 test.use({javaScriptEnabled:false,reducedMotion:'reduce'});
 test('五章十八切面与身份、时限、留存证据一致',async({page})=>{
  await page.goto('/microcosm/fabric/knowledge/compute/');
  await expect(page.locator('[data-published-chapter]')).toHaveCount(5);
  for(const [kind,trials] of Object.entries(fabricCompute)){
   const lab=page.locator('[data-fabric-lab="'+kind+'"]');
   for(const trial of trials){
    await lab.getByRole('radio',{name:trial.choice,exact:true}).check();
    const panel=lab.locator('[data-fabric-case="'+trial.id+'"]');
    await expect(panel).toBeVisible();
    await expect(lab.getByRole('img')).toHaveCount(1);
    await expect(panel.locator('[data-fabric-result]')).toHaveText(trial.result);
    await expect(panel.locator('[data-fabric-value]')).toHaveText([...trial.values]);
    if(trial.kind==='route')expect(await panel.locator('[data-compute-node]').evaluateAll(nodes=>nodes.map(n=>n.dataset.nodeState))).toEqual(trial.nodes.map(n=>n.state));
    if(trial.kind==='limit'){
     await expect(panel.locator('[data-minimum]')).toHaveAttribute('data-minimum',String(trial.minimum));
     await expect(panel.locator('[data-available]')).toHaveAttribute('data-available',String(trial.available));
     await expect(panel.locator('[data-limit-allowed]')).toHaveAttribute('data-limit-allowed',String(trial.allowed));
    }
    if(trial.kind==='retention'){
     expect(await panel.locator('[data-output-channel]').evaluateAll(nodes=>nodes.map(n=>[Number(n.dataset.returned),n.dataset.truncated==='true']))).toEqual(trial.returned.map((v,i)=>[v,trial.truncated[i]]));
     await expect(panel.locator('[data-run-ttl]')).toHaveAttribute('data-run-ttl',String(trial.ttl));
    }
   }
  }
  await expect(page.locator('#chapter-compute-run [data-chapter-previous]')).toHaveAttribute('href','/microcosm/fabric/knowledge/isolation/#chapter-execution-security');
 });
});
