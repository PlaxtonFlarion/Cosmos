import {test,expect} from '@playwright/test';
test('目录标识滚动相位与指针视差直接响应，减少动效立即复位',async({page},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','鼠标视差专项');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/macrocosm/');
  const art=page.locator('[data-motion-art]').first();
  await art.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await expect(art).toHaveAttribute('data-motion-ready','');
  const read=name=>art.evaluate((el,key)=>Number(el.style.getPropertyValue('--motion-'+key)),name);
  const before=await read('phase');
  const initialScroll=await page.evaluate(()=>scrollY);
  const box=await art.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box.x+box.width*.8,box.y+box.height*.5);
  await expect.poll(()=>read('x')).toBeGreaterThan(.45);
  await page.mouse.move(0,0);
  await expect.poll(()=>read('x')).toBe(0);
  // 首行可能受页面顶部限制，不能假定 scrollIntoView 已到最高焦点。
  await page.evaluate(()=>scrollBy({top:160,behavior:'instant'}));
  await expect.poll(async()=>Math.abs(await read('phase')-before)).toBeGreaterThan(.06);
  const expected=await art.evaluate(el=>{
    const rect=el.getBoundingClientRect();
    return .28+.62*(1-Math.abs(Math.max(-1,Math.min(1,(innerHeight*.52-rect.top-rect.height*.5)/Math.max(1,innerHeight*.62)))));
  });
  await expect.poll(()=>read('phase')).toBeCloseTo(expected,2);
  await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),initialScroll);
  await expect.poll(()=>read('phase')).toBeCloseTo(before,2);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(art).not.toHaveAttribute('data-motion-ready','');
  await expect(art.locator('.brand-symbol')).toHaveCSS('transform','none');
  await art.locator('xpath=..').click();
  await expect(page).toHaveURL(/\/macrocosm\/appserver\/$/);
});

test('双尺度共享门户保留即时链接，不依赖动效完成',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/macrocosm/memrix/');
  const portal=page.getByRole('navigation',{name:'尺度跃迁'});
  const art=portal.locator('[data-motion-art]');
  await art.scrollIntoViewIfNeeded();
  await expect(art).toHaveAttribute('data-motion-ready','');
  await portal.locator('a.action').click();
  await expect(page).toHaveURL(/\/microcosm\/memrix\/$/);
  await portal.locator('a.action').click();
  await expect(page).toHaveURL(/\/macrocosm\/memrix\/$/);
});

test('宏观轨道响应观察，微观校准框保持固定参考坐标',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  for(const mode of ['macrocosm','microcosm']){
    await page.goto('/'+mode+'/memrix/');
    const art=page.locator('.scale-mark');
    await art.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    await expect(art).toHaveAttribute('data-motion-ready','');
    const rim=art.locator('.scale-orbit');
    if(mode==='microcosm')await expect(rim).toHaveCSS('transform','none');
    else await expect(rim).not.toHaveCSS('transform','none');
    const before=await art.evaluate(el=>el.style.getPropertyValue('--motion-phase'));
    await page.evaluate(()=>scrollBy({top:120,behavior:'instant'}));
    await expect.poll(()=>art.evaluate(el=>el.style.getPropertyValue('--motion-phase'))).not.toBe(before);
    await expect(art.locator('.brand-symbol')).not.toHaveCSS('transform','none');
    if(mode==='microcosm')await expect(rim).toHaveCSS('transform','none');
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(rim).toHaveCSS('transform','none');
    await expect(art.locator('.brand-symbol')).toHaveCSS('transform','none');
    await page.emulateMedia({reducedMotion:'no-preference'});
  }
});

test('叙事相位跨尺度往返保留零值和端点，非法值不接管入口',async({page})=>{
  for(const token of ['0','660','1000','1001']){
    await page.goto('/macrocosm/memrix/?phase='+token);
    const action=page.getByRole('navigation',{name:'尺度跃迁'}).locator('a.action');
    const valid=token!=='1001';
    if(valid)await expect(action).toHaveAttribute('data-phase-ready',token);
    else await expect(action).not.toHaveAttribute('data-phase-ready',/./);
    await action.click();
    await expect(page).toHaveURL(valid?'/microcosm/memrix/?phase='+token:'/microcosm/memrix/');
    if(valid)await expect(action).toHaveAttribute('data-phase-ready',token);
    await action.click();
    await expect(page).toHaveURL(valid?'/macrocosm/memrix/?phase='+token:'/macrocosm/memrix/');
  }
});
