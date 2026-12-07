import {test,expect} from '@playwright/test';
import {fabricCognition} from '../../src/engine/fabric-cognition.ts';
test.describe('Fabric 认知空间原生实验',()=>{
 test.use({javaScriptEnabled:false,reducedMotion:'reduce'});
 test('三章十一个切面保持评分身份、顺序和模型证据',async({page})=>{
  await page.goto('/microcosm/fabric/knowledge/cognition/');
  await expect(page.locator('[data-published-chapter]')).toHaveCount(3);
  for(const [kind,trials] of Object.entries(fabricCognition)){
   const lab=page.locator('[data-fabric-lab="'+kind+'"]');
   for(const trial of trials){
    await lab.getByRole('radio',{name:trial.choice,exact:true}).check();
    const panel=lab.locator('[data-fabric-case="'+trial.id+'"]');
    await expect(panel).toBeVisible();
    await expect(lab.getByRole('img')).toHaveCount(1);
    await expect(panel.locator('[data-fabric-result]')).toHaveText(trial.result);
    await expect(panel.locator('[data-fabric-value]')).toHaveText([...trial.values]);
    const rows=panel.locator('[data-cognitive-row]');
    expect(await rows.evaluateAll(nodes=>nodes.map(n=>({id:n.dataset.cognitiveRow,score:n.dataset.score,rank:n.dataset.rank,selected:n.dataset.selected})))).toEqual(trial.rows.map(r=>({id:r.id,score:String(r.score??'none'),rank:String(r.rank??'none'),selected:String(r.selected)})));
   }
  }
  const trail=page.locator('#chapter-embedding [data-chapter-trail]');
  await expect(trail.locator('[data-chapter-previous]')).toHaveAttribute('href','/microcosm/fabric/knowledge/geometry/#chapter-similarity');
 });
});
