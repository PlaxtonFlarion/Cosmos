import {test,expect} from '@playwright/test';

test('原生沉浸展厅切换六章、独立观察、退出恢复首页焦点',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#voyage-appserver');
  const opener=page.locator('#voyage-appserver [data-gallery-open]');
  const slider=page.locator('#voyage-appserver [data-voyage-progress]');
  await slider.fill(await slider.getAttribute('max'));
  await expect(page.locator('#voyage-appserver [data-voyage-percent]')).toHaveText('100%');
  await opener.click();
  const dialog=page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const stage=dialog.locator('[data-gallery-stage]');
  for(const slug of ['appserver','memrix','framix','fabric','mind','aether']){
    await dialog.locator('[data-gallery-select="'+slug+'"]').click();
    await expect(dialog.locator('[data-gallery-panel="'+slug+'"]')).toBeVisible();
    await expect(stage.locator('[data-gallery-mark="'+slug+'"]')).toBeVisible();
    await expect(stage.locator('[data-gallery-mark="'+slug+'"] .brand-symbol')).toHaveCount(1);
    await expect(dialog.locator('[data-gallery-panel]:visible')).toHaveCount(1);
    await expect(dialog.locator('[data-gallery-phase]')).toHaveValue('1000');
    const href=await dialog.locator('[data-gallery-engineering]:visible').getAttribute('href');
    const target=new URL(href,'https://cosmos.invalid');
    expect(target.pathname).toBe('/microcosm/'+slug+'/');
    expect(target.searchParams.get('experiment')).toBe('v1:'+slug+':normal:12');
    expect(target.searchParams.get('phase')).toBe('1000');
    expect(target.hash).toBe('#mechanisms');
  }
  await dialog.getByRole('button',{name:'向右旋转'}).click();
  await expect.poll(async()=>Number(await stage.getAttribute('data-gallery-yaw'))).toBeGreaterThan(.1);
  await dialog.locator('input[data-gallery-zoom]').fill('150');
  await expect(stage).toHaveAttribute('data-gallery-zoom','1.500');
  await dialog.locator('[data-gallery-phase]').fill('0');
  await expect(dialog.locator('[data-gallery-panel]:visible [data-gallery-cue]:visible')).toHaveAttribute('data-gallery-cue','0');
  await dialog.getByRole('button',{name:'复位视角'}).click();
  await expect(stage).toHaveAttribute('data-gallery-yaw','0.000');
  await expect(stage).toHaveAttribute('data-gallery-zoom','1.000');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  await expect(page.locator('[data-voyage-chapter] [data-brand-view] > .brand-symbol')).toHaveCount(6);
  await expect(page).toHaveURL(/#voyage-appserver$/);
});

test('共享 GPU 画布进入展厅并恢复，拖动旋转不改变演化进度',async({page},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','桌面 GPU 专项');
  test.setTimeout(60_000);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>{
    const names=new WeakMap();window.galleryOptics={};
    const locate=WebGL2RenderingContext.prototype.getUniformLocation;
    WebGL2RenderingContext.prototype.getUniformLocation=function(program,name){const location=locate.call(this,program,name);if(location&&this.canvas.classList.contains('brand-webgl'))names.set(location,name);return location;};
    const uniform=WebGL2RenderingContext.prototype.uniform4f;
    WebGL2RenderingContext.prototype.uniform4f=function(location,x,y,z,w){const name=names.get(location);if(name==='uDimension'||name==='uDimensionLens'||name==='uTraversal')window.galleryOptics[name]=[x,y,z,w];return uniform.call(this,location,x,y,z,w);};
  });
  await page.goto('/#voyage-appserver');
  const chapter=page.locator('#voyage-appserver');
  const slider=chapter.locator('[data-voyage-progress]');
  await slider.fill(await slider.getAttribute('max'));
  await expect(chapter.locator('[data-voyage-percent]')).toHaveText('100%');
  await chapter.locator('[data-gallery-open]').click();
  const dialog=page.getByRole('dialog'),stage=dialog.locator('[data-gallery-stage]');
  await expect(stage).toHaveAttribute('data-brand-ready','');
  await expect(page.locator('.brand-webgl')).toHaveCount(1);
  const box=await stage.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box.x+box.width*.4,box.y+box.height*.4);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.65,box.y+box.height*.5,{steps:4});
  await page.mouse.up();
  await expect.poll(async()=>Math.abs(Number(await stage.getAttribute('data-gallery-yaw')))).toBeGreaterThan(.2);
  await expect(stage).toHaveAttribute('data-brand-phase','1.000');
  // 时间轴反向恢复与独立观察视角共用同一实体编舞。
  const phase=dialog.locator('[data-gallery-phase]');
  const yaw=await stage.getAttribute('data-gallery-yaw');
  await phase.fill('620');
  await expect(stage).toHaveAttribute('data-brand-phase','0.620');
  await expect(stage).toHaveAttribute('data-gallery-yaw',yaw);
  await phase.fill('500');
  await expect(stage).toHaveAttribute('data-brand-phase','0.500');
  await expect.poll(()=>page.evaluate(()=>{const v=window.galleryOptics.uDimension;return v?.[1]>.99&&v[3]===1;})).toBe(true);
  const initialLens=await page.evaluate(()=>window.galleryOptics.uDimensionLens);
  await expect.poll(()=>page.evaluate(()=>window.galleryOptics.uTraversal?.every(v=>v===0)??false)).toBe(true);
  const zoom=dialog.locator('input[data-gallery-zoom]');
  await zoom.fill('70');
  await expect.poll(()=>page.evaluate(()=>{const v=window.galleryOptics.uDimension;return v?.[0]>.25&&Math.abs(v[3]-.7)<1e-5;})).toBe(true);
  await expect.poll(()=>page.evaluate(f=>window.galleryOptics.uDimensionLens[0]>f[0],initialLens)).toBe(true);
  await zoom.fill('180');
  await expect.poll(()=>page.evaluate(()=>{const v=window.galleryOptics.uDimension;return v?.[2]>.6&&Math.abs(v[3]-1.8)<1e-5;})).toBe(true);
  await expect.poll(()=>page.evaluate(f=>window.galleryOptics.uDimensionLens[0]<f[0],initialLens)).toBe(true);
  await zoom.fill('100');
  await expect.poll(()=>page.evaluate(f=>window.galleryOptics.uDimensionLens.every((x,i)=>Math.abs(x-f[i])<1e-5),initialLens)).toBe(true);
  await expect(stage).toHaveAttribute('data-brand-phase','0.500');
  await expect(stage).toHaveAttribute('data-gallery-yaw',yaw);
  await expect(page.locator('.brand-webgl')).toHaveCount(1);
  await phase.fill('1000');
  await expect(stage).toHaveAttribute('data-brand-phase','1.000');
  await expect(stage).toHaveAttribute('data-gallery-yaw',yaw);
  await stage.hover();
  await page.mouse.wheel(0,-160);
  await expect.poll(async()=>Number(await stage.getAttribute('data-gallery-zoom'))).toBeGreaterThan(1.1);
  await dialog.locator('[data-gallery-select="memrix"]').click();
  await expect(stage).toHaveAttribute('data-brand-world','light');
  await expect(page.locator('.brand-webgl')).toHaveCount(1);
  await dialog.getByRole('button',{name:/关闭展厅/}).click();
  await expect(dialog).toBeHidden();
  await page.locator('#voyage-appserver [data-brand-view]').scrollIntoViewIfNeeded();
  await expect(page.locator('#voyage-appserver [data-brand-view]')).toHaveAttribute('data-brand-ready','');
  await expect(page.locator('.brand-webgl')).toHaveCount(1);
});

test('观察手势被复位或时间轴输入接管后不再写入旧姿态',async({page},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','指针接管专项');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#voyage-appserver');
  await page.locator('#voyage-appserver [data-gallery-open]').click();
  const dialog=page.getByRole('dialog'),stage=dialog.locator('[data-gallery-stage]');
  const box=await stage.boundingBox();expect(box).not.toBeNull();
  await page.mouse.move(box.x+box.width*.4,box.y+box.height*.4);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.55,box.y+box.height*.45);
  await expect(stage).toHaveAttribute('data-dragging','');
  await stage.focus();
  await page.keyboard.press('Home');
  await expect(stage).toHaveAttribute('data-gallery-yaw','0.000');
  await page.mouse.move(box.x+box.width*.7,box.y+box.height*.55);
  await page.mouse.up();
  await expect(stage).toHaveAttribute('data-gallery-yaw','0.000');
  await expect(stage).not.toHaveAttribute('data-dragging','');
});

test('同一星域跨尺度保留演绎相位，并进入真实教学回放观察点',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#voyage-appserver');
  const chapter=page.locator('#voyage-appserver');
  await chapter.locator('[data-voyage-progress]').fill('200');
  await expect(chapter.locator('[data-voyage-percent]')).toHaveText('50%');
  await chapter.locator('[data-gallery-open]').click();
  await expect(page.getByRole('dialog').locator('[data-gallery-phase]')).toHaveValue('500');
  await page.goto('/?gallery=appserver&phase=660#voyage-appserver');
  const dialog=page.getByRole('dialog');
  await expect(dialog.locator('[data-gallery-phase]')).toHaveValue('660');
  await dialog.locator('[data-gallery-engineering]:visible').click();
  await expect(page).toHaveURL(/\/microcosm\/appserver\/.*phase=660.*#mechanisms$/);
  await expect(page.locator('[data-engineering]')).toHaveAttribute('data-engineering-position','3');
  await expect(page.locator('[data-engineering]')).toHaveAttribute('data-engineering-mode','normal');
  await page.locator('[data-scale-portal] a[href*="gallery="]').click();
  await expect(dialog.locator('[data-gallery-phase]')).toHaveValue('660');
  await dialog.locator('[data-gallery-panel]:visible [data-scale-phase][href*="/macrocosm/"]').click();
  await expect(page).toHaveURL(/\/macrocosm\/appserver\/\?phase=660$/);
  // 减少动效仍吸附到最近的叙事关键帧，而非启动自动播放。
  await expect(page.locator('.narrative-timeline input')).toHaveValue('75');
});

test('窄屏展厅字幕切换保持高度、可见控件不溢出',async({page})=>{
  await page.setViewportSize({width:360,height:780});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/?gallery=memrix&phase=0#voyage-memrix');
  const dialog=page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const captions=dialog.locator('[data-gallery-panel]:visible .gallery-captions');
  const h=(await captions.boundingBox()).height;
  const slider=dialog.locator('[data-gallery-phase]');
  for(const [p,cue] of [['270','1'],['660','2'],['1000','3'],['0','0']]){
    await slider.fill(p);
    await expect(captions.locator('[data-gallery-cue]:visible')).toHaveAttribute('data-gallery-cue',cue);
    expect(Math.abs((await captions.boundingBox()).height-h)).toBeLessThanOrEqual(1);
  }
  expect(await dialog.evaluate(node=>node.scrollWidth<=node.clientWidth+1)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('展厅会话六章各自保存观察状态，星图目标链接继承所属星域相位',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/?gallery=appserver&phase=660#voyage-appserver');
  const dialog=page.getByRole('dialog'),stage=dialog.locator('[data-gallery-stage]'),phase=dialog.locator('[data-gallery-phase]');
  await dialog.getByRole('button',{name:'向右旋转'}).click();
  await dialog.locator('input[data-gallery-zoom]').fill('145');
  await expect(stage).toHaveAttribute('data-gallery-zoom','1.450');
  await expect(dialog.locator('[data-gallery-panel]:visible a[href*="/atlas/"]')).toHaveAttribute('href','/atlas/?phase=660&sector=appserver#sector-appserver');
  const yaw=await stage.getAttribute('data-gallery-yaw');
  await dialog.locator('[data-gallery-select="memrix"]').click();
  await expect(phase).toHaveValue('1000');
  await phase.fill('270');
  await dialog.getByRole('button',{name:'星域航行'}).click();
  const atlas=dialog.locator('[data-spatial-atlas]');
  await atlas.locator('[data-space-pick="appserver"]').click();
  await expect(dialog.locator('[data-gallery-select="appserver"]')).toHaveAttribute('aria-pressed','true');
  await expect(atlas.locator('[data-space-macro]')).toHaveAttribute('href','/macrocosm/appserver/?phase=660');
  await atlas.locator('[data-space-pick="fabric"]').click();
  await expect(atlas.locator('[data-space-macro]')).toHaveAttribute('href','/macrocosm/fabric/');
  await atlas.locator('[data-space-pick="appserver"]').click();
  await atlas.locator('[data-space-enter]').click();
  await expect(phase).toHaveValue('660');
  await expect(stage).toHaveAttribute('data-gallery-yaw',yaw);
  await expect(stage).toHaveAttribute('data-gallery-zoom','1.450');
  await dialog.locator('[data-gallery-select="memrix"]').click();
  await expect(phase).toHaveValue('270');
  await expect(stage).toHaveAttribute('data-gallery-yaw','0.000');
  await dialog.getByRole('button',{name:/关闭展厅/}).click();
  await page.locator('#voyage-memrix [data-gallery-open]').click();
  await expect(stage).toHaveAttribute('data-gallery-zoom','1.000');
});

test('独立视角变化不重复写入工程入口，同相位切换星域仍刷新分镜',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#voyage-appserver');
  await page.locator('#voyage-appserver [data-gallery-open]').click();
  const dialog=page.getByRole('dialog'),stage=dialog.locator('[data-gallery-stage]'),phase=dialog.locator('[data-gallery-phase]');
  await phase.fill('500');
  const link=dialog.locator('[data-gallery-engineering]:visible');
  await expect(link).toHaveAttribute('data-phase-ready','500');
  await link.evaluate(node=>{
    window.linkWrites=0;
    new MutationObserver(records=>window.linkWrites+=records.length).observe(node,{attributes:true,attributeFilter:['href']});
  });
  const href=await link.getAttribute('href');
  await dialog.getByRole('button',{name:'向右旋转'}).click();
  await expect.poll(async()=>Number(await stage.getAttribute('data-gallery-yaw'))).toBeGreaterThan(.1);
  expect(await link.getAttribute('href')).toBe(href);
  expect(await page.evaluate(()=>window.linkWrites)).toBe(0);
  await dialog.locator('[data-gallery-select="memrix"]').click();
  await phase.fill('500');
  await expect(dialog.locator('[data-gallery-engineering]:visible')).toHaveAttribute('data-phase-ready','500');
  await expect(dialog.locator('[data-gallery-panel]:visible [data-gallery-cue]:visible')).toHaveCount(1);
  await dialog.locator('[data-gallery-select="appserver"]').click();
  await expect(phase).toHaveValue('500');
  await expect(dialog.locator('[data-gallery-engineering]:visible')).toHaveAttribute('href',href);
});
