import {test,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
import {knowledgeChronologies,chronologyChange} from '../../src/engine/knowledge-continuum.ts';
import {directorTrack,directorDuration} from '../../src/engine/knowledge-director.ts';
import {publishedChapterHref} from '../../src/content/knowledge-publications.ts';

// 发布验收覆盖三个浏览器引擎；不依赖固定时钟或截图像素近似。
for(const width of [390,1440])test('知识影片跨引擎播放与静态证据：'+width,async({page},testInfo)=>{
  await page.setViewportSize({width,height:width===390?844:900});
  await page.emulateMedia({reducedMotion:'no-preference'});
  const errors=[],evidence=[],layoutEvidence=[],boundaryEvidence=[],interactionEvidence=[];
  page.on('pageerror',error=>errors.push(error.message));
  for(const [kind,frames] of Object.entries(knowledgeChronologies)){
    await page.goto(publishedChapterHref('appserver',kind));
    await page.emulateMedia({reducedMotion:'no-preference'});
    const root=page.locator('[data-knowledge-phase]'),play=root.locator('#phase-play'),slider=root.getByRole('slider');
    const facts=root.locator('[data-phase-frame]:visible [data-phase-facts]');
    await play.scrollIntoViewIfNeeded();
    await expect(play).toBeEnabled();
    await expect(slider).toHaveJSProperty('step','0.01');
    await expect(slider).toHaveValue('0');
    await expect(facts).toHaveText(frames[0].facts);
    const track=directorTrack(kind);
    expect(JSON.parse(await root.locator('#phase-frames').getAttribute('data-director'))).toEqual(track);
    await play.focus();await expect(play).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(play).toHaveText('暂停');
    await expect.poll(async()=>Number(await slider.inputValue()),{timeout:10000}).toBeGreaterThan(0);
    await page.keyboard.press('Enter');
    await expect(play).toHaveText('播放');
    const phase=await slider.inputValue();
    await page.waitForTimeout(250);
    await expect(slider).toHaveValue(phase);
    await slider.focus();
    await page.keyboard.press('End');
    await expect(slider).toHaveValue(String(frames.length-1));
    await expect(facts).toHaveText(frames.at(-1).facts);
    await expect(play).toHaveText('播放');
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(play).toBeDisabled();
    await expect(slider).toHaveJSProperty('step','1');
    await page.keyboard.press('Home');
    await expect(slider).toHaveValue('0');
    await expect(facts).toHaveText(frames[0].facts);
    // 全部离散历史帧在三个引擎中核验；Chromium 保存真实画面，不将截图成功当作艺术验收。
    const visible=root.locator('[data-phase-frame]:visible'),svg=visible.locator('[data-chronology-visual]');
    async function observe(value,filename){
      const index=Math.floor(value),frame=frames[index],change=chronologyChange(frames[index-1],frame);
      await expect(slider).toHaveValue(String(value));
      await expect(visible).toHaveCount(1);
      await expect(visible).toHaveAttribute('data-phase-frame',frame.id);
      await expect(facts).toHaveText(frame.facts);
      expect(await svg.locator('[data-chronology-signal]').evaluateAll(nodes=>nodes.map(n=>n.dataset.chronologySignal))).toEqual(change.signals);
      await expect(svg.locator('[data-chronology-caption]')).toHaveCount(1);
      const layout=await visible.evaluate(el=>{
        const root=el.closest('[data-knowledge-phase]'),frame=root.querySelector('[data-phase-canvas]');
        const rect=node=>node.getBoundingClientRect();
        const canvas=rect(el.querySelector('[data-chronology-visual]')),surface=rect(frame);
        const timeline=rect(root.querySelector('[data-phase-timeline]')),controls=rect(root.querySelector('[data-phase-controls]'));
        const panel=rect(root.querySelector('[data-spatial-panel]')),reading=rect(el.querySelector('[data-phase-reading]'));
        return {width:canvas.width,alignment:Math.max(...[timeline,controls,panel,reading].map(b=>Math.abs(b.left-surface.left))),
          widths:Math.max(...[timeline,controls,panel,reading].map(b=>Math.abs(b.width-surface.width))),
          center:Math.abs(canvas.left+canvas.width/2-surface.left-surface.width/2),
          order:canvas.bottom<=reading.top+1,overflow:root.scrollWidth-root.clientWidth};
      });
      expect.soft(layout.width,kind+' 影片最大画幅').toBeLessThanOrEqual(720);
      expect.soft(layout.alignment,kind+' 阅读区域左侧对齐').toBeLessThanOrEqual(1);
      expect.soft(layout.widths,kind+' 阅读区域同宽').toBeLessThanOrEqual(1);
      expect.soft(layout.center,kind+' 影片中心').toBeLessThanOrEqual(1);
      expect.soft(layout.order,kind+' 图面先于事实').toBe(true);
      expect.soft(layout.overflow,kind+' 影片横向溢出').toBeLessThanOrEqual(1);
      layoutEvidence.push({kind,phase:value,...layout});
      if(testInfo.project.name==='Chromium'){
        await svg.screenshot({path:testInfo.outputPath(filename),animations:'disabled'});
        evidence.push({kind,phase:value,frameId:frame.id,title:frame.title,facts:frame.facts,signals:change.signals,file:filename});
        // 逐帧持久化，失败时保留已经完成的截图与事实索引。
        await writeFile(testInfo.outputPath('cinematic-manifest.json'),JSON.stringify({width,browser:testInfo.project.name,frames:evidence},null,2));
      }
    }
    for(const index of frames.keys()){
      await root.locator('[data-phase-seek="'+index+'"]').click();
      await observe(index,'cinematic-'+kind+'-'+index+'.png');
    }
    const clear=root.locator('[data-spatial-clear]'),node=root.locator('[data-spatial-node]').first();
    await expect(clear).toBeHidden();
    await expect(node).toHaveAttribute('aria-controls','spatial-panel');
    await node.focus();await page.keyboard.press('Enter');
    await expect(node).toHaveAttribute('aria-pressed','true');
    await expect(clear).toBeVisible();
    const phaseBefore=await slider.inputValue();
    await clear.focus();await page.keyboard.press('Enter');
    await expect(clear).toBeHidden();
    await expect(node).toBeFocused();
    await expect(node).toHaveAttribute('aria-pressed','false');
    await expect(slider).toHaveValue(phaseBefore);
    await expect(facts).toHaveText(frames[Number(phaseBefore)].facts);
    interactionEvidence.push({kind,phase:phaseBefore,clearHidden:true,focusRestored:true,historyPreserved:true});
    if(testInfo.project.name==='Chromium')await root.screenshot({path:testInfo.outputPath('cinematic-'+kind+'-interface.png'),animations:'disabled'});
    await page.emulateMedia({reducedMotion:'no-preference'});
    // 媒体变更异步送达；滑块完成步长切换后才能写入小数相位。
    await expect.poll(()=>page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(false);
    await expect(play).toBeEnabled();
    await expect(slider).toHaveJSProperty('step','0.01');
    // 两个方向在三个引擎中直接检查历史边界两侧；同一浏览器任务内采样，避免计时竞争。
    const positions=frames.slice(1).flatMap((_,i)=>[i+.99,i+1]);
    const samples=await slider.evaluate((input,values)=>{
      const root=input.closest('[data-knowledge-phase]');
      return values.map(value=>{
        input.value=String(value);
        input.dispatchEvent(new Event('input',{bubbles:true}));
        const shown=[...root.querySelectorAll('[data-phase-frame]')].filter(node=>!node.hidden);
        return {requested:value,phase:Number(input.value),count:shown.length,frameId:shown[0]?.dataset.phaseFrame,
          facts:shown[0]?.querySelector('[data-phase-facts]')?.textContent,
          camera:['--camera-x','--camera-y','--camera-scale','--camera-light'].map(key=>root.style.getPropertyValue(key))};
      });
    },[...positions,...positions.slice().reverse()]);
    for(const sample of samples){
      const frame=frames[Math.floor(sample.requested)];
      expect(sample.phase).toBe(sample.requested);
      expect(sample.count).toBe(1);
      expect(sample.frameId).toBe(frame.id);
      expect(sample.facts).toBe(frame.facts);
    }
    expect(samples.slice(0,positions.length)).toEqual(samples.slice(positions.length).reverse());
    boundaryEvidence.push({kind,duration:directorDuration(track),track,samples});
    // 连续相位只用于镜头；中点仍然必须呈现前一个已经完成的历史事件。
    if(testInfo.project.name==='Chromium'){
      for(let index=0;index<frames.length-1;index++){
        const phase=index+.5;
        await slider.evaluate((input,value)=>{input.value=String(value);input.dispatchEvent(new Event('input',{bubbles:true}));},phase);
        await observe(phase,'cinematic-'+kind+'-'+index+'-travel.png');
      }
    }
    await play.scrollIntoViewIfNeeded();
    await expect(play).toBeEnabled();
    await expect(play).toHaveText('播放');
  }
  await writeFile(testInfo.outputPath('cinematic-layout.json'),JSON.stringify({width,browser:testInfo.project.name,frames:layoutEvidence},null,2));
  await writeFile(testInfo.outputPath('cinematic-boundaries.json'),JSON.stringify({width,browser:testInfo.project.name,films:boundaryEvidence},null,2));
  await writeFile(testInfo.outputPath('cinematic-interaction.json'),JSON.stringify({width,browser:testInfo.project.name,films:interactionEvidence},null,2));
  expect(errors).toEqual([]);
  if(testInfo.project.name==='Chromium')expect(evidence.length).toBe(Object.values(knowledgeChronologies).reduce((n,frames)=>n+2*frames.length-1,0));
});
