import { test, expect } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { siteRoutes } from '../../src/content/site-routes.ts';
import {knowledgeNavigation} from '../../src/content/knowledge-navigation.ts';
import {measureChapterLayout,layoutDifferences} from '../chapter-layout.mjs';

for (const width of [390, 1440]) {
  test('发布验收：全站结构、键盘、布局及实验室证据 ' + width, async ({ page, browser }, testInfo) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    const evidence = [], layouts = {}, layoutEvidence = [], tutorialEvidence=[];
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const [index, route] of siteRoutes.entries()) {
      const response = await page.goto(route);
      expect(response?.ok(), route).toBe(true);
      await expect(page.locator('main h1'), route).toHaveCount(1);
      await expect(page.locator('main h1'), route).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const checks = await page.evaluate(() => {
        const ids = [...document.querySelectorAll('[id]')].map(node => node.id);
        const controls = [...document.querySelectorAll('input:not([type="hidden"]), select, textarea')];
        const visible = controls.filter(node => node.getClientRects().length > 0);
        const unlabeled = visible.filter(node => !node.labels?.length && !node.getAttribute('aria-label') && !node.getAttribute('aria-labelledby')).map(node => node.id || node.tagName);
        const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
        // 每个标识局部验证 SVG 引用闭包：避免删除被引用渐变，也拒绝无用定义。
        const materialErrors=[];
        let materialCount=0;
        for(const svg of document.querySelectorAll('svg.brand-symbol')){
          const defs=new Set([...svg.querySelectorAll('defs [id]')].map(el=>el.id));
          const refs=new Set([...svg.querySelectorAll('[fill],[stroke]')].flatMap(el=>['fill','stroke'].map(attr=>el.getAttribute(attr)).filter(Boolean).map(value=>value.match(/^url\(#([^)]*)\)$/)?.[1]).filter(Boolean)));
          for(const id of refs)if(!defs.has(id))materialErrors.push('缺少 '+id);
          for(const id of defs)if(!refs.has(id))materialErrors.push('未使用 '+id);
          materialCount+=defs.size;
        }
        const nav = performance.getEntriesByType('navigation')[0];
        const entries = performance.getEntriesByType('resource');
        return {
          duplicates, unlabeled,materialErrors,materialCount,
          overflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth,
          navigationMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
          transferBytes: nav?.transferSize ?? null,
          resourceCount: entries.length,
        };
      });
      expect(checks.duplicates, route + ' 重复 ID').toEqual([]);
      expect(checks.materialErrors,route+' SVG 材质引用').toEqual([]);
      expect(checks.unlabeled, route + ' 表单缺少标签').toEqual([]);
      expect(checks.overflow, route + ' 横向溢出').toBeLessThanOrEqual(1);
      const prelude=page.locator('[data-chapter-prelude]');
      if(await prelude.count()===1){
        const mode=await prelude.getAttribute('data-chapter-scale');
        const metal=prelude.locator('.scale-mark linearGradient[id$="-metal"] stop').last();
        await expect(metal).toHaveAttribute('stop-color',mode==='microcosm'?'#29425a':'#233245');
        const glass=prelude.locator('.scale-mark linearGradient[id$="-glass"] stop[offset=".64"]');
        await expect(glass).toHaveAttribute('stop-opacity',mode==='microcosm'?'.28':'.16');
        if(mode==='microcosm'){
          const notice=page.locator('.knowledge-world>.notice');
          const paper=await prelude.locator('.scale-portal').evaluate(el=>getComputedStyle(el).backgroundColor);
          await expect(notice).toHaveCSS('background-color',paper);
          await expect(page.locator('.knowledge-index a').first()).toHaveCSS('background-color',paper);
        }
        const geometry=await prelude.evaluate(measureChapterLayout);
        if(!layouts[mode])layouts[mode]=geometry;
        const differences=layoutDifferences(layouts[mode],geometry);
        const crossScale=mode==='microcosm'&&layouts.macrocosm?layoutDifferences(
          Object.fromEntries(['.scale-mark','.scale-portal a.action'].map(key=>[key,layouts.macrocosm[key]])),
          Object.fromEntries(['.scale-mark','.scale-portal a.action'].map(key=>[key,geometry[key]]))
        ):[];
        layoutEvidence.push({route,mode,geometry,differences,crossScale});
        expect.soft(crossScale,route+' 双尺度门户偏差').toEqual([]);
        // 软断言保留所有世界的完整测量，即使其中某个世界发生偏移。
        expect.soft(differences,route+' 布局坐标偏差').toEqual([]);
      }
      if(route.includes('/knowledge/')){
        const tutorial=page.locator('[data-tutorial]');
        await expect(tutorial).toHaveCount(1);
        const chapters=tutorial.locator('[data-published-chapter]');
        const [, ,world, ,domain]=route.split('/');
        const expected=knowledgeNavigation(world).find(d=>d.id===domain);
        expect(expected,route+' 已发布领域').toBeDefined();
        await expect(chapters).toHaveCount(expected.chapters.length);
        expect(await chapters.evaluateAll(nodes=>nodes.map(n=>n.dataset.publishedChapter))).toEqual(expected.chapters.map(c=>c.id));
        const readings=await tutorial.evaluate(root=>{
          // 验证可见首行，不把页眉用于避让导航的空白内边距误判为内容重叠。
          const pageHead=root.querySelector('.page-head>.eyebrow').getBoundingClientRect();
          const nav=document.querySelector('header.nav').getBoundingClientRect();
          const directory=root.querySelector('nav[aria-label="领域知识章节"]').getBoundingClientRect();
          return [...root.querySelectorAll('[data-published-chapter]')].map(article=>{
            const intro=article.querySelector('[data-tutorial-intro]');
            const h2=intro.querySelector('h2'),question=intro.querySelector('.lead'),principle=intro.querySelector('.prose');
            const stage=article.querySelector('[data-living-scene]');
            const cases=[...stage.querySelectorAll('[data-scene-case]')];
            const shown=cases.filter(el=>el.getClientRects().length>0&&getComputedStyle(el).visibility==='visible');
            const controls=[...stage.querySelectorAll('label.action')];
            const selected=controls.filter(el=>el.querySelector('input').checked);
            const canvas=shown[0]?.querySelector('svg');
            const stageRect=stage.getBoundingClientRect();
            const canvasRect=canvas?.getBoundingClientRect();
            const result=shown[0]?.querySelector('[data-tutorial-evidence]');
            const outcome=result?.querySelector('[data-evidence-result]');
            const explanation=result?.querySelector('[data-evidence-explanation]');
            const metrics=result?.querySelector('.engineering-metrics');
            const validCases=cases.filter(el=>{
              const blocks=el.querySelectorAll('[data-tutorial-evidence]');
              return blocks.length===1&&blocks[0].querySelector('[data-evidence-result]')?.textContent.trim()&&
                blocks[0].querySelector('[data-evidence-explanation]')?.textContent.trim()&&
                blocks[0].querySelectorAll(':scope > [data-evidence-metrics]').length===1&&
                blocks[0].querySelectorAll('dt').length===3&&blocks[0].querySelectorAll('dd').length===3;
            }).length;
            const box=el=>el.getBoundingClientRect();
            const size=el=>parseFloat(getComputedStyle(el).fontSize);
            return {id:article.dataset.publishedChapter,chapterSize:size(h2),questionSize:size(question),principleSize:size(principle),
              headingSize:size(root.querySelector('h1')),measure:box(principle).width,stageWidth:box(stage).width,
              order:box(h2).bottom<=box(question).top&&box(question).bottom<=box(principle).top&&box(principle).bottom<=box(stage).top,
              inset:Math.abs(box(intro).left-box(stage).left),navOverlap:nav.bottom-pageHead.top,
              directoryGap:box(root.querySelector('[data-tutorial-intro]')).top-directory.bottom,
              canvas:{visible:shown.length,selected:selected.length,width:canvasRect?.width??0,
                center:canvasRect?Math.abs(canvasRect.left+canvasRect.width/2-stageRect.left-stageRect.width/2):null,
                minControl:Math.min(...controls.map(el=>box(el).height)),controls:controls.length},
              evidence:{cases:cases.length,validCases,
                order:!!(outcome&&explanation&&metrics&&canvasRect&&canvasRect.bottom<=box(result).top+1&&
                  box(outcome).bottom<=box(explanation).top+1&&box(explanation).bottom<=box(metrics).top+1),
                hierarchy:!!(outcome&&explanation&&size(outcome)>size(explanation)),
                overflow:result?result.scrollWidth-result.clientWidth:null}};
          });
        });
        for(const item of readings){
          const label=route+item.id;
          expect.soft(item.headingSize,label+' 领域标题层级').toBeGreaterThan(item.chapterSize);
          expect.soft(item.chapterSize,label+' 章节标题层级').toBeGreaterThan(item.questionSize);
          expect.soft(item.questionSize,label+' 问题与原理层级').toBeGreaterThan(item.principleSize);
          expect.soft(item.measure,label+' 正文阅读宽度').toBeLessThanOrEqual(720);
          expect.soft(item.order,label+' 图文阅读顺序').toBe(true);
          expect.soft(item.inset,label+' 图文左侧对齐').toBeLessThanOrEqual(1);
          expect.soft(item.navOverlap,label+' 页眉重叠').toBeLessThanOrEqual(1);
          expect.soft(item.canvas.visible,label+' 唯一实验切面').toBe(1);
          expect.soft(item.canvas.selected,label+' 唯一选中条件').toBe(1);
          expect.soft(item.canvas.width,label+' 图面最大宽度').toBeLessThanOrEqual(720);
          expect.soft(item.canvas.width,label+' 图面占据可用宽度').toBeGreaterThanOrEqual(Math.min(720,item.stageWidth-44));
          expect.soft(item.canvas.center,label+' 图面居中').toBeLessThanOrEqual(1);
          expect.soft(item.canvas.minControl,label+' 实验操作触控尺寸').toBeGreaterThanOrEqual(44);
          expect.soft(item.evidence.validCases,label+' 所有实验切面的完整证据结构').toBe(item.evidence.cases);
          expect.soft(item.evidence.order,label+' 图面、结论、说明与指标阅读顺序').toBe(true);
          expect.soft(item.evidence.hierarchy,label+' 实验结论字号层级').toBe(true);
          expect.soft(item.evidence.overflow,label+' 证据区横向溢出').toBeLessThanOrEqual(1);
        }
        tutorialEvidence.push({route,readings});
      }
      const skip = page.getByRole('link', { name: '跳至正文' });
      await skip.focus();
      await expect(skip).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/#main$/);
      await expect(page.locator('main')).toBeFocused();
      evidence.push({ route, viewport: width, ...checks });
      if (testInfo.project.name === 'Chromium') {
        // 收集实际页面和场景画面，供人工验收；截图成功并非视觉质量自动通过。
        const name = String(index).padStart(2, '0') + '-' + route.split('/').filter(Boolean).join('-');
        await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); window.scrollTo(0, 0); });
        await page.screenshot({ path: testInfo.outputPath(name + '-page.png'), animations: 'disabled' });
        // 首页六章必须各自保存完整大画幅，而非仅首页首屏或局部矢量截图。
        if(route==='/'){
          for(const chapter of await page.locator('[data-voyage-chapter]').all()){
            const slug=await chapter.getAttribute('data-voyage-chapter');
            await chapter.locator('[data-voyage-visual]').screenshot({path:testInfo.outputPath('voyage-'+slug+'.png'),animations:'disabled'});
          }
        }
        if(route==='/microcosm/appserver/')await page.locator('[data-knowledge-orbits]').screenshot({path:testInfo.outputPath('appserver-knowledge-orbits.png'),animations:'disabled'});
        if(route.includes('/knowledge/')){
          for(const lab of await page.locator('[data-living-scene]').all()){
            const kind=await lab.getAttribute('data-living-scene');
            await lab.locator('[data-scene-case]:visible svg').screenshot({path:testInfo.outputPath('knowledge-'+kind+'.png'),animations:'disabled'});
            await lab.screenshot({path:testInfo.outputPath('tutorial-'+kind+'.png'),animations:'disabled'});
            // 完整章节档案包含标题、实验、扩展证据及语义导航；与局部实验截图分离。
            await lab.locator('xpath=ancestor::article[@data-published-chapter]').screenshot({path:testInfo.outputPath('editorial-'+kind+'.png'),animations:'disabled'});
          }
        }
        // 首屏之外的真实正文：宏观叙事与微观知识建筑各自归档。
        const mark=page.locator('.scale-mark');
        if(await mark.count()===1)await mark.screenshot({path:testInfo.outputPath(name+'-optical.png'),animations:'disabled'});
        const reading=page.locator('.chapter-essay,.knowledge-world');
        if(await reading.count()===1){
          await reading.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
          await page.screenshot({path:testInfo.outputPath(name+'-reading.png'),animations:'disabled'});
          const index=reading.getByRole('navigation',{name:'知识章节'});
          if(await index.count()===1)await index.screenshot({path:testInfo.outputPath(name+'-index.png'),animations:'disabled'});
        }
        const scene = page.locator('.narrative-stages details[open] svg').first();
        if (await scene.count()) await scene.screenshot({ path: testInfo.outputPath(name + '-scene.png'), animations: 'disabled' });
      }
    }
    await writeFile(testInfo.outputPath('tutorial-layout.json'),JSON.stringify({browser:testInfo.project.name,width,domains:tutorialEvidence},null,2));
    await writeFile(testInfo.outputPath('chapter-layout.json'),JSON.stringify({browser:testInfo.project.name,width,worlds:layoutEvidence},null,2));
    expect(errors).toEqual([]);
    await writeFile(testInfo.outputPath('navigation-metrics.json'), JSON.stringify({
      browser: testInfo.project.name, version: browser.version(), mode: 'reduced motion / laboratory',
      viewport: width, pages: evidence,
    }, null, 2));
  });
}

test.describe('无脚本发布降级', () => {
  test.use({ javaScriptEnabled: false });
  test('六章及星图、文档导航保留可访问正文', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of siteRoutes) {
      await page.goto(route);
      await expect(page.locator('main h1'), route).toBeVisible();
      if (route.startsWith('/macrocosm/') && route !== '/macrocosm/') {
        await expect(page.locator('.narrative-stages details[open] svg')).toBeVisible();
      }
      if (route.includes('/knowledge/')) {
        await expect(page.getByRole('navigation',{name:'领域知识章节'})).toBeVisible();
        await expect(page.locator('[data-published-chapter]').first()).toBeVisible();
      }else if (route.startsWith('/microcosm/') && route !== '/microcosm/') {
        await expect(page.getByRole('navigation', { name: '技术目录' })).toBeVisible();
      }
    }
  });
});
