import {test,expect} from '@playwright/test';
import {knowledgeChronologies,chronologyChange,chronologyFocus} from '../../src/engine/knowledge-continuum.ts';
import {publishedChapterHref} from '../../src/content/knowledge-publications.ts';
test.describe('连续视觉相位与离散事实',()=>{
  test.use({reducedMotion:'no-preference'});
  for(const [kind,frames] of Object.entries(knowledgeChronologies))test(kind+' 同步、反向及事件边界',async({page})=>{
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto(publishedChapterHref('appserver',kind));
    const root=page.locator('[data-knowledge-phase="'+kind+'"]');
    const slider=root.getByRole('slider');
    const marker=root.locator('[data-phase-marker]');
    await expect(slider).toBeVisible();
    async function seek(value){
      await slider.evaluate((input,v)=>{input.value=String(v);input.dispatchEvent(new Event('input',{bubbles:true}));},value);
      await expect(root.locator('[data-phase-frame]:visible')).toHaveCount(1);
      await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(frames[Math.floor(value)].facts);
      const t=value/(frames.length-1);
      expect(Number(await marker.getAttribute('cx'))).toBeCloseTo(24+312*t,4);
      expect(Number(await marker.getAttribute('cy'))).toBeCloseTo(56+Number(await marker.getAttribute('data-bend'))*t*(1-t),4);
    }
    await seek(.25);await seek(.75);await seek(1);await seek(1.5);await seek(.25);
    await seek(frames.length-1);await seek(0);await seek(.75);
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(slider).toHaveAttribute('step','1');
    await expect(slider).toHaveValue('0');
    await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(frames[0].facts);
    await slider.focus();
    await page.keyboard.press('ArrowRight');
    await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(frames[1].facts);
  });
});
test.describe('连续时间轴无脚本降级',()=>{
  test.use({javaScriptEnabled:false});
  test('保留可见首帧和原生事件条件',async({page})=>{
    await page.goto(publishedChapterHref('appserver','outbox'));
    const root=page.locator('[data-knowledge-phase="outbox"]');
    await expect(root.locator('input')).toBeHidden();
    await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(knowledgeChronologies.outbox[0].facts);
    await expect(page.locator('[data-living-scene="outbox"]').getByRole('radio')).toHaveCount(4);
  });
});

test('三个时间轴支持原生按钮直接定位、逆向跳转及同帧因果投影',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const [kind,frames] of Object.entries(knowledgeChronologies)){
    await page.goto(publishedChapterHref('appserver',kind));
    const root=page.locator('[data-knowledge-phase="'+kind+'"]'),slider=root.getByRole('slider');
    for(const i of [...frames.keys(),0]){
      const button=root.locator('[data-phase-seek="'+i+'"]');
      await button.focus();await page.keyboard.press('Enter');
      await expect(slider).toHaveValue(String(i));
      await expect(slider).toHaveAttribute('aria-valuetext',frames[i].title+' · '+frames[i].facts);
      const shown=root.locator('[data-phase-frame]:visible');
      await expect(shown).toHaveCount(1);
      const svg=shown.locator('[data-chronology-visual]'),p=frames[i].projection;
      await expect(svg).toBeVisible();
      if(p.kind==='turn'){
        await expect(svg.locator('[data-chronology-gate]')).toHaveAttribute('data-chronology-gate',p.gate);
        await expect(svg.locator('[data-chronology-connection]')).toHaveAttribute('data-chronology-connection',String(p.connected));
      }else if(p.kind==='outbox'){
        await expect(svg.locator('[data-chronology-delivery]')).toHaveCount(p.accepted);
        await expect(svg.locator('[data-chronology-ack]')).toHaveAttribute('data-chronology-ack',String(p.confirmed));
      }else{
        await expect(svg.locator('[data-chronology-effect]')).toHaveCount(p.state.effects);
        await expect(svg.locator('[data-chronology-receipt]')).toHaveAttribute('data-chronology-receipt',p.state.receipt);
      }
      const box=await button.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(44);
    }
  }
});

test('因果信号与相位边界同步，反向回看只呈现历史变化',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const [kind,frames] of Object.entries(knowledgeChronologies)){
    await page.goto(publishedChapterHref('appserver',kind));
    const root=page.locator('[data-knowledge-phase="'+kind+'"]');
    await expect(root.locator('[data-phase-event]')).toHaveCount(frames.length);
    for(const i of [...frames.keys(),...frames.keys()].reverse()){
      await root.locator('[data-phase-seek="'+i+'"]').click();
      const change=chronologyChange(frames[i-1],frames[i]),shown=root.locator('[data-phase-frame]:visible');
      await expect(shown.locator('[data-chronology-change]')).toHaveAttribute('data-chronology-change',change.label);
      expect(await shown.locator('[data-chronology-signal]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-chronology-signal')))).toEqual(change.signals);
      expect(await shown.locator('[data-chronology-visual]').evaluate(svg=>svg.getAnimations({subtree:true}).length)).toBe(0);
    }
  }
});

test('空间焦域、独立材质引用及窄屏图面保持完整',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const width of [360,1440]){
    await page.setViewportSize({width,height:900});
    for(const [kind,frames] of Object.entries(knowledgeChronologies)){
      await page.goto(publishedChapterHref('appserver',kind));
      const root=page.locator('[data-knowledge-phase="'+kind+'"]');
      for(const i of frames.keys()){
        const frame=frames[i],change=chronologyChange(frames[i-1],frame),focus=chronologyFocus(frame,change);
        await root.locator('[data-phase-seek="'+i+'"]').click();
        const svg=root.locator('[data-phase-frame]:visible [data-chronology-visual]');
        await expect(svg.locator('[data-chronology-space]')).toHaveAttribute('data-chronology-space',frame.projection.kind);
        expect(await svg.locator('[data-chronology-focus]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-chronology-focus')))).toEqual(focus);
        const evidence=await svg.evaluate(node=>{
          const ids=[...node.querySelectorAll('defs [id]')].map(n=>n.id);
          const refs=[...node.querySelectorAll('[fill^="url(#"]')].map(n=>n.getAttribute('fill').slice(5,-1));
          const rect=node.getBoundingClientRect(),stage=node.closest('[data-knowledge-phase]').getBoundingClientRect();
          const architecture=node.querySelector('[data-chronology-space]');
          const decorative=[...architecture.querySelectorAll('path,ellipse,rect,circle')];
          return {unique:ids.every(id=>document.querySelectorAll('[id="'+id+'"]').length===1),valid:refs.every(id=>ids.includes(id)),inside:rect.left>=stage.left-1&&rect.right<=stage.right+1,geometry:[...node.querySelectorAll('[data-chronology-focus]')].every(n=>n.getBBox().width>0&&n.getBBox().height>0),
            passive:architecture.getAttribute('aria-hidden')==='true'&&getComputedStyle(architecture).pointerEvents==='none'&&!architecture.querySelector('[data-chronology-signal],[data-chronology-delivery],[data-chronology-effect],[data-chronology-ack],[data-chronology-receipt]'),
            bounded:decorative.every(shape=>{const b=shape.getBBox();return Number.isFinite(b.x+b.y+b.width+b.height)&&b.x>=0&&b.y>=0&&b.x+b.width<=360&&b.y+b.height<=174;})};
        });
        expect(evidence).toEqual({unique:true,valid:true,inside:true,geometry:true,passive:true,bounded:true});
      }
    }
  }
});
