import {test,expect} from '@playwright/test';
import {knowledgeChronologies,chronologyChange,chronologyFocus} from '../../src/engine/knowledge-continuum.ts';
import {spatialNodes,spatialEvidenceIndices} from '../../src/engine/knowledge-spatial.ts';
import {publishedChapterHref} from '../../src/content/knowledge-publications.ts';

for(const width of [360,1440])test('空间选择独立于事实，当前证据随时间轴更新：'+width,async({page},testInfo)=>{
  await page.setViewportSize({width,height:900});
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const [kind,frames] of Object.entries(knowledgeChronologies)){
    await page.goto(publishedChapterHref('appserver',kind));
    const root=page.locator('[data-knowledge-phase]'),slider=root.getByRole('slider');
    const panel=root.locator('[data-spatial-feedback]');
    const nodes=spatialNodes(frames[0],chronologyFocus(frames[0],chronologyChange(undefined,frames[0])));
    const controls=root.locator('[data-spatial-node]');
    const clear=root.locator('[data-spatial-clear]');
    await expect(clear).toBeHidden();
    await expect(controls).toHaveCount(nodes.length);
    for(const node of nodes){
      const button=root.getByRole('button',{name:node.label,exact:true});
      await button.scrollIntoViewIfNeeded();
      const rect=await button.boundingBox();
      expect(rect.width).toBeGreaterThanOrEqual(44);expect(rect.height).toBeGreaterThanOrEqual(44);
      // 每个中心点都应命中自身，避免窄屏相邻热区覆盖。
      expect(await button.evaluate(b=>{const r=b.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b;})).toBe(true);
      await expect(button).toHaveCSS('touch-action','manipulation');
      if(testInfo.project.use.hasTouch)await button.tap();else await button.click();
      await expect(button).toHaveAttribute('aria-pressed','true');
      await expect(button).toHaveCSS('border-top-style','solid');
      await expect(panel).toHaveText(node.label+' · '+node.evidence);
      await expect(slider).toHaveValue('0');
      await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(frames[0].facts);
      await root.locator('[data-phase-seek="'+(frames.length-1)+'"]').click();
      const last=frames.length-1,frame=frames[last];
      const current=spatialNodes(frame,chronologyFocus(frame,chronologyChange(frames[last-1],frame))).find(n=>n.id===node.id);
      await expect(panel).toHaveText(current.label+' · '+current.evidence);
      await expect(button).toHaveAttribute('aria-pressed','true');
      await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(frame.facts);
      await button.focus();await page.keyboard.press('Escape');
      await expect(button).toHaveAttribute('aria-pressed','false');
      await expect(button).toHaveCSS('border-top-style','dashed');
      await expect(slider).toHaveValue(String(last));
      await root.locator('[data-phase-seek="0"]').click();
      await button.focus();await page.keyboard.press('Enter');
      await expect(button).toHaveAttribute('aria-pressed','true');
      await clear.focus();await page.keyboard.press('Enter');
      await expect(clear).toBeHidden();
      await expect(button).toBeFocused();
      await expect(button).toHaveAttribute('aria-pressed','false');
    }
  }
});

test.describe('空间交互无脚本降级',()=>{
  test.use({javaScriptEnabled:false});
  test('三个场景保留原始图面和首帧事实',async({page})=>{
    for(const [kind,frames] of Object.entries(knowledgeChronologies)){
      await page.goto(publishedChapterHref('appserver',kind));
      const root=page.locator('[data-knowledge-phase]');
      await expect(root.locator('[data-spatial-controls]')).toBeHidden();
      await expect(root.locator('[data-spatial-panel]')).toBeHidden();
      await expect(root.locator('[data-phase-frame]:visible [data-chronology-visual]')).toBeVisible();
      await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(frames[0].facts);
    }
  });
});

test('关联证据导航支持往返定位、保留选择及键盘退出',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const [kind,frames] of Object.entries(knowledgeChronologies)){
    const history=frames.map((frame,i)=>({frame,focus:chronologyFocus(frame,chronologyChange(frames[i-1],frame))}));
    await page.goto(publishedChapterHref('appserver',kind));
    const root=page.locator('[data-knowledge-phase]'),slider=root.getByRole('slider'),nav=root.locator('[data-spatial-navigation]');
    await expect(nav).toBeHidden();
    for(const node of spatialNodes(history[0].frame,history[0].focus)){
      const button=root.locator('[data-spatial-node="'+node.id+'"]');
      await button.click();
      const expected=spatialEvidenceIndices(history,node.id);
      const visible=nav.locator('[data-spatial-seek]:visible');
      await expect(visible).toHaveCount(expected.length);
      expect(await visible.evaluateAll(bs=>bs.map(b=>Number(b.dataset.spatialSeek)))).toEqual(expected);
      for(const link of await nav.locator('[data-spatial-seek][hidden]').all())await expect(link).toBeHidden();
      for(const i of [...expected,...expected.slice().reverse()]){
        const link=nav.locator('[data-spatial-seek="'+i+'"]');
        await link.focus();await page.keyboard.press('Enter');
        await expect(link).toHaveAttribute('aria-current','step');
        await expect(slider).toHaveValue(String(i));
        await expect(button).toHaveAttribute('aria-pressed','true');
        await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(frames[i].facts);
      }
      const unrelated=frames.findIndex((_,i)=>!expected.includes(i));
      if(unrelated>=0){
        await root.locator('[data-phase-seek="'+unrelated+'"]').click();
        await expect(nav.locator('[aria-current]')).toHaveCount(0);
        await expect(root.locator('[data-spatial-summary]')).toContainText('当前事件不在关联索引中');
      }
      await visible.first().focus();await page.keyboard.press('Escape');
      await expect(nav).toBeHidden();await expect(button).toBeFocused();
    }
  }
});


test('摄影变换与空间热区共享坐标，连续相位及反向回看不提前切换事实',async({page})=>{
  const {cinematicTrack,cinematicSample}=await import('../../src/engine/knowledge-cinematic.ts');
  const {spatialAnchors}=await import('../../src/engine/knowledge-spatial.ts');
  await page.emulateMedia({reducedMotion:'no-preference'});
  for(const width of [360,1440]){
    await page.setViewportSize({width,height:900});
    for(const [kind,frames] of Object.entries(knowledgeChronologies)){
      await page.goto(publishedChapterHref('appserver',kind));
      const root=page.locator('[data-knowledge-phase]'),slider=root.getByRole('slider'),track=cinematicTrack(kind),anchors=spatialAnchors(frames[0].projection.kind);
      const phases=[0,.25,.75,1,frames.length-1,.75,0];
      for(const phase of phases){
        await slider.evaluate((input,v)=>{input.value=String(v);input.dispatchEvent(new Event('input',{bubbles:true}));},phase);
        const sample=cinematicSample(track,phase);
        await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(frames[sample.index].facts);
        const values=await root.evaluate(node=>['x','y','scale','light'].map(key=>parseFloat(node.style.getPropertyValue('--camera-'+key))));
        [sample.pose.x/3.6,sample.pose.y/2.2,sample.pose.scale/1.08,sample.pose.light].forEach((v,i)=>expect(values[i]).toBeCloseTo(v,8));
        const world=root.locator('[data-phase-frame]:visible [data-cinematic-world]');
        for(const [selector,property] of [['[data-cinematic-material]','stopOpacity'],['[data-cinematic-ambient]','opacity'],['[data-cinematic-halo]','opacity']]){
          const actual=await world.locator(selector).evaluateAll((nodes,key)=>nodes.map(node=>Number(getComputedStyle(node)[key])),property);
          expect(actual.length).toBeGreaterThan(0);
          actual.forEach(value=>expect(value).toBeCloseTo(sample.pose.light,5));
        }
        // 字幕属于固定阅读层，不随摄影缩放；保留完整边界、历史事实及可读尺寸。
        const caption=root.locator('[data-phase-frame]:visible [data-chronology-caption]');
        await expect(caption).toHaveCount(1);
        await expect(caption).toHaveAttribute('font-size','12');
        await expect(world.locator('[data-chronology-caption]')).toHaveCount(0);
        const labels=await caption.locator('text').evaluateAll(nodes=>nodes.map(node=>{
          const svg=node.ownerSVGElement,box=node.getBBox(),matrix=node.getCTM();
          const a=new DOMPoint(box.x,box.y).matrixTransform(matrix),b=new DOMPoint(box.x+box.width,box.y+box.height).matrixTransform(matrix);
          const inverse=svg.getCTM().inverse(),left=a.matrixTransform(inverse),right=b.matrixTransform(inverse);
          return {left:left.x,right:right.x,top:left.y,bottom:right.y};
        }));
        expect(labels.length).toBe(kind==='durable-turn'?1:2);
        for(const label of labels){expect(label.left).toBeGreaterThanOrEqual(0);expect(label.right).toBeLessThanOrEqual(360);expect(label.top).toBeGreaterThanOrEqual(170);expect(label.bottom).toBeLessThan(194);}
        if(labels.length===2)expect(labels[0].right).toBeLessThan(labels[1].left);
        const signals=await world.locator('[data-chronology-signal]').evaluateAll(nodes=>nodes.map(node=>node.dataset.chronologySignal).sort());
        expect(signals).toEqual([...chronologyChange(frames[sample.index-1],frames[sample.index]).signals].sort());
        for(const [id,anchor] of Object.entries(anchors)){
          const button=root.locator('[data-spatial-node="'+id+'"]'),rect=await button.boundingBox();
          const point=await world.evaluate((node,[x,y])=>{const p=new DOMPoint(x,y).matrixTransform(node.getScreenCTM());return [p.x,p.y]},anchor);
          expect(Math.abs(rect.x+rect.width/2-point[0])).toBeLessThan(2);
          expect(Math.abs(rect.y+rect.height/2-point[1])).toBeLessThan(2);
          expect(rect.width).toBeGreaterThanOrEqual(44);expect(rect.height).toBeGreaterThanOrEqual(44);
        }
      }
    }
  }
});
