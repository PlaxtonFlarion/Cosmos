import {test,expect} from '@playwright/test';
import {knowledgeNavigation} from '../../src/content/knowledge-navigation.ts';
import {fabricCases} from '../../src/engine/fabric-experiments.ts';
test('Fabric 全量共享装配：每章默认切面、原生关联和证据结构',async({page})=>{
 for(const domain of knowledgeNavigation('fabric')){
  await page.goto(domain.href);
  const articles=page.locator('[data-published-chapter]');
  await expect(articles).toHaveCount(domain.chapters.length);
  for(const chapter of domain.chapters){
   const cases=fabricCases(chapter.id),article=page.locator('#chapter-'+chapter.id),lab=article.locator('[data-fabric-lab]');
   await expect(lab).toHaveCount(1);
   const radios=lab.getByRole('radio');
   await expect(radios).toHaveCount(cases.length);
   await expect(radios.first()).toBeChecked();
   await expect(lab.locator('[data-scene-case]:visible')).toHaveCount(1);
   for(let i=0;i<cases.length;i++){
    const trial=cases[i],panel=lab.locator('[data-fabric-case="'+trial.id+'"]');
    await expect(radios.nth(i)).toHaveAttribute('aria-controls','evidence-'+chapter.id+'-'+trial.id);
    await expect(panel).toHaveAttribute('id','evidence-'+chapter.id+'-'+trial.id);
    await expect(panel).toHaveAttribute('aria-labelledby','evidence-'+chapter.id+'-'+trial.id+'-choice');
    await expect(panel).toHaveAttribute('role','group');
    await expect(lab.locator('[id="evidence-'+chapter.id+'-'+trial.id+'-choice"]')).toHaveText(trial.choice);
    await expect(panel.locator('[data-fabric-visual]')).toHaveCount(1);
    await expect(panel.locator('[data-tutorial-evidence]')).toHaveCount(1);
    await expect(panel.locator('[data-evidence-metrics]')).toHaveCount(1);
    await expect(panel.locator('[data-fabric-value]')).toHaveText([...trial.values]);
   }
  }
 }
});
