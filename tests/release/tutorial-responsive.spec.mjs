import {test,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
import {knowledgeNavigation} from '../../src/content/knowledge-navigation.ts';

// 窄屏与桌面：真实单选切换，记录各切面相对于同章实验容器的稳定坐标。
for(const width of [320,390,1440])test('教程响应式阅读与原生条件切换 '+width,async({page},testInfo)=>{
  await page.setViewportSize({width,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  const evidence=[];
  for(const domain of knowledgeNavigation('appserver')){
    await page.goto(domain.href);
    for(const chapter of domain.chapters){
      const article=page.locator('#chapter-'+chapter.id),scene=article.locator('[data-living-scene]');
      const radios=scene.getByRole('radio');
      const trail=article.locator('[data-chapter-trail]');
      const links=trail.getByRole('link');
      let reference;
      for(const radio of [...await radios.all(),radios.first()]){
        await radio.check();
        await expect(radio).toBeChecked();
        const panel=scene.locator('[data-scene-case]:visible');
        await expect(panel).toHaveCount(1);
        const record=await panel.evaluate(el=>{
          const article=el.closest('[data-published-chapter]'),stage=el.closest('[data-living-scene]');
          const box=node=>node.getBoundingClientRect();
          const svg=el.querySelector('svg'),metric=el.querySelector('.engineering-metrics');
          const canvas=box(svg),view=svg.viewBox.baseVal,stageBox=box(stage);
          const relative=node=>{const b=box(node);return [b.left-stageBox.left,b.top-stageBox.top,b.width,b.height]};
          const continuity=[stageBox.height,...relative(svg),...relative(stage.querySelector(':scope>.engineering-notice')),...[...stage.querySelectorAll('label.action')].flatMap(relative)];
          const inactive=[...stage.querySelectorAll('[data-scene-case]')].filter(node=>node!==el);
          const hidden=inactive.every(node=>getComputedStyle(node).visibility==='hidden'&&node.getClientRects().length>0&&node.getAnimations({subtree:true}).length===0);
          const readingSurfaces=[stage.querySelector(':scope>header'),stage.querySelector(':scope>fieldset'),stage.querySelector(':scope>.engineering-notice'),el.querySelector('[data-tutorial-evidence]')];
          const alignment=Math.max(...readingSurfaces.map(node=>Math.abs(box(node).left-canvas.left)));
          const widths=Math.max(...readingSurfaces.map(node=>Math.abs(box(node).width-canvas.width)));
          const labels=[...svg.querySelectorAll('[data-reading-label]')].map(node=>{
            const b=node.getBBox(),ctm=node.getScreenCTM();
            return {size:parseFloat(getComputedStyle(node).fontSize),screenSize:parseFloat(getComputedStyle(node).fontSize)*Math.hypot(ctm.a,ctm.b),
              inside:b.x>=view.x-1&&b.y>=view.y-1&&b.x+b.width<=view.x+view.width+1&&b.y+b.height<=view.y+view.height+1};
          });
          const trail=article.querySelector('[data-chapter-trail]'),bounds=box(trail),index=box(trail.querySelector('a[href$="#knowledge-orbits"]'));
          const previous=trail.querySelector('[data-chapter-previous]'),next=trail.querySelector('[data-chapter-next]');
          const cards=[...metric.children].map(node=>({width:box(node).width,overflow:node.scrollWidth-node.clientWidth}));
          const controls=[...stage.querySelectorAll('label.action')].map(node=>({width:box(node).width,height:box(node).height}));
          return {chapter:article.dataset.publishedChapter,condition:el.dataset.sceneCase,
            pageOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
            panelOverflow:el.scrollWidth-el.clientWidth,stageOverflow:stage.scrollWidth-stage.clientWidth,
            canvasWidth:canvas.width,cards,controls,alignment,widths,labels,continuity,hidden,
            trailOverflow:trail.scrollWidth-trail.clientWidth,
            trailOrder:(!previous||box(previous).bottom<=index.top+1)&&(!next||box(next).bottom<=index.top+1),
            indexInset:Math.abs(index.left-bounds.left)+Math.abs(index.right-bounds.right),
            previousHalf:!previous||box(previous).right<=bounds.left+bounds.width/2+1,
            nextHalf:!next||box(next).left>=bounds.left+bounds.width/2-1};
        });
        const label=chapter.id+'/'+record.condition;
        expect.soft(record.pageOverflow,label+' 页面溢出').toBeLessThanOrEqual(1);
        expect.soft(record.panelOverflow,label+' 实验溢出').toBeLessThanOrEqual(1);
        expect.soft(record.stageOverflow,label+' 画布溢出').toBeLessThanOrEqual(1);
        expect.soft(record.canvasWidth,label+' 图面宽度').toBeGreaterThanOrEqual(Math.min(720,width-64));
        expect.soft(record.hidden,label+' 未选中切面保留尺寸但不可见且无动画').toBe(true);
        reference??=record.continuity;
        const drift=Math.max(...record.continuity.map((value,i)=>Math.abs(value-reference[i])));
        expect.soft(drift,label+' 图面、控件、边界与实验总高度偏差').toBeLessThanOrEqual(1);
        record.drift=drift;
        expect.soft(record.alignment,label+' 实验阅读参考线').toBeLessThanOrEqual(1);
        expect.soft(record.widths,label+' 实验阅读区域同宽').toBeLessThanOrEqual(1);
        for(const text of record.labels){
          expect.soft(text.size,label+' 外围说明字号').toBeGreaterThanOrEqual(12);
          expect.soft(text.inside,label+' 外围说明保持图面内').toBe(true);
        }
        for(const card of record.cards)expect.soft(card.overflow,label+' 证据卡溢出').toBeLessThanOrEqual(1);
        for(const control of record.controls)expect.soft(Math.min(control.width,control.height),label+' 触控目标').toBeGreaterThanOrEqual(44);
        expect.soft(record.trailOverflow,label+' 连续阅读溢出').toBeLessThanOrEqual(1);
        expect.soft(record.trailOrder,label+' 星图处于独立底行').toBe(true);
        expect.soft(record.indexInset,label+' 星图占满导航宽度').toBeLessThanOrEqual(1);
        expect.soft(record.previousHalf&&record.nextHalf,label+' 上下章固定左右').toBe(true);
        evidence.push(record);
      }
      for(const link of await links.all())await expect(link).toBeVisible();
    }
  }
  await writeFile(testInfo.outputPath('tutorial-responsive.json'),JSON.stringify({width,browser:testInfo.project.name,scenes:evidence},null,2));
});
