import {test,expect} from '@playwright/test';
import {fabricIsolation} from '../../src/engine/fabric-isolation.ts';
test.describe('Fabric 隔离空间原生实验',()=>{
 test.use({javaScriptEnabled:false,reducedMotion:'reduce'});
 test('五章十八切面保留边界、节点状态与证据一致',async({page})=>{
  await page.goto('/microcosm/fabric/knowledge/isolation/');
  await expect(page.locator('[data-published-chapter]')).toHaveCount(5);
  for(const [kind,trials] of Object.entries(fabricIsolation)){
   const lab=page.locator('[data-fabric-lab="'+kind+'"]');
   for(const trial of trials){
    await lab.getByRole('radio',{name:trial.choice,exact:true}).check();
    const panel=lab.locator('[data-fabric-case="'+trial.id+'"]');
    await expect(panel).toBeVisible();
    await expect(lab.getByRole('img')).toHaveCount(1);
    await expect(panel.locator('[data-fabric-result]')).toHaveText(trial.result);
    await expect(panel.locator('[data-fabric-value]')).toHaveText([...trial.values]);
    expect(await panel.locator('[data-isolation-node]').evaluateAll(nodes=>nodes.map(n=>n.dataset.gateState))).toEqual(trial.nodes.map(n=>n.state));
   }
  }
  await expect(page.locator('#chapter-sandbox [data-chapter-previous]')).toHaveAttribute('href','/microcosm/fabric/knowledge/vision/#chapter-sequence-analysis');
 });
});
