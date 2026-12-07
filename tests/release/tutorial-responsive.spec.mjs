import {test,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
import {getPlanChapter} from '../../src/content/knowledge-plan.ts';
import {knowledgeNavigation,knowledgeConnections} from '../../src/content/knowledge-navigation.ts';
import {publishedChapters} from '../../src/content/knowledge-publications.ts';
import {aetherCases} from '../../src/engine/aether-experiments.ts';
import {aetherSemantic} from '../../src/engine/aether-semantics.ts';
import {fabricCases} from '../../src/engine/fabric-experiments.ts';
import {genesisScenes} from '../../src/engine/genesis-order.ts';
import {authorityTrials} from '../../src/engine/authority-trials.ts';
import {persistenceTrials} from '../../src/engine/persistence-causality.ts';
import {eternityTrials} from '../../src/engine/continuum-eternity.ts';

// 从模型独立计算期望，不由渲染页面反推结论。
function expectedEvidence(world,kind,id){
  if(world==='appserver'&&Object.hasOwn(genesisScenes,kind)){
    const c=genesisScenes[kind][Number(id)],s=c.state,queue=s.queue.join(' → ')||'空',gate=s.gate??'空闲';
    return {outcome:c.outcome,explanation:c.explanation,labels:['持久轮次','执行门','待执行队列'],values:[String(s.turns.length),gate,queue],accessible:c.title+'；'+c.outcome+'；执行门 '+gate+'；队列 '+(s.queue.join('、')||'空')+'；观察 '+(s.connected?'连接':'断开')};
  }
  const cases=world==='fabric'?fabricCases(kind):world==='aether'?aetherCases(kind):authorityTrials[kind]??persistenceTrials[kind]??eternityTrials[kind];
  if(!cases)throw new Error('未注册实验：'+world+'/'+kind);
  const c=cases.find(t=>t.id===id);
  if(!c)throw new Error('未注册实验条件：'+world+'/'+kind+'/'+id);
  return {outcome:c.result,explanation:c.note,labels:[...c.labels],values:[...c.values],accessible:c.result+'；'+c.labels.map((label,i)=>label+' '+c.values[i]).join('；')+(c.detail?'；'+c.detail.join(' '):'')};
}

// 窄屏与桌面：真实单选切换，记录各切面相对于同章实验容器的稳定坐标。
for(const world of ['appserver','fabric','aether'])for(const width of [320,390,1440])test((world==='fabric'?'Fabric ':world==='aether'?'Aether ':'')+'教程响应式阅读与原生条件切换 '+width,async({page},testInfo)=>{
  await page.setViewportSize({width,height:844});
  // 桌面检查真实动效，窄屏保留减少动效验收；隐藏切面在两种模式下均不得播放。
  const reducedMotion=width===1440?'no-preference':'reduce';
  await page.emulateMedia({reducedMotion});
  const evidence=[],editorialEvidence=[],interactionEvidence=[];
  for(const domain of knowledgeNavigation(world)){
    await page.goto(domain.href);
    for(const chapter of domain.chapters){
      const article=page.locator('#chapter-'+chapter.id),scene=article.locator('[data-living-scene]');
      const publication=publishedChapters(world).find(c=>c.id===chapter.id);
      await expect(article).toHaveAttribute('aria-labelledby','title-'+chapter.id);
      await expect(article.locator(':scope > header h2')).toHaveText(chapter.title);
      const editorial=await article.evaluate(el=>{
        const rect=node=>node.getBoundingClientRect(),outer=rect(el);
        const blocks=['[data-tutorial-intro]','[data-living-scene]','[data-chapter-connections]','[data-chapter-trail]'].map(selector=>rect(el.querySelector(selector)));
        const center=outer.left+outer.width/2;
        return {width:outer.width,outerInset:Math.abs(blocks[0].left-blocks[1].left),center:Math.abs(center-document.documentElement.clientWidth/2),alignment:Math.max(...blocks.map(b=>Math.abs(b.left+b.width/2-center))),order:blocks.every((b,i)=>i===0||blocks[i-1].bottom<=b.top+1)};
      });
      expect(editorial.width).toBeLessThanOrEqual(762);
      expect(editorial.center).toBeLessThanOrEqual(1);
      expect(editorial.alignment).toBeLessThanOrEqual(1);
      expect(editorial.outerInset).toBeLessThanOrEqual(1);
      editorialEvidence.push({chapter:chapter.id,...editorial});
      expect(editorial.order).toBe(true);
      const seed=getPlanChapter([world,chapter.id]).seed;
      const extension=article.locator('[data-chapter-extension]');
      await expect(extension).toHaveCount(seed?1:0);
      if(seed)await expect(extension).toHaveAttribute('href','/microcosm/'+world+'/#knowledge-'+seed);
      await expect(scene.locator('[data-experiment-guide]')).toHaveText(publication.observation+' 各条件独立，不延续上一切面。');
      await expect(scene.locator('[data-evidence-guide]')).toHaveText('读数规则：'+publication.readout);
      await expect(scene.locator('[data-evidence-guide]')).toBeVisible();
      const radios=scene.getByRole('radio');
      await expect(scene.locator('fieldset')).toHaveAttribute('aria-describedby','guide-'+chapter.id);
      for(const radio of await radios.all()){
        const value=await radio.getAttribute('value'),id='evidence-'+chapter.id+'-'+value;
        await expect(radio).toHaveAttribute('aria-controls',id);
        await expect(scene.locator('[id="'+id+'"]')).toHaveCount(1);
      }
      const trail=article.locator('[data-chapter-trail]');
      const links=trail.getByRole('link');
      const connections=article.locator('[data-chapter-connections]');
      const related=knowledgeConnections(world,chapter.id);
      await expect(connections.getByRole('link')).toHaveCount(2);
      for(const link of related){
        const anchor=connections.locator('[data-connection="'+link.id+'"]');
        await expect(anchor).toHaveAttribute('href',link.href);
        await expect(anchor).toHaveText(link.direction+' · '+link.title+' ↗'+link.reason);
        await expect(anchor).toBeVisible();
        expect(await anchor.evaluate(node=>node.scrollWidth-node.clientWidth)).toBeLessThanOrEqual(1);
      }
      let reference;
      for(const radio of [...await radios.all(),radios.first()]){
        await radio.check();
        await expect(radio).toBeChecked();
        const panel=scene.locator('[data-scene-case]:visible');
        await expect(panel).toHaveCount(1);
        const record=await panel.evaluate(el=>{
          const article=el.closest('[data-published-chapter]'),stage=el.closest('[data-living-scene]');
          const box=node=>node.getBoundingClientRect();
          const svg=el.querySelector('svg'),metric=el.querySelector('[data-evidence-metrics]');
          const canvas=box(svg),view=svg.viewBox.baseVal,stageBox=box(stage);
          const relative=node=>{const b=box(node);return [b.left-stageBox.left,b.top-stageBox.top,b.width,b.height]};
          const evidenceRows=el.hasAttribute('data-fabric-continuity')?[...el.querySelectorAll('[data-tutorial-evidence], [data-tutorial-evidence]>p, [data-evidence-metrics], [data-evidence-metrics]>div')].flatMap(relative):[];
          const continuity=[stageBox.height,...relative(svg),...relative(stage.querySelector(':scope>.engineering-notice')),...[...stage.querySelectorAll('label.action')].flatMap(relative),...evidenceRows];
          const inactive=[...stage.querySelectorAll('[data-scene-case]')].filter(node=>node!==el);
          const hidden=inactive.every(node=>getComputedStyle(node).visibility==='hidden'&&node.getClientRects().length>0&&node.getAnimations({subtree:true}).length===0);
          const history=[...svg.querySelectorAll('[data-motion-kind="history"]')].every(node=>getComputedStyle(node).animationName==='none');
          const motions=[...svg.querySelectorAll('*')].map(node=>getComputedStyle(node)).filter(style=>style.animationName!=='none').map(style=>({name:style.animationName,duration:style.animationDuration,iterations:style.animationIterationCount}));
          const focus=[...svg.querySelectorAll('[data-knowledge-focus]')].map(node=>{
            const b=box(node);
            return {target:node.dataset.knowledgeFocus,warning:node.dataset.focusWarning,
              inside:b.left>=canvas.left-1&&b.top>=canvas.top-1&&b.right<=canvas.right+1&&b.bottom<=canvas.bottom+1,
              decorative:node.getAttribute('aria-hidden')==='true'&&getComputedStyle(node).pointerEvents==='none'};
          });
          const readingSurfaces=[stage.querySelector(':scope>header'),stage.querySelector(':scope>fieldset'),stage.querySelector(':scope>.engineering-notice'),el.querySelector('[data-tutorial-evidence]')];
          const alignment=Math.max(...readingSurfaces.map(node=>Math.abs(box(node).left-canvas.left)));
          const widths=Math.max(...readingSurfaces.map(node=>Math.abs(box(node).width-canvas.width)));
          const readingFont=parseFloat(getComputedStyle(el.querySelector('[data-evidence-explanation]')).fontSize);
          const boundaryFont=parseFloat(getComputedStyle(stage.querySelector(':scope>.engineering-notice')).fontSize);
          const guide=stage.querySelector('[data-evidence-guide]'),guideBox=box(guide),metricBox=box(metric);
          const guideAfter=guideBox.top>=metricBox.bottom-1&&guide.scrollWidth-guide.clientWidth<=1;
          const labelNodes=[...svg.querySelectorAll('[data-reading-label]')];
          const labelRects=labelNodes.map(box);
          const aetherFocus=[...svg.querySelectorAll('[data-aether-focus]')].map(node=>{const b=node.getBBox(),index=Number(node.dataset.aetherFocus),x=66+114*index;return {index,mode:node.dataset.focusMode,inside:b.x>=x-52&&b.x+b.width<=x+52&&b.y>=32&&b.y+b.height<=194,decorative:node.getAttribute('aria-hidden')==='true'&&getComputedStyle(node).pointerEvents==='none'};});
          const descriptionId=svg.getAttribute('aria-describedby'),focusDescription=descriptionId?document.getElementById(descriptionId):null;
          const aetherDescription=focusDescription&&svg.contains(focusDescription)?focusDescription.textContent:null;
          const aetherColumns=[...svg.querySelectorAll('[data-aether-node]')].map(node=>{
            const index=Number(node.dataset.aetherNode),x=66+114*index;
            return [...node.querySelectorAll('[data-reading-label]')].every(label=>{const b=label.getBBox();return b.x>=x-52-1&&b.x+b.width<=x+52+1&&b.y>=32-1&&b.y+b.height<=194+1;});
          });
          const labelOverlap=labelRects.some((a,i)=>labelRects.slice(i+1).some(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1));
          const labels=labelNodes.map(node=>{
            const b=node.getBBox(),ctm=node.getScreenCTM();
            return {text:node.textContent,box:{x:b.x,y:b.y,width:b.width,height:b.height},size:parseFloat(getComputedStyle(node).fontSize),screenSize:parseFloat(getComputedStyle(node).fontSize)*Math.hypot(ctm.a,ctm.b),
              inside:b.x>=view.x-1&&b.y>=view.y-1&&b.x+b.width<=view.x+view.width+1&&b.y+b.height<=view.y+view.height+1};
          });
          const trail=article.querySelector('[data-chapter-trail]'),bounds=box(trail),index=box(trail.querySelector('a[href$="#knowledge-orbits"],a[href$="#knowledge-plan"]'));
          const previous=trail.querySelector('[data-chapter-previous]'),next=trail.querySelector('[data-chapter-next]');
          const cards=[...metric.children].map(node=>({width:box(node).width,overflow:node.scrollWidth-node.clientWidth}));
          const controls=[...stage.querySelectorAll('label.action')].map(node=>({width:box(node).width,height:box(node).height}));
          const actualEvidence={outcome:el.querySelector('[data-evidence-result]').textContent.trim(),explanation:el.querySelector('[data-evidence-explanation]').textContent.trim(),
            labels:[...metric.querySelectorAll('dt')].map(n=>n.textContent.trim()),values:[...metric.querySelectorAll('dd')].map(n=>n.textContent.trim()),accessible:svg.getAttribute('aria-label')};
          return {chapter:article.dataset.publishedChapter,condition:el.dataset.sceneCase,actualEvidence,
            pageOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
            panelOverflow:el.scrollWidth-el.clientWidth,stageOverflow:stage.scrollWidth-stage.clientWidth,
            canvasWidth:canvas.width,cards,controls,alignment,widths,labels,aetherColumns,aetherFocus,aetherDescription,continuity,hidden,history,motions,focus,readingFont,boundaryFont,labelOverlap,guideAfter,
            trailOverflow:trail.scrollWidth-trail.clientWidth,
            trailOrder:(!previous||box(previous).bottom<=index.top+1)&&(!next||box(next).bottom<=index.top+1),
            indexInset:Math.abs(index.left-bounds.left)+Math.abs(index.right-bounds.right),
            previousHalf:!previous||box(previous).right<=bounds.left+bounds.width/2+1,
            nextHalf:!next||box(next).left>=bounds.left+bounds.width/2-1};
        });
        const label=chapter.id+'/'+record.condition;
        expect.soft(record.actualEvidence,label+' 完整模型证据与无障碍图形描述').toEqual(expectedEvidence(world,chapter.id,record.condition));
        expect.soft(record.pageOverflow,label+' 页面溢出').toBeLessThanOrEqual(1);
        expect.soft(record.panelOverflow,label+' 实验溢出').toBeLessThanOrEqual(1);
        expect.soft(record.stageOverflow,label+' 画布溢出').toBeLessThanOrEqual(1);
        expect.soft(record.canvasWidth,label+' 图面宽度').toBeGreaterThanOrEqual(Math.min(720,width-64));
        expect.soft(record.hidden,label+' 未选中切面保留尺寸但不可见且无动画').toBe(true);
        expect.soft(record.history,label+' 历史事实不重播').toBe(true);
        if(reducedMotion==='reduce')expect.soft(record.motions,label+' 减少动效无动画').toEqual([]);
        for(const motion of record.motions){
          expect.soft(motion.iterations,label+' 单次有限教学信号').toBe('1');
          expect.soft(parseFloat(motion.duration),label+' 教学信号时长上限（秒）').toBeLessThanOrEqual(.36);
        }
        const focused=['cas','intent-identity','effect-ledger'].includes(chapter.id);
        expect.soft(record.focus.length,label+' 唯一语义焦点').toBe(focused?1:0);
        for(const focus of record.focus)expect.soft(focus.inside&&focus.decorative,label+' 焦点框边界与非交互契约').toBe(true);
        reference??=record.continuity;
        const drift=Math.max(...record.continuity.map((value,i)=>Math.abs(value-reference[i])));
        expect.soft(drift,label+' 图面、控件、边界、证据行与实验总高度偏差').toBeLessThanOrEqual(1);
        record.drift=drift;
        expect.soft(record.alignment,label+' 实验阅读参考线').toBeLessThanOrEqual(1);
        expect.soft(record.widths,label+' 实验阅读区域同宽').toBeLessThanOrEqual(1);
        expect.soft(record.readingFont,label+' HTML 证据正文字号').toBeGreaterThanOrEqual(16);
        expect.soft(record.boundaryFont,label+' 实验边界说明字号').toBeGreaterThanOrEqual(14);
        expect.soft(record.guideAfter,label+' 读数规则位于指标之后且无溢出').toBe(true);
        expect.soft(record.labelOverlap,label+' 同组外围说明不重叠').toBe(false);
        if(world==='aether'){expect.soft(record.labels.length,label+' 六项图面文字与底部边界').toBe(7);expect.soft(record.aetherColumns,label+' 三列文字不越界').toEqual([true,true,true]);const semantic=aetherSemantic(chapter.id,record.condition);expect.soft(record.aetherFocus,label+' 独立语义焦点').toEqual([{index:semantic.focus,mode:semantic.mode,inside:true,decorative:true}]);const trial=aetherCases(chapter.id).find(t=>t.id===record.condition);expect.soft(record.aetherDescription,label+' 辅助技术焦点说明').toBe(semantic.label+'焦点：'+trial.labels[semantic.focus]+'，'+trial.values[semantic.focus]+'。独立合成条件，非实时设备。');}
        for(const text of record.labels){
          expect.soft(text.size,label+' 外围说明字号').toBeGreaterThanOrEqual(14);
          expect.soft(text.screenSize,label+' 实际投影字号').toBeGreaterThanOrEqual(10);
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
      // 全部相邻条件必须通过原生方向键双向可达。首尾回绕由浏览器原生策略决定，
      // WebKit 可停留在边界；无论是否回绕，焦点、选中态及证据区必须一致。
      const count=await radios.count(),first=radios.first(),last=radios.last();
      async function selectedAt(index){
        const radio=radios.nth(index);
        await expect(radio).toBeChecked();
        await expect(radio).toBeFocused();
        await expect(scene.locator('[data-scene-case]:visible')).toHaveAttribute('id',await radio.getAttribute('aria-controls'));
      }
      await first.focus();
      await selectedAt(0);
      for(let index=1;index<count;index++){
        await page.keyboard.press('ArrowRight');
        await selectedAt(index);
      }
      await page.keyboard.press('ArrowRight');
      const forwardWrap=await first.isChecked();
      if(testInfo.project.name!=='WebKit')expect(forwardWrap).toBe(true);
      await selectedAt(forwardWrap?0:count-1);
      // 在首尾回绕或停留之后，用原生空格键重新定位末项，完整验证反向路径。
      await last.focus();
      await page.keyboard.press('Space');
      await selectedAt(count-1);
      for(let index=count-2;index>=0;index--){
        await page.keyboard.press('ArrowLeft');
        await selectedAt(index);
      }
      await page.keyboard.press('ArrowLeft');
      const reverseWrap=await last.isChecked();
      if(testInfo.project.name!=='WebKit')expect(reverseWrap).toBe(true);
      await selectedAt(reverseWrap?count-1:0);
      await first.focus();
      await page.keyboard.press('Space');
      await selectedAt(0);
      const selectedId=await first.getAttribute('aria-controls');
      // role 查询默认排除隐藏内容；所有条件有图形，但仅当前条件进入可访问树。
      await expect(scene.getByRole('img')).toHaveCount(1);
      await expect(scene.getByRole('img',{includeHidden:true})).toHaveCount(count);
      interactionEvidence.push({chapter:chapter.id,conditions:count,adjacentTransitions:2*(count-1),forwardWrap,reverseWrap,focused:true,accessibleImages:1,selectedId});
      for(const link of await links.all())await expect(link).toBeVisible();
    }
  }
  await writeFile(testInfo.outputPath('tutorial-responsive.json'),JSON.stringify({world,width,browser:testInfo.project.name,reducedMotion,chapters:editorialEvidence,interactions:interactionEvidence,scenes:evidence},null,2));
});
