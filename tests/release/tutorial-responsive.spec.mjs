import {test,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
import {knowledgeNavigation} from '../../src/content/knowledge-navigation.ts';

// 320/390 CSS px：真实单选切换、证据宽度和连续阅读位置，独立于桌面发布审计。
for(const width of [320,390])test('教程窄屏阅读与原生条件切换 '+width,async({page},testInfo)=>{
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
      for(const radio of await radios.all()){
        await radio.check();
        await expect(radio).toBeChecked();
        const panel=scene.locator('[data-scene-case]:visible');
        await expect(panel).toHaveCount(1);
        const record=await panel.evaluate(el=>{
          const article=el.closest('[data-published-chapter]'),stage=el.closest('[data-living-scene]');
          const box=node=>node.getBoundingClientRect();
          const svg=el.querySelector('svg'),metric=el.querySelector('.engineering-metrics');
          const trail=article.querySelector('[data-chapter-trail]'),bounds=box(trail),index=box(trail.querySelector('a[href$="#knowledge-orbits"]'));
          const previous=trail.querySelector('[data-chapter-previous]'),next=trail.querySelector('[data-chapter-next]');
          const cards=[...metric.children].map(node=>({width:box(node).width,overflow:node.scrollWidth-node.clientWidth}));
          const controls=[...stage.querySelectorAll('label.action')].map(node=>({width:box(node).width,height:box(node).height}));
          return {chapter:article.dataset.publishedChapter,condition:el.dataset.sceneCase,
            pageOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
            panelOverflow:el.scrollWidth-el.clientWidth,stageOverflow:stage.scrollWidth-stage.clientWidth,
            canvasWidth:box(svg).width,cards,controls,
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
        expect.soft(record.canvasWidth,label+' 图面宽度').toBeGreaterThanOrEqual(width-64);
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
