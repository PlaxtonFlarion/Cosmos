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

test('连续相位不改变整数事件事实，回溯与松手后收束',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/microcosm/appserver/#mechanisms');
  const lab=page.locator('[data-engineering]');
  await lab.locator('[data-engineering-scenario]').selectOption('compare');
  const svg=lab.locator('.engineering-trace svg');
  await svg.scrollIntoViewIfNeeded();
  const box=await svg.boundingBox();
  if(!box)throw Error('缺少图面');
  const x=step=>box.x+box.width*(24+440*step/12)/480,y=box.y+box.height*.4;
  const pulse=lab.locator('[data-causal-pulse="0-2"]');
  await page.mouse.move(x(4.8),y);
  await page.mouse.down();
  await expect(lab.locator('[data-engineering-step]')).toHaveValue('5');
  await expect(lab.locator('[data-causal-count]')).toHaveText('2');
  await expect(pulse).toHaveAttribute('visibility','visible');
  const first=Number(await pulse.getAttribute('stroke-dashoffset'));
  await page.mouse.move(x(5.2),y,{steps:4});
  await expect(lab.locator('[data-engineering-step]')).toHaveValue('5');
  await expect(lab.locator('[data-causal-count]')).toHaveText('2');
  const last=Number(await pulse.getAttribute('stroke-dashoffset'));
  expect(last).toBeLessThan(first);
  await page.mouse.up();
  await expect(pulse).toHaveAttribute('stroke-dashoffset','-94');
  await lab.locator('[data-engineering-step]').fill('2');
  await expect(lab.locator('[data-causal-count]')).toHaveText('1');
  await expect(pulse).toHaveAttribute('visibility','hidden');
});

test('减少动效时保持静态因果轨道且不播放信号',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/microcosm/appserver/#mechanisms');
  const lab=page.locator('[data-engineering]');
  await lab.locator('[data-engineering-step]').fill('2');
  await expect(lab.locator('[data-causal-count]')).toHaveText('1');
  await expect(lab.locator('[data-causal-pulse="1-2"]')).toHaveAttribute('stroke-dashoffset','-94');
  expect(await lab.locator('[data-causal-pulse]').evaluateAll(nodes=>nodes.reduce((n,node)=>n+node.getAnimations().length,0))).toBe(0);
});
