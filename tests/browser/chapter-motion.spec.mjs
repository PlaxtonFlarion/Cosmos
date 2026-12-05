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
  const box=await art.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box.x+box.width*.8,box.y+box.height*.5);
  await expect.poll(()=>read('x')).toBeGreaterThan(.45);
  await page.mouse.move(0,0);
  await expect.poll(()=>read('x')).toBe(0);
  await page.evaluate(()=>scrollBy(0,160));
  await expect.poll(()=>read('phase')).toBeLessThan(before-.06);
  await art.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await expect.poll(()=>read('phase')).toBeGreaterThan(before-.025);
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
