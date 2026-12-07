import {test,expect} from '@playwright/test';

test('独立星图投影聚焦、拖动与原生详情链接',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/atlas/');
  const atlas=page.locator('[data-spatial-atlas]');
  await expect(atlas).toBeVisible();
  const stage=atlas.locator('[data-space-stage]');
  await atlas.locator('[data-space-pick="fabric"]').click();
  await expect(atlas.locator('[data-space-panel="fabric"]')).toBeVisible();
  await expect(stage).toHaveAttribute('data-space-selected','fabric');
  await expect(atlas.locator('[data-space-panel="fabric"] a[href="/microcosm/fabric/"]')).toBeVisible();
  await stage.focus();await page.keyboard.press('ArrowRight');
  await expect.poll(async()=>Number(await stage.getAttribute('data-camera-yaw'))).toBeGreaterThan(-.22);
  await atlas.getByRole('button',{name:'复位星图'}).click();
  await expect(stage).toHaveAttribute('data-camera-yaw','0.000');
  await atlas.locator('[data-space-panel="fabric"] a[href="#sector-fabric"]').click();
  await expect(page).toHaveURL(/#sector-fabric$/);
});

test('展厅空间星图直接切换目标并返回雕塑，不刷新页面',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#voyage-appserver');
  await page.locator('#voyage-appserver [data-gallery-open]').click();
  const dialog=page.getByRole('dialog');
  await dialog.getByRole('button',{name:'星域航行'}).click();
  const atlas=dialog.locator('[data-spatial-atlas]');
  await expect(atlas).toBeVisible();
  await expect(dialog.locator('[data-gallery-body]')).toBeHidden();
  await atlas.locator('[data-space-node="aether"]').click();
  await expect(atlas.locator('[data-space-panel="aether"]')).toBeVisible();
  await atlas.locator('[data-space-panel="aether"] [data-space-enter]').click();
  await expect(dialog.locator('[data-gallery-panel="aether"]')).toBeVisible();
  await expect(atlas).toBeHidden();
  await expect(page).toHaveURL(/#voyage-appserver$/);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('独立星图可直接打开选中星域展厅，关闭后恢复原始页面地址',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/atlas/');
  const atlas=page.locator('[data-spatial-atlas]');
  await atlas.locator('[data-space-pick="memrix"]').click();
  await atlas.locator('[data-space-gallery]').click();
  const dialog=page.getByRole('dialog');
  await expect(dialog.locator('[data-gallery-panel="memrix"]')).toBeVisible();
  await expect(dialog.locator('[data-gallery-mark="memrix"] .brand-symbol')).toHaveCount(1);
  await expect(page).toHaveURL(/\?gallery=memrix#voyage-memrix$/);
  await dialog.getByRole('button',{name:/关闭展厅/}).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/#voyage-memrix$/);
});

test('正常动效下航行可中断，空白区域拖动直接改变三维视角',async({page},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','鼠标空间航行专项');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/atlas/');
  const atlas=page.locator('[data-spatial-atlas]'),stage=atlas.locator('[data-space-stage]');
  await stage.evaluate(node=>node.scrollIntoView({block:'center'}));
  await expect(stage).toHaveAttribute('data-camera-yaw','0.000');
  // 在同一用户任务中启动目标航行，再通过真实键盘输入接管。
  await atlas.locator('[data-space-pick="aether"]').click();
  await stage.focus();
  await page.keyboard.press('ArrowRight');
  await expect(stage).toHaveAttribute('data-camera-flight','idle');
  const before=Number(await stage.getAttribute('data-camera-yaw'));
  const box=await stage.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box.x+box.width*.48,box.y+box.height*.48);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.30,box.y+box.height*.48,{steps:4});
  await page.mouse.up();
  await expect.poll(async()=>Number(await stage.getAttribute('data-camera-yaw'))).toBeLessThan(before-.1);
  await expect(stage).toHaveAttribute('data-space-selected','aether');
  await expect(stage).toHaveAttribute('data-camera-flight','idle');
});

test('连续空间航行依次经过星域，手动接管和减少动效停止时钟',async({page},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','连续航行专项');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/atlas/');
  const atlas=page.locator('[data-spatial-atlas]'),stage=atlas.locator('[data-space-stage]'),tour=atlas.locator('button[data-space-tour]');
  await tour.click();
  await expect(stage).toHaveAttribute('data-space-tour','active');
  await expect(stage).toHaveAttribute('data-space-selected','framix');
  await expect(stage).toHaveAttribute('data-space-selected','mind',{timeout:8000});
  await stage.focus();await page.keyboard.press('ArrowLeft');
  await expect(stage).toHaveAttribute('data-space-tour','idle');
  await expect(stage).toHaveAttribute('data-camera-flight','idle');
  await expect(tour).toHaveAttribute('aria-pressed','false');
  await atlas.locator('[data-space-pick="framix"]').click();
  await tour.click();
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(stage).toHaveAttribute('data-space-tour','idle');
  await expect(tour).toHaveText('下一星域');
  const current=await stage.getAttribute('data-space-selected');
  const order=['memrix','framix','mind','aether','fabric','appserver'];
  await tour.click();
  await expect(stage).toHaveAttribute('data-space-selected',order[(order.indexOf(current)+1)%order.length]);
  await expect(stage).toHaveAttribute('data-camera-flight','idle');
});

test('完整航行抵达末站，重新开启后离屏取消，原生入口指向当前目标',async({page},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','连续航线生命周期');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/atlas/');
  const atlas=page.locator('[data-spatial-atlas]'),stage=atlas.locator('[data-space-stage]'),tour=atlas.locator('button[data-space-tour]');
  await stage.evaluate(node=>node.scrollIntoView({block:'center'}));
  await tour.click();
  await expect(stage).toHaveAttribute('data-space-leg','0',{timeout:8000});
  await expect(stage).toHaveAttribute('data-space-leg','4',{timeout:15000});
  await expect(stage).toHaveAttribute('data-space-tour','idle',{timeout:8000});
  await expect(stage).toHaveAttribute('data-space-selected','appserver');
  await expect(atlas.locator('[data-space-gallery]')).toHaveAttribute('href','/?gallery=appserver#voyage-appserver');
  await tour.click();
  await expect(stage).toHaveAttribute('data-space-tour','active');
  await page.locator('#sector-aether').evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}));
  await expect(stage).toHaveAttribute('data-space-tour','idle');
  await expect(tour).toHaveAttribute('aria-pressed','false');
});

test('展厅星图缩放与航行接管保持星域选择，双指释放不产生旋转',async({page},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','真实触点注入专项');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/?gallery=appserver&phase=660#voyage-appserver');
  const dialog=page.getByRole('dialog');await dialog.getByRole('button',{name:'星域航行'}).click();
  const atlas=dialog.locator('[data-spatial-atlas]'),stage=atlas.locator('[data-space-stage]');
  await stage.focus();await page.keyboard.press('+');
  await expect(stage).toHaveAttribute('data-camera-zoom','1.120');
  await page.keyboard.press('Home');await expect(stage).toHaveAttribute('data-camera-zoom','1.000');
  const box=await stage.boundingBox();expect(box).not.toBeNull();
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  const touches=(gap)=>[-1,1].map((sign,id)=>({x:box.x+box.width*.5+sign*gap,y:box.y+box.height*.48,id}));
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:touches(30)});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:touches(45)});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await expect(stage).toHaveAttribute('data-camera-zoom','1.250');
  await expect(stage).toHaveAttribute('data-camera-yaw','0.000');
  await expect(stage).not.toHaveAttribute('data-gliding','');
  await expect(stage).toHaveAttribute('data-space-selected','appserver');
  await dialog.getByRole('button',{name:'返回雕塑'}).click();
  await expect(dialog.locator('[data-gallery-phase]')).toHaveValue('660');
});

test('微观返回所属星域后，星图与静态详情保留同一相位且不串章',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/microcosm/mind/?phase=660');
  await page.locator('[data-scale-portal] a[href*="/atlas/"]').click();
  await expect(page).toHaveURL(/\/atlas\/\?phase=660&sector=mind#sector-mind$/);
  const atlas=page.locator('[data-spatial-atlas]');
  await expect(atlas.locator('[data-space-stage]')).toHaveAttribute('data-space-selected','mind');
  await expect(atlas.locator('[data-space-gallery]')).toHaveAttribute('href','/?gallery=mind&phase=660#voyage-mind');
  await expect(page.locator('#sector-mind [href*="gallery="]')).toHaveAttribute('href','/?gallery=mind&phase=660#voyage-mind');
  await expect(page.locator('#sector-fabric [href*="gallery="]')).toHaveAttribute('href','/?gallery=fabric#voyage-fabric');
  await atlas.locator('[data-space-pick="fabric"]').click();
  await expect(atlas.locator('[data-space-gallery]')).toHaveAttribute('href','/?gallery=fabric#voyage-fabric');
  await atlas.locator('[data-space-pick="mind"]').click();
  await atlas.locator('[data-space-gallery]').click();
  await expect(page.getByRole('dialog').locator('[data-gallery-phase]')).toHaveValue('660');
  await page.goto('/atlas/?phase=660&sector=mind#sector-fabric');
  await expect(atlas.locator('[data-space-stage]')).toHaveAttribute('data-space-selected','fabric');
  await expect(atlas.locator('[data-space-gallery]')).toHaveAttribute('href','/?gallery=fabric#voyage-fabric');
});
