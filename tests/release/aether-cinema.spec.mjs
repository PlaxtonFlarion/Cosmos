import {test,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
import {aetherChronologies,aetherFilm} from '../../src/engine/aether-continuum.ts';
import {publishedChapterHref} from '../../src/content/knowledge-publications.ts';
for(const width of [320,390,1440])test('Aether 连续影片跨引擎与真实截图 '+width,async({page},testInfo)=>{
 await page.setViewportSize({width,height:900});const manifest=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const [kind,frames] of Object.entries(aetherChronologies)){
  await page.emulateMedia({reducedMotion:'no-preference'});await page.goto(publishedChapterHref('aether',kind));
  const root=page.locator('[data-knowledge-phase="'+kind+'"]'),slider=root.getByRole('slider'),play=root.locator('#phase-play'),shown=root.locator('[data-phase-frame]:visible'),svg=shown.locator('[data-aether-film-visual]');
  await expect(slider).toBeVisible();await expect(play).toBeEnabled();
  expect(JSON.parse(await root.locator('#phase-frames').getAttribute('data-director'))).toEqual(aetherFilm(kind).cues);
  await play.scrollIntoViewIfNeeded();await play.click();await expect(play).toHaveText('暂停');await expect.poll(async()=>Number(await slider.inputValue()),{timeout:10000}).toBeGreaterThan(0);await play.click();await expect(play).toHaveText('播放');
  const positions=frames.slice(1).flatMap((_,i)=>[i+.99,i+1]);
  const samples=await slider.evaluate((input,values)=>values.map(value=>{
   input.value=String(value);input.dispatchEvent(new Event('input',{bubbles:true}));const root=input.closest('[data-knowledge-phase]'),shown=[...root.querySelectorAll('[data-phase-frame]')].filter(n=>!n.hidden);
   return {phase:Number(input.value),count:shown.length,id:shown[0]?.dataset.phaseFrame,facts:shown[0]?.querySelector('[data-phase-facts]')?.textContent,camera:['--camera-x','--camera-y','--camera-scale','--camera-light'].map(k=>root.style.getPropertyValue(k))};
  }),[...positions,...positions.slice().reverse()]);
  expect(samples.slice(0,positions.length)).toEqual(samples.slice(positions.length).reverse());
  for(const s of samples){expect(s.count).toBe(1);expect(s.id).toBe(frames[Math.floor(s.phase)].id);expect(s.facts).toBe(frames[Math.floor(s.phase)].facts);}
  await page.emulateMedia({reducedMotion:'reduce'});await expect(slider).toHaveAttribute('step','1');await expect(play).toBeDisabled();
  let baseline;
  for(const [i,f] of frames.entries()){
   await root.locator('[data-phase-seek="'+i+'"]').click();await expect(shown).toHaveCount(1);await expect(shown.locator('[data-phase-facts]')).toHaveText(f.facts);
   await expect(svg).toHaveAttribute('aria-label',f.title+'；'+f.facts);
   expect(await svg.locator('[data-film-evidence]').allTextContents()).toEqual(f.nodes.map(n=>n.evidence));
   expect(await svg.locator('[data-aether-film-focus]').evaluateAll(n=>n.map(e=>e.dataset.aetherFilmFocus))).toEqual(f.nodes.filter(n=>n.historicalFocus).map(n=>n.id));
   const geometry=await svg.evaluate(e=>{const box=e.getBoundingClientRect(),stage=e.closest('[data-knowledge-phase]').getBoundingClientRect(),view=e.viewBox.baseVal;return {inside:box.left>=stage.left-1&&box.right<=stage.right+1,labels:[...e.querySelectorAll('text')].every(n=>{const b=n.getBBox();return b.x>=view.x&&b.y>=view.y&&b.x+b.width<=view.width&&b.y+b.height<=view.height+1;}),overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth};});
   expect(geometry.inside&&geometry.labels).toBe(true);expect(geometry.overflow).toBeLessThanOrEqual(1);
   const stable=await root.evaluate(el=>{const b=n=>n.getBoundingClientRect(),stage=b(el),canvas=b(el.querySelector('[data-phase-canvas]')),shown=el.querySelector('[data-phase-frame]:not([hidden])'),reading=b(shown.querySelector('[data-phase-reading]')),panel=b(el.querySelector('[data-spatial-panel]'));return {coordinates:[stage.height,canvas.height,reading.top-stage.top,panel.top-stage.top],hidden:[...el.querySelectorAll('[data-phase-frame][hidden]')].every(n=>getComputedStyle(n).visibility==='hidden'&&getComputedStyle(n).pointerEvents==='none'&&n.getAnimations({subtree:true}).length===0),font:parseFloat(getComputedStyle(shown.querySelector('[data-phase-reading]>p:last-child')).fontSize)};});
   baseline??=stable.coordinates;expect.soft(Math.max(...stable.coordinates.map((v,j)=>Math.abs(v-baseline[j]))),kind+' 历史切换布局漂移').toBeLessThanOrEqual(1);expect(stable.hidden).toBe(true);expect(stable.font).toBeGreaterThanOrEqual(16);
   if(testInfo.project.name==='Chromium'){const file='aether-'+kind+'-'+i+'.png';await svg.screenshot({path:testInfo.outputPath(file),animations:'disabled'});manifest.push({kind,frame:f.id,facts:f.facts,file});await writeFile(testInfo.outputPath('aether-film-manifest.json'),JSON.stringify({width,frames:manifest},null,2));}
  }
  const node=root.locator('[data-spatial-node]').first();await node.click();await expect(node).toHaveAttribute('aria-pressed','true');await expect(root.locator('[data-spatial-seek]:visible')).toHaveCount(aetherFilm(kind).related[0].length);await page.keyboard.press('Escape');await expect(node).toHaveAttribute('aria-pressed','false');
 }
 expect(errors).toEqual([]);if(testInfo.project.name==='Chromium')expect(manifest.length).toBe(14);
});
