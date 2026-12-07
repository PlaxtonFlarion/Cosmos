import {test,expect} from '@playwright/test';
import {aetherChronologies,aetherFilm} from '../../src/engine/aether-continuum.ts';
import {publishedChapterHref} from '../../src/content/knowledge-publications.ts';
for(const [kind,frames] of Object.entries(aetherChronologies)){
 test('Aether 影片历史与观察 '+kind,async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(publishedChapterHref('aether',kind));
  const root=page.locator('[data-knowledge-phase="'+kind+'"]'),slider=root.getByRole('slider');
  await expect(slider).toBeVisible();
  for(const i of [...frames.keys(),...frames.keys()].reverse()){
   await root.locator('[data-phase-seek="'+i+'"]').click();
   await expect(slider).toHaveValue(String(i));
   const shown=root.locator('[data-phase-frame]:visible');
   await expect(shown).toHaveCount(1);
   await expect(shown.locator('[data-phase-facts]')).toHaveText(frames[i].facts);
   await expect(shown.locator('[data-aether-film-visual]')).toHaveAttribute('data-aether-film-visual',frames[i].id);
   expect(await shown.locator('[data-film-node]').evaluateAll(nodes=>nodes.map(n=>n.dataset.filmState))).toEqual(frames[i].nodes.map(n=>n.state));
   if(i<frames.length-1){
    await slider.evaluate((n,v)=>{n.value=String(v);n.dispatchEvent(new Event('input',{bubbles:true}));},i+.75);
    await expect(shown.locator('[data-phase-facts]')).toHaveText(frames[i].facts);
   }
  }
  await root.locator('[data-phase-seek="0"]').click();
  const {related}=aetherFilm(kind),node=root.locator('[data-spatial-node]').first();
  await node.click();
  await expect(node).toHaveAttribute('aria-pressed','true');
  await expect(root.locator('[data-spatial-seek]:visible')).toHaveCount(related[0].length);
  await page.keyboard.press('Escape');
  await expect(node).toHaveAttribute('aria-pressed','false');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(slider).toHaveAttribute('step','1');
  await expect(root.locator('#phase-play')).toBeDisabled();
 });
 test.describe('无脚本 '+kind,()=>{
  test.use({javaScriptEnabled:false});
  test('首帧与原生实验保持可读',async({page})=>{
   await page.goto(publishedChapterHref('aether',kind));
   const root=page.locator('[data-knowledge-phase="'+kind+'"]');
   await expect(root.locator('input')).toBeHidden();
   await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(frames[0].facts);
   expect(await root.locator('[data-phase-frame][hidden]').evaluateAll(nodes=>nodes.every(n=>getComputedStyle(n).display==='none'&&n.getBoundingClientRect().height===0))).toBe(true);
   expect(await root.locator('#phase-frames').evaluate(el=>Math.abs(el.getBoundingClientRect().height-el.querySelector('[data-phase-frame]:not([hidden])').getBoundingClientRect().height))).toBeLessThanOrEqual(1);
   await expect(page.locator('[data-aether-lab="'+kind+'"]').getByRole('radio').first()).toBeChecked();
  });
 });
}
