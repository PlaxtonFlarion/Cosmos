import {test,expect} from '@playwright/test';
import {knowledgeChronologies} from '../../src/engine/knowledge-continuum.ts';
import {publishedChapterHref} from '../../src/content/knowledge-publications.ts';

// 发布验收覆盖三个浏览器引擎；不依赖固定时钟或截图像素近似。
for(const width of [390,1440])test('知识影片跨引擎播放与静态证据：'+width,async({page},testInfo)=>{
  await page.setViewportSize({width,height:width===390?844:900});
  await page.emulateMedia({reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  for(const [kind,frames] of Object.entries(knowledgeChronologies)){
    await page.goto(publishedChapterHref('appserver',kind));
    const root=page.locator('[data-knowledge-phase]'),play=root.locator('#phase-play'),slider=root.getByRole('slider');
    const facts=root.locator('[data-phase-frame]:visible [data-phase-facts]');
    await play.scrollIntoViewIfNeeded();
    await expect(play).toBeEnabled();
    await expect(slider).toHaveValue('0');
    await expect(facts).toHaveText(frames[0].facts);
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
    await page.keyboard.press('Home');
    await expect(slider).toHaveValue('0');
    await expect(facts).toHaveText(frames[0].facts);
    // 真实静态证据截图：不把截图成功误作艺术质量通过。
    if(testInfo.project.name==='Chromium'){
      for(const index of [0,frames.length-1]){
        await root.locator('[data-phase-seek="'+index+'"]').click();
        await root.locator('[data-phase-frame]:visible [data-chronology-visual]').screenshot({path:testInfo.outputPath('cinematic-'+kind+'-'+index+'.png'),animations:'disabled'});
      }
    }
    await page.emulateMedia({reducedMotion:'no-preference'});
    await play.scrollIntoViewIfNeeded();
    await expect(play).toBeEnabled();
    await expect(play).toHaveText('播放');
  }
  expect(errors).toEqual([]);
});
