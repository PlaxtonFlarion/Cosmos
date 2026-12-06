import {test,expect} from '@playwright/test';
import {knowledgeChronologies} from '../../src/engine/knowledge-continuum.ts';
import {directorTrack,directorDuration} from '../../src/engine/knowledge-director.ts';
import {publishedChapterHref} from '../../src/content/knowledge-publications.ts';

test('主动电影播放、暂停、手动接管、终点停留及重播',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.clock.install();
  for(const [kind,frames] of Object.entries(knowledgeChronologies)){
    await page.goto(publishedChapterHref('appserver',kind));
    const root=page.locator('[data-knowledge-phase]'),play=root.locator('#phase-play'),slider=root.getByRole('slider');
    await play.scrollIntoViewIfNeeded();await expect(play).toBeEnabled();
    await page.clock.runFor(500);await expect(slider).toHaveValue('0');
    await play.click();await expect(play).toHaveText('暂停');
    await page.clock.runFor(700);await expect(slider).toHaveValue('0');
    await page.clock.runFor(700);
    expect(Number(await slider.inputValue())).toBeGreaterThan(0);
    expect(Number(await slider.inputValue())).toBeLessThan(1);
    await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(frames[0].facts);
    await play.click();const paused=await slider.inputValue();
    await page.clock.runFor(1000);await expect(slider).toHaveValue(paused);
    await play.click();await slider.dispatchEvent('pointerdown');await expect(play).toHaveText('播放');
    await slider.fill('0.75');await expect(play).toHaveText('播放');
    await page.clock.runFor(300);await expect(slider).toHaveValue('0.75');
    await play.click();await page.clock.runFor(directorDuration(directorTrack(kind))+1000);
    await expect(slider).toHaveValue(String(frames.length-1));await expect(play).toHaveText('播放');
    await play.click();await page.clock.runFor(100);await expect(slider).toHaveValue('0');
    await play.click();
  }
});

test('离屏、页面挂起、减少动效及空间观察均撤销播放且不自行恢复',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.clock.install();
  await page.goto(publishedChapterHref('appserver','outbox'));
  const root=page.locator('[data-knowledge-phase]'),play=root.locator('#phase-play'),slider=root.getByRole('slider');
  await play.scrollIntoViewIfNeeded();await expect(play).toBeEnabled();
  await play.click();await page.clock.runFor(1400);
  await root.locator('[data-spatial-node="outbox"]').click();await expect(play).toHaveText('播放');
  const held=await slider.inputValue();await page.clock.runFor(500);await expect(slider).toHaveValue(held);
  await play.click();await page.locator('footer').scrollIntoViewIfNeeded();await expect(play).toBeDisabled();
  await expect(play).toHaveText('播放');const stopped=await slider.inputValue();
  await page.clock.runFor(500);await expect(slider).toHaveValue(stopped);
  await play.scrollIntoViewIfNeeded();await expect(play).toBeEnabled();await expect(play).toHaveText('播放');
  await play.click();await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
  await expect(play).toBeDisabled();await expect(play).toHaveText('播放');
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await expect(play).toBeEnabled();await expect(play).toHaveText('播放');
  await slider.fill('0.75');await play.click();await page.emulateMedia({reducedMotion:'reduce'});
  await expect(play).toBeDisabled();await expect(play).toHaveText('播放');await expect(slider).toHaveValue('0');
  await page.emulateMedia({reducedMotion:'no-preference'});await expect(play).toBeEnabled();await expect(play).toHaveText('播放');
});

test('永久离开后取消播放与所有观察输入订阅',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.clock.install();
  await page.goto(publishedChapterHref('appserver','outbox'));
  const root=page.locator('[data-knowledge-phase]'),play=root.locator('#phase-play'),slider=root.getByRole('slider');
  await play.scrollIntoViewIfNeeded();await expect(play).toBeEnabled();
  await play.click();await page.clock.runFor(1400);
  const phase=await slider.inputValue(),facts=await root.locator('[data-phase-frame]:visible [data-phase-facts]').textContent();
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false})));
  await expect(play).toBeDisabled();
  await page.clock.runFor(500);await expect(slider).toHaveValue(phase);
  await root.locator('[data-phase-seek="1"]').dispatchEvent('click');
  await expect(slider).toHaveValue(phase);
  await root.locator('[data-spatial-node]').first().dispatchEvent('click');
  await expect(root.locator('[data-spatial-node][aria-pressed="true"]')).toHaveCount(0);
  await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(facts);
});
