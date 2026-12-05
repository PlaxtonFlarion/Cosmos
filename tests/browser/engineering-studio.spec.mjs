import {test,expect} from '@playwright/test';
import {universes} from '../../src/content/universes.ts';
test('六章机制实验可切换场景、逐步回放并重置，保持离线',async({page})=>{
  test.setTimeout(90_000);
  const external=[];
  page.on('request',request=>{if(!request.url().startsWith('http://127.0.0.1:4321/'))external.push(request.url());});
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const {slug} of universes){
    await page.goto('/microcosm/'+slug+'/#mechanisms');
    const lab=page.locator('[data-engineering]');
    const slider=lab.locator('[data-engineering-step]');
    await expect(lab.getByRole('button',{name:'运行'})).toBeDisabled();
    await lab.locator('[data-engineering-scenario]').selectOption('fault');
    await expect(lab).toHaveAttribute('data-engineering-mode','fault');
    await lab.getByRole('button',{name:'下一步'}).click();
    await expect(slider).toHaveValue('1');
    await slider.fill('12');
    await expect(lab).toHaveAttribute('data-engineering-position','12');
    const final=await lab.locator('[data-engineering-chart]').getAttribute('d');
    const metrics=await lab.locator('[data-engineering-value]').allTextContents();
    await lab.getByRole('button',{name:'上一步'}).click();
    await expect(slider).toHaveValue('11');
    await lab.getByRole('button',{name:'下一步'}).click();
    await expect(lab.locator('[data-engineering-chart]')).toHaveAttribute('d',final);
    expect(await lab.locator('[data-engineering-value]').allTextContents()).toEqual(metrics);
    await lab.locator('[data-engineering-scenario]').selectOption('compare');
    await expect(slider).toHaveValue('0');
    await slider.fill('12');
    await lab.getByRole('button',{name:'复位'}).click();
    await expect(slider).toHaveValue('0');
    await expect(lab.getByRole('button',{name:'上一步'})).toBeDisabled();
  }
  expect(external).toEqual([]);
});
test('主动运行可暂停、手动时间轴立即接管',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/microcosm/appserver/#mechanisms');
  const lab=page.locator('[data-engineering]');
  await lab.getByRole('button',{name:'运行'}).click();
  const slider=lab.locator('[data-engineering-step]');
  await expect.poll(async()=>Number(await slider.inputValue())).toBeGreaterThan(0);
  await slider.fill('3');
  await expect(lab.getByRole('button',{name:'运行'})).toHaveAttribute('aria-pressed','false');
  await expect(slider).toHaveValue('3');
});
