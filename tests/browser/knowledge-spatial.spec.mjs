import {test,expect} from '@playwright/test';
import {knowledgeChronologies,chronologyChange,chronologyFocus} from '../../src/engine/knowledge-continuum.ts';
import {spatialNodes,spatialEvidenceIndices} from '../../src/engine/knowledge-spatial.ts';
import {publishedChapterHref} from '../../src/content/knowledge-publications.ts';

for(const width of [360,1440])test('空间选择独立于事实，当前证据随时间轴更新：'+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const [kind,frames] of Object.entries(knowledgeChronologies)){
    await page.goto(publishedChapterHref('appserver',kind));
    const root=page.locator('[data-knowledge-phase]'),slider=root.getByRole('slider');
    const panel=root.locator('[data-spatial-feedback]');
    const nodes=spatialNodes(frames[0],chronologyFocus(frames[0],chronologyChange(undefined,frames[0])));
    const controls=root.locator('[data-spatial-node]');
    await expect(controls).toHaveCount(nodes.length);
    for(const node of nodes){
      const button=root.getByRole('button',{name:node.label,exact:true});
      await button.scrollIntoViewIfNeeded();
      const rect=await button.boundingBox();
      expect(rect.width).toBeGreaterThanOrEqual(44);expect(rect.height).toBeGreaterThanOrEqual(44);
      // 每个中心点都应命中自身，避免窄屏相邻热区覆盖。
      expect(await button.evaluate(b=>{const r=b.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b;})).toBe(true);
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed','true');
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
      await expect(slider).toHaveValue(String(last));
      await root.locator('[data-phase-seek="0"]').click();
      await button.focus();await page.keyboard.press('Enter');
      await expect(button).toHaveAttribute('aria-pressed','true');
      await root.getByRole('button',{name:'清除观察选择'}).click();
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
      expect(await visible.evaluateAll(bs=>bs.map(b=>Number(b.dataset.spatialSeek)))).toEqual(expected);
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
