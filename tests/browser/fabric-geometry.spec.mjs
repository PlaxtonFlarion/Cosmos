import {test,expect} from '@playwright/test';
import {fabricGeometry} from '../../src/engine/fabric-geometry.ts';
test.describe('Fabric 几何实验原生证据',()=>{
 test.use({javaScriptEnabled:false,reducedMotion:'reduce'});
 test('首批三章全部十一个切面及真实知识链接',async({page})=>{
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
    if(kind==='high-dimensions'){
      const depth=trial.depth[1];
      await expect(panel.locator('[data-projection-depth]')).toHaveAttribute('data-projection-depth',String(depth));
      await expect(panel.locator('[data-original-point]')).toHaveCount(depth?1:0);
      if(depth){
        await expect(panel.locator('[data-original-point]')).toHaveAttribute('cx',String(180+trial.b[0]*25-depth*8));
        await expect(panel.locator('[data-original-point]')).toHaveAttribute('cy',String(112-trial.b[1]*25-depth*8));
      }
    }
    if(kind==='vector-representation')await expect(panel.locator('[data-component-guide]')).toHaveCount(1);
    if(kind==='similarity'){
      await expect(panel.locator('[data-unit-direction]')).toHaveCount(trial.id==='zero'?0:1);
      await expect(panel.locator('[data-angle-arc]')).toHaveCount(['orthogonal','opposite','lower'].includes(trial.id)?1:0);
      if(['orthogonal','opposite','lower'].includes(trial.id)){
        const arc=panel.locator('[data-angle-arc]');
        await expect(arc).toHaveAttribute('data-angle-arc',trial.id==='orthogonal'?'90':trial.id==='opposite'?'180':'45');
        await expect(arc).toHaveAttribute('data-angle-sweep',trial.b[1]<0?'1':'0');
        const path=(await arc.getAttribute('d')).split(' ').map(Number);
        expect(path.at(-1)).toBeCloseTo(112-24*trial.b[1]/Math.hypot(...trial.b),8);
      }
    }
   }
   const article=page.locator('#chapter-'+kind);
   await expect(article.locator('[data-chapter-connections] a')).toHaveCount(2);
   await expect(article.locator('[data-chapter-trail] a').last()).toHaveAttribute('href','/microcosm/fabric/#knowledge-plan');
  }
 });
});
