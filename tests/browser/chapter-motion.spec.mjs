import {test,expect} from '@playwright/test';
import {universes} from '../../src/content/universes.ts';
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

// 复用公开世界注册表；新增世界自动纳入双尺度艺术契约。
for(const {slug} of universes){
  for(const mode of ['macrocosm','microcosm']){
    test('运动参考系与减少动效复位 '+mode+'/'+slug,async({page})=>{
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.goto('/'+mode+'/'+slug+'/');
      const art=page.getByRole('navigation',{name:'尺度跃迁'}).locator('.scale-mark');
      await art.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await expect(art).toHaveAttribute('data-motion-ready','');
      const rim=art.locator('.scale-orbit'),symbol=art.locator('.brand-symbol');
      const transform=el=>el.evaluate(node=>getComputedStyle(node).transform);
      const before=await transform(rim);
      const symbolBefore=await transform(symbol);
      if(mode==='microcosm')expect(before).toBe('none');
      else expect(before).not.toBe('none');
      expect(symbolBefore).not.toBe('none');
      // 门户接近文档底部时向上观察，避免滚动被页面边界截断。
      const scrollBefore=await page.evaluate(()=>scrollY);
      await page.evaluate(()=>{
        const remaining=document.documentElement.scrollHeight-innerHeight-scrollY;
        scrollBy({top:remaining>=120?120:-120,behavior:'instant'});
      });
      await expect.poll(()=>page.evaluate(()=>scrollY)).not.toBe(scrollBefore);
      await expect.poll(()=>transform(symbol)).not.toBe(symbolBefore);
      if(mode==='microcosm')await expect(rim).toHaveCSS('transform','none');
      else await expect.poll(()=>transform(rim)).not.toBe(before);
      await page.emulateMedia({reducedMotion:'reduce'});
      await expect(art).not.toHaveAttribute('data-motion-ready','');
      await expect(rim).toHaveCSS('transform','none');
      await expect(symbol).toHaveCSS('transform','none');
      await page.emulateMedia({reducedMotion:'no-preference'});
      await expect(art).toHaveAttribute('data-motion-ready','');
      await expect(symbol).not.toHaveCSS('transform','none');
      if(mode==='microcosm')await expect(rim).toHaveCSS('transform','none');
      else await expect(rim).not.toHaveCSS('transform','none');
    });
  }

  for(const token of ['0','660','1000','1001']){
    test('叙事相位双向往返 '+slug+' / '+token,async({page})=>{
      const valid=token!=='1001';
      const path=mode=>'/'+mode+'/'+slug+'/'+(valid?'?phase='+token:'');
      await page.goto('/macrocosm/'+slug+'/?phase='+token);
      const action=page.getByRole('navigation',{name:'尺度跃迁'}).locator('a.action');
      for(const mode of ['microcosm','macrocosm']){
        if(valid)await expect(action).toHaveAttribute('data-phase-ready',token);
        else await expect(action).not.toHaveAttribute('data-phase-ready',/./);
        await action.click();
        await expect(page).toHaveURL(path(mode));
        await expect(page.locator('[data-chapter-prelude]')).toHaveAttribute('data-chapter-prelude',slug);
        await expect(page.locator('[data-chapter-prelude]')).toHaveAttribute('data-chapter-scale',mode);
      }
    });
  }
}
