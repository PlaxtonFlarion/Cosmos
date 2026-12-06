import { test, expect } from '@playwright/test';
import { universes } from '../../src/content/universes.ts';

for(const u of universes) test(u.name+' 真实场景支持手动接管与恢复跟随滚动', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#voyage-'+u.slug);
  const chapters = page.locator('[data-voyage-chapter]');
  await expect(chapters).toHaveCount(6);
  const section = page.locator('#voyage-' + u.slug);
  await expect(section.locator('[data-voyage-scene] svg')).toHaveCount(1);
  await expect(section.locator('[data-brand-symbol]')).toHaveCount(1);
  await expect(section.getByRole('link', {name:'进入完整故事 ↗'})).toHaveAttribute('href','/macrocosm/' + u.slug + '/');
  const slider = section.getByRole('slider', {name:'场景进度'});
  await slider.scrollIntoViewIfNeeded();
  await slider.fill('0');
  const follow = section.getByRole('button', {name:'跟随滚动'});
  await expect(follow).toHaveAttribute('aria-pressed','false');
  await expect(section.locator('[data-voyage-percent]')).toHaveText('0%');
  const first = await section.locator('[data-voyage-scene] svg').innerHTML();
  await slider.fill(await slider.getAttribute('max'));
  await expect(section.locator('[data-voyage-percent]')).toHaveText('100%');
  expect(await section.locator('[data-voyage-scene] svg').innerHTML()).not.toEqual(first);
  await follow.click();
  await expect(follow).toHaveAttribute('aria-pressed','true');
});

test.describe('无脚本的六章旅程', () => {
  test.use({ javaScriptEnabled: false });
  test('每章保留可见画面、叙事与双尺度链接', async ({ page }) => {
    await page.goto('/');
    for (const u of universes) {
      const chapter = page.locator('#voyage-' + u.slug);
      await expect(chapter.locator('[data-voyage-scene] svg')).toBeVisible();
      await expect(chapter.locator('[data-brand-symbol]')).toBeVisible();
      await expect(chapter.locator('[data-voyage-control]')).toBeHidden();
      await expect(chapter.getByRole('link', {name:'探索技术 ↘'})).toHaveAttribute('href','/microcosm/' + u.slug + '/');
    }
  });
});

test('直接拖动标识接管进度且不被滚动抢回', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== '桌面 Chromium', '鼠标拖动专项');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#voyage-appserver');
  const section = page.locator('#voyage-appserver');
  const slider = section.getByRole('slider', {name:'场景进度'});
  await slider.fill('100');
  await expect(section.locator('[data-voyage-percent]')).toHaveText('25%');
  const visual = section.locator('[data-voyage-visual]');
  await visual.scrollIntoViewIfNeeded();
  const box = await visual.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box.x + box.width * .25, box.y + box.height * .3);
  await expect.poll(async () => Number(await visual.evaluate(node => node.style.getPropertyValue('--mark-x')))).toBeLessThan(-.35);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .75, box.y + box.height * .3, {steps: 4});
  await page.mouse.up();
  await expect(section.getByRole('button',{name:'跟随滚动'})).toHaveAttribute('aria-pressed','false');
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(250);
});

test('五组匹配剪辑真实形态随滚动变化并保留减少动效回退',async({page},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','连续剪辑专项');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  const cuts=page.locator('[data-voyage-cut]');
  await expect(cuts).toHaveCount(5);
  for(const cut of await cuts.all()){
    await cut.scrollIntoViewIfNeeded();
    await expect(cut).toHaveAttribute('data-continuum-ready','');
    const path=cut.locator('[data-continuum-path]').first();
    const initial=await path.getAttribute('d');
    await cut.evaluate(node=>window.scrollTo(0,window.scrollY+node.getBoundingClientRect().top-window.innerHeight*.7));
    await expect.poll(()=>path.getAttribute('d')).not.toBe(initial);
    await expect(cut.locator('[data-continuum-trail]')).toHaveCount(4);
    await expect(cut.locator('.cut-static')).toBeHidden();
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(cuts.last().locator('.cut-static')).toBeVisible();
  await expect(cuts.last().locator('.cut-continuum')).toBeHidden();
});

test('六章艺术指导在首页、双尺度与展厅保持同一品牌身份',async({page},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','跨页面艺术指导专项');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  for(const u of universes){
    const signature=page.locator('#voyage-'+u.slug+' [data-art-signature]');
    await expect(signature).toHaveAttribute('data-art-signature',u.slug);
    await expect(signature.locator('svg path').first()).toHaveAttribute('d',/^M/);
  }
  await page.locator('#voyage-appserver [data-gallery-open]').click();
  await expect(page.getByRole('dialog').locator('[data-gallery-panel]:visible [data-art-signature]')).toHaveAttribute('data-art-signature','appserver');
  await page.keyboard.press('Escape');
  for(const mode of ['macrocosm','microcosm']){
    await page.goto('/'+mode+'/appserver/');
    const prelude=page.locator('[data-chapter-prelude]');
    if(mode==='macrocosm')await expect(prelude.locator('[data-art-signature]')).toHaveAttribute('data-art-mode',mode);
    else{
      await expect(prelude.locator('[data-art-signature]')).toHaveCount(0);
      await expect(prelude.locator('.chapter-translation')).toContainText('GRAVITY OF ORDER');
      await expect(prelude.getByRole('navigation',{name:'工程阅读入口'})).toBeVisible();
      await expect(prelude.locator('[data-brand-symbol]')).toHaveAttribute('data-brand-symbol','orbit');
    }
  }
});

test('首页六章仅保留可操作进度滑块并移除展示编号',async({page})=>{
  await page.goto('/');
  for(const u of universes){
    const section=page.locator('#voyage-'+u.slug);
    await expect(section.locator('input[type=range]')).toHaveCount(1);
    await expect(section.locator('.voyage-meter,.voyage-index')).toHaveCount(0);
    await expect(page.locator('[data-voyage-link="'+u.slug+'"]')).toHaveText(u.name);
  }
});

test('导演只允许一个自动场景，手动输入与失焦立即接管',async({page},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','镜头导演专项');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/#voyage-appserver');
  const a=page.locator('#voyage-appserver'),b=page.locator('#voyage-memrix');
  const first=a.locator('[data-voyage-play]'),next=b.locator('[data-voyage-play]');
  await a.locator('[data-voyage-progress]').fill('0');
  await first.click();
  await expect(first).toHaveAttribute('aria-pressed','true');
  // 同一事件循环发起另一个演绎，不能依赖离屏暂停来满足单一所有权。
  const ownership=await next.evaluate(button=>{
    button.click();return Array.from(document.querySelectorAll('[data-voyage-play][aria-pressed="true"]'),node=>node.closest('[data-voyage-chapter]').id);
  });
  expect(ownership).toEqual(['voyage-memrix']);
  await expect(first).toHaveAttribute('aria-pressed','false');
  const slider=b.locator('[data-voyage-progress]');
  await slider.fill('100');
  await expect(next).toHaveAttribute('aria-pressed','false');
  await expect(slider).toHaveValue('100');
  await next.click();
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  await expect(next).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('[data-voyage-play][aria-pressed="true"]')).toHaveCount(0);
});

test('六个首页艺术微场景保持独立、可逆及九层固定节点',async({page},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','首页微场景专项');
  // 六章各自截图，软件渲染与并发 CI 截图耗时不作为交互响应阈值。
  test.setTimeout(90_000);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  const signatures=[];
  for(const u of universes){
    const chapter=page.locator('#voyage-'+u.slug),scene=chapter.locator('[data-miniature]');
    await expect(scene).toHaveAttribute('data-miniature',u.symbol);
    const paths=scene.locator('[data-miniature-layer]'),slider=chapter.locator('[data-voyage-progress]');
    await expect(paths).toHaveCount(9);
    await expect(scene.locator('[data-miniature-layer="surface"]')).toHaveCSS('fill',/url\(/);
    await expect(scene.locator('[data-miniature-layer="energy"]')).toHaveCSS('fill',/url\(/);
    await slider.fill('0');await expect(chapter.locator('[data-voyage-percent]')).toHaveText('0%');
    const first=await paths.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('d')));
    const lights=scene.locator('[data-miniature-light]');
    await expect(lights).toHaveCount(3);
    const lighting=()=>lights.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('gradientTransform')));
    const firstLight=await lighting();
    const camera=scene.locator('[data-miniature-camera]');
    const firstCamera=await camera.getAttribute('transform');
    await slider.fill(await slider.getAttribute('max'));await expect(chapter.locator('[data-voyage-percent]')).toHaveText('100%');
    const last=await paths.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('d')));
    expect(last).not.toEqual(first);signatures.push(last[4]);
    expect(await lighting()).not.toEqual(firstLight);
    expect(await camera.getAttribute('transform')).not.toEqual(firstCamera);
    await slider.fill('0');await expect(chapter.locator('[data-voyage-percent]')).toHaveText('0%');
    expect(await paths.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('d')))).toEqual(first);
    expect(await lighting()).toEqual(firstLight);
    await expect(camera).toHaveAttribute('transform',firstCamera);
    await slider.fill('200');
    await expect(chapter.locator('[data-voyage-percent]')).not.toHaveText('0%');
    await scene.screenshot({path:info.outputPath(u.slug+'-miniature.png'),animations:'disabled'});
  }
  expect(new Set(signatures).size).toBe(6);
});

test('减少动效时首页微电影仍完整位于画幅内',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#voyage-appserver');
  for(const u of universes){
    const chapter=page.locator('#voyage-'+u.slug);
    const visual=await chapter.locator('[data-voyage-visual]').boundingBox();
    const scene=await chapter.locator('[data-miniature-film]').boundingBox();
    const mark=await chapter.locator('[data-brand-view]').boundingBox();
    const narrow=await page.evaluate(()=>innerWidth<=600);
    if(narrow)expect(mark.y+mark.height).toBeLessThanOrEqual(scene.y+2);
    else expect(mark.x+mark.width).toBeLessThanOrEqual(scene.x+2);
    expect(scene.x).toBeGreaterThanOrEqual(visual.x-1);
    expect(scene.y).toBeGreaterThanOrEqual(visual.y-1);
    expect(scene.x+scene.width).toBeLessThanOrEqual(visual.x+visual.width+1);
    expect(scene.y+scene.height).toBeLessThanOrEqual(visual.y+visual.height+1);
  }
});

test('减少动效切换保留手动接管，恢复后仍可显式跟随',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/#voyage-appserver');
  const section=page.locator('#voyage-appserver'),slider=section.locator('[data-voyage-progress]'),follow=section.locator('[data-voyage-follow]');
  await slider.fill('100');await expect(section.locator('[data-voyage-percent]')).toHaveText('25%');
  await page.emulateMedia({reducedMotion:'reduce'});await expect(follow).toBeDisabled();
  await page.emulateMedia({reducedMotion:'no-preference'});await expect(follow).toBeEnabled();
  await expect(follow).toHaveAttribute('aria-pressed','false');await expect(slider).toHaveValue('100');
  await section.locator('[data-voyage-visual]').scrollIntoViewIfNeeded();await expect(slider).toHaveValue('100');
  await follow.click();await expect(follow).toHaveAttribute('aria-pressed','true');
});

test('临界窄屏六章主雕塑与微电影不重叠，保留完整画幅',async({page},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','临界视口专项');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  for(const width of [360,480,599,600,601,768]){
    await page.setViewportSize({width,height:800});
    const boxes=await page.locator('[data-voyage-chapter]').evaluateAll(chapters=>chapters.map(chapter=>{
      const box=selector=>chapter.querySelector(selector).getBoundingClientRect().toJSON();
      return {mark:box('[data-brand-view]'),film:box('[data-miniature-film]'),visual:box('[data-voyage-visual]')};
    }));
    expect(boxes).toHaveLength(6);
    for(const {mark,film,visual} of boxes){
      if(width<=600)expect(mark.bottom,width+'px').toBeLessThanOrEqual(film.top+2);
      else expect(mark.right,width+'px').toBeLessThanOrEqual(film.left+2);
      expect(film.left).toBeGreaterThanOrEqual(visual.left-1);
      expect(film.right).toBeLessThanOrEqual(visual.right+1);
      expect(film.top).toBeGreaterThanOrEqual(visual.top-1);
      expect(film.bottom).toBeLessThanOrEqual(visual.bottom+1);
    }
  }
});

test('减少动效变更先提交尚未绘制的拖动相位，再吸附到分镜',async({page},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','同事件循环竞争专项');
  // 使用真实 MediaQueryList 实例，仅同步触发变更以稳定复现 RAF 前的竞争。
  await page.addInitScript(()=>{
    const match=window.matchMedia.bind(window),queries=[];
    window.matchMedia=query=>{
      const result=match(query);
      if(query==='(prefers-reduced-motion: reduce)')queries.push(result);
      return result;
    };
    window.cosmosMotionQueries=queries;
  });
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/#voyage-appserver');
  const chapter=page.locator('#voyage-appserver'),slider=chapter.locator('[data-voyage-progress]');
  await slider.fill('0');
  await expect(chapter.locator('[data-voyage-percent]')).toHaveText('0%');
  const visual=chapter.locator('[data-voyage-visual]');
  await visual.scrollIntoViewIfNeeded();
  const box=await visual.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box.x+box.width*.1,box.y+box.height*.3);
  await page.mouse.down();
  // 应用的 pointermove 先排队拖动目标，本监听器在同一事件中切换动效。
  await visual.evaluate(element=>element.addEventListener('pointermove',()=>{
    for(const query of window.cosmosMotionQueries){
      Object.defineProperty(query,'matches',{value:true,configurable:true});
      query.dispatchEvent(new Event('change'));
    }
  },{once:true}));
  await page.mouse.move(box.x+box.width*.8,box.y+box.height*.3);
  await page.mouse.up();
  await expect(chapter.locator('[data-voyage-follow]')).toBeDisabled();
  await expect(slider).toHaveValue('300');
  await expect(chapter.locator('[data-voyage-percent]')).toHaveText('75%');
});

test('微电影沿用三维主色与强调色，六章不引入新绘制层',async({page},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','艺术色彩契约专项');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  const {brandWorlds}=await import('../../src/engine/brand-world.ts');
  for(const u of universes){
    const film=page.locator('#voyage-'+u.slug+' [data-miniature-film]');
    const palette=await film.evaluate(el=>{
      const css=getComputedStyle(el);
      return [css.getPropertyValue('--mini-hot').trim(),css.getPropertyValue('--mini-mid').trim()];
    });
    expect(palette).toEqual([u.color,brandWorlds[u.symbol].accent]);
    await expect(film.locator('[data-miniature-layer]')).toHaveCount(9);
  }
});

test('六章材质高光宽度跟随三维粗糙度，静态和动态共用三个光轴',async({page},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','材质高光专项');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  const {brandWorlds}=await import('../../src/engine/brand-world.ts');
  for(const u of universes){
    const scene=page.locator('#voyage-'+u.slug+' [data-miniature]');
    const lights=scene.locator('[data-miniature-light]');
    await expect(lights).toHaveCount(3);
    const offsets=await lights.first().locator('stop').evaluateAll(nodes=>nodes.map(node=>node.offset.baseVal));
    expect(offsets).toHaveLength(5);
    const shoulder=.12+brandWorlds[u.symbol].roughness*.6;
    expect(offsets[1]).toBeCloseTo(.42-shoulder,5);
    expect(offsets[3]).toBeCloseTo(.42+shoulder,5);
    await expect(scene.locator('[data-miniature-layer]')).toHaveCount(9);
  }
});

test('同一帧多次手动输入与失焦保留最新相位，恢复后不被滚动接管',async({page},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','待提交相位专项');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/#voyage-appserver');
  const chapter=page.locator('#voyage-appserver'),slider=chapter.locator('[data-voyage-progress]');
  await slider.fill('0');
  await expect(chapter.locator('[data-voyage-percent]')).toHaveText('0%');
  await slider.evaluate(input=>{
    for(const value of ['100','230','320']){
      input.value=value;
      input.dispatchEvent(new Event('input',{bubbles:true}));
    }
    window.dispatchEvent(new Event('blur'));
  });
  await expect(chapter.locator('[data-voyage-percent]')).toHaveText('80%');
  await expect(slider).toHaveValue('320');
  await chapter.locator('[data-voyage-visual]').scrollIntoViewIfNeeded();
  await expect(chapter.locator('[data-voyage-follow]')).toHaveAttribute('aria-pressed','false');
  await expect(slider).toHaveValue('320');
});

test('无脚本五组过场共享连续端点与四条曲线，保留静态阅读',async({browser},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','静态几何契约专项');
  const context=await browser.newContext({javaScriptEnabled:false,reducedMotion:'reduce'});
  try{
    const page=await context.newPage();
    await page.goto('/');
    const cuts=page.locator('[data-voyage-cut]');
    await expect(cuts).toHaveCount(5);
    let previous;
    for(const cut of await cuts.all()){
      await expect(cut.locator('.cut-static')).toBeVisible();
      const from=await cut.locator('.cut-out').getAttribute('d'),to=await cut.locator('.cut-in').getAttribute('d');
      expect((from.match(/M/g)||[]).length).toBe(4);
      expect((to.match(/M/g)||[]).length).toBe(4);
      if(previous)expect(from).toBe(previous);
      previous=to;
      await expect(cut.locator('.cut-continuum')).toBeHidden();
    }
  }finally{await context.close();}
});
