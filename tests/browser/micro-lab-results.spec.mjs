import {test,expect} from '@playwright/test';
import {labs,evaluateLab} from '../../src/engine/micro-labs.ts';
for(const [slug,lab] of Object.entries(labs))test(slug+' 基础实验边界与原模型一致',async({page})=>{
  await page.goto('/microcosm/'+slug+'/#experiment');
  const root=page.locator('[data-micro-lab]');
  const input=root.getByRole('slider');
  await expect(input).toBeVisible();
  for(const value of [lab.min,lab.max,lab.initial]){
    await input.evaluate((input,value)=>{input.value=String(value);input.dispatchEvent(new Event('input',{bubbles:true}));},value);
    await expect(root.locator('[data-lab-value]')).toHaveText(String(value));
    await expect(root.locator('[data-lab-result]')).toHaveText(evaluateLab(slug,value));
  }
});
