import {test,expect} from '@playwright/test';
import {fabricGeometry} from '../../src/engine/fabric-geometry.ts';
test.describe('Fabric 几何实验原生证据',()=>{
 test.use({javaScriptEnabled:false,reducedMotion:'reduce'});
 test('首批三章全部十个切面及真实知识链接',async({page})=>{
  await page.goto('/microcosm/fabric/#knowledge-plan');
  await page.locator('[data-knowledge-domain="geometry"] summary').click();
  await page.locator('[data-planned-chapter="vector-representation"] [data-plan-published-link]').click();
  await expect(page.locator('[data-published-chapter]')).toHaveCount(3);
  for(const [kind,trials] of Object.entries(fabricGeometry)){
   const lab=page.locator('[data-fabric-lab="'+kind+'"]');
   for(const trial of trials){
    await lab.getByRole('radio',{name:trial.choice,exact:true}).check();
    const panel=lab.locator('[data-fabric-case="'+trial.id+'"]');
    await expect(panel).toBeVisible();
    await expect(lab.getByRole('img')).toHaveCount(1);
    await expect(panel.locator('[data-fabric-result]')).toHaveText(trial.result);
    await expect(panel.locator('[data-fabric-value]')).toHaveText([...trial.values]);
    const point=panel.locator('[data-vector="b"]');
    await expect(point).toHaveAttribute('cx',String(180+trial.b[0]*25));
    await expect(point).toHaveAttribute('cy',String(112-trial.b[1]*25));
   }
   const article=page.locator('#chapter-'+kind);
   await expect(article.locator('[data-chapter-connections] a')).toHaveCount(2);
   await expect(article.locator('[data-chapter-trail] a').last()).toHaveAttribute('href','/microcosm/fabric/#knowledge-plan');
  }
 });
});
