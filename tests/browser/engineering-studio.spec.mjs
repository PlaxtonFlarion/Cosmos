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
    await expect(lab.getByRole('button',{name:'运行',exact:true})).toBeDisabled();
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
  await lab.getByRole('button',{name:'运行',exact:true}).click();
  const slider=lab.locator('[data-engineering-step]');
  await expect.poll(async()=>Number(await slider.inputValue())).toBeGreaterThan(0);
  await slider.fill('3');
  await expect(lab.getByRole('button',{name:'运行',exact:true})).toHaveAttribute('aria-pressed','false');
  await expect(slider).toHaveValue('3');
});

test('独立有向拓扑、节点检查器与三场景统一量程对照',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/microcosm/appserver/#mechanisms');
  const lab=page.locator('[data-engineering]');
  const step=lab.locator('[data-engineering-step]');
  await lab.locator('[data-engineering-scenario]').selectOption('fault');
  await step.fill('5');
  await expect(lab.locator('[data-engineering-edge="0-1"]')).toHaveClass(/is-active/);
  await expect(lab.locator('[data-engineering-edge="1-3"]')).toHaveClass(/is-active/);
  await expect(lab.locator('[data-engineering-edge="0-2"]')).not.toHaveClass(/is-active/);
  await expect(lab.locator('[data-engineering-node="2"]')).not.toHaveClass(/is-active/);
  await lab.locator('[data-engineering-node="1"]').click();
  await expect(lab.locator('[data-inspector-title]')).toContainText('持久化');
  await expect(lab.locator('[data-inspector-state]')).toHaveText('已登记');
  await step.fill('12');
  await expect(lab.locator('[data-comparison-cell="fault-0"]')).toHaveText('1');
  await expect(lab.locator('[data-comparison-cell="compare-0"]')).toHaveText('4');
  const upper=await lab.locator('[data-engineering-upper]').textContent();
  await lab.locator('[data-engineering-scenario]').selectOption('compare');
  await step.fill('5');
  await expect(lab.locator('[data-engineering-edge="0-2"]')).toHaveClass(/needs-attention/);
  await expect(lab.locator('[data-engineering-edge="1-3"]')).not.toHaveClass(/is-active/);
  await expect(lab.locator('[data-engineering-upper]')).toHaveText(upper);
  await lab.getByLabel('显示三场景对照').uncheck();
  await expect(lab.locator('.engineering-comparison')).toBeHidden();
  await expect(lab.locator('[data-engineering-other="fault"]')).toHaveAttribute('visibility','hidden');
  await lab.getByLabel('显示三场景对照').check();
  await expect(lab.locator('.engineering-comparison')).toBeVisible();
  await expect(lab.locator('[data-engineering-other="fault"]')).toHaveAttribute('visibility','visible');
  await expect(step).toHaveValue('5');
});

test('自定义参数在同一时间点重算，基准保留并可恢复预设',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/microcosm/appserver/#mechanisms');
  const lab=page.locator('[data-engineering]');
  const step=lab.locator('[data-engineering-step]');
  await step.fill('12');
  await lab.locator('[data-sandbox-enabled]').check();
  await expect(step).toHaveValue('12');
  await expect(lab.locator('[data-comparison-cell="compare-0"]')).toHaveText('1');
  await lab.locator('[data-sandbox-param="1"]').selectOption('1');
  await expect(lab.locator('[data-comparison-cell="compare-0"]')).toHaveText('4');
  await expect(lab.locator('[data-comparison-cell="normal-0"]')).toHaveText('1');
  await step.fill('5');
  await expect(lab.locator('[data-engineering-edge="0-2"]')).toHaveClass(/is-active/);
  await lab.getByRole('button',{name:'恢复默认参数'}).click();
  await expect(lab.locator('[data-engineering-edge="1-3"]')).toHaveClass(/is-active/);
  await expect(step).toHaveValue('5');
  await lab.locator('[data-sandbox-enabled]').uncheck();
  await expect(lab.locator('[data-engineering-edge="0-2"]')).toHaveClass(/is-active/);
  await expect(lab.locator('[data-sandbox-param="1"]')).toBeDisabled();
  await expect(step).toHaveValue('5');
});

test('其余五章沙箱参数直接更新各自指标和事件',async({page})=>{
  test.setTimeout(90_000);
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const spec of [
    {slug:'memrix',param:0,value:'36',metric:0,expected:'100 MiB'},
    {slug:'framix',param:0,value:'60',metric:0,expected:'200.0 ms'},
    {slug:'fabric',param:0,value:'0',metric:2,expected:'0'},
    {slug:'mind',param:1,value:'0',metric:0,expected:'0'},
    {slug:'aether',param:1,value:'1',metric:1,expected:'1',select:true},
  ]){
    await page.goto('/microcosm/'+spec.slug+'/#mechanisms');
    const lab=page.locator('[data-engineering]');
    await lab.locator('[data-engineering-step]').fill('12');
    await lab.locator('[data-sandbox-enabled]').check();
    const knob=lab.locator('[data-sandbox-param="'+spec.param+'"]');
    if(spec.select)await knob.selectOption(spec.value);else await knob.fill(spec.value);
    await expect(lab.locator('[data-comparison-cell="compare-'+spec.metric+'"]')).toHaveText(spec.expected);
    await expect(lab.locator('[data-engineering-step]')).toHaveValue('12');
    await expect(lab).toHaveAttribute('data-sandbox-active','true');
  }
});
