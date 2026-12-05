import {test,expect} from '@playwright/test';

test('图面拖动直接回溯事件，因果轨道与真实效果同源',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/microcosm/appserver/#mechanisms');
  const lab=page.locator('[data-engineering]');
  await expect(lab.locator('[data-causal-orbits]')).toHaveCount(1);
  await lab.locator('[data-engineering-scenario]').selectOption('compare');
  const svg=lab.locator('.engineering-trace svg');
  await svg.scrollIntoViewIfNeeded();
  const bounds=await svg.boundingBox();
  if(!bounds)throw Error('缺少图面');
  const x=(step)=>bounds.x+bounds.width*(24+440*step/12)/480;
  const y=bounds.y+bounds.height*.35;
  await page.mouse.move(x(2),y);
  await page.mouse.down();
  await page.mouse.move(x(5),y,{steps:5});
  await expect(lab.locator('[data-engineering-step]')).toHaveValue('5');
  await expect(lab.locator('[data-engineering-edge="0-2"]')).toHaveClass(/needs-attention/);
  await expect(lab.locator('[data-engineering-value]').first()).toHaveText('2');
  await page.mouse.move(x(2),y,{steps:5});
  await page.mouse.up();
  await expect(lab.locator('[data-engineering-step]')).toHaveValue('2');
  await expect(lab.locator('[data-engineering-value]').first()).toHaveText('1');
  await page.mouse.move(x(12),y);
  await expect(lab.locator('[data-engineering-step]')).toHaveValue('2');
});
