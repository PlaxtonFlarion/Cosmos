import {test,expect} from '@playwright/test';
import {knowledgeChronologies} from '../../src/engine/knowledge-continuum.ts';
import {directorTrack,directorDuration,directorElapsed} from '../../src/engine/knowledge-director.ts';
import {publishedChapterHref} from '../../src/content/knowledge-publications.ts';

for(const [kind,frames] of Object.entries(knowledgeChronologies))test('主动电影播放、暂停、手动接管、终点停留及重播：'+kind,async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.clock.install();
    await page.goto(publishedChapterHref('appserver',kind));
    const root=page.locator('[data-knowledge-phase]'),play=root.locator('#phase-play'),slider=root.getByRole('slider');
    await play.scrollIntoViewIfNeeded();await expect(play).toBeEnabled();
    // 构建端独立导演节奏必须完整进入浏览器，不由运行时重新推导。
    const track=directorTrack(kind);
    expect(JSON.parse(await root.locator('#phase-frames').getAttribute('data-director'))).toEqual(track);
    // 使用第二事件的实际导演窗口，验证长证据仍在同一历史帧。
    expect(track[1].hold).toBeGreaterThanOrEqual(1400);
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
  await play.click();await expect(play).toHaveText('暂停');
  // 页脚可见不等于影片离屏：回到页面顶部，并先验证实际几何条件。
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await expect(root).not.toBeInViewport();
  await expect(play).toBeDisabled();
  await expect(play).toHaveText('播放');const stopped=await slider.inputValue();
  await page.clock.runFor(500);await expect(slider).toHaveValue(stopped);
  await play.scrollIntoViewIfNeeded();await expect(play).toBeEnabled();await expect(play).toHaveText('播放');
  await play.click();await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
  await expect(play).toBeDisabled();await expect(play).toHaveText('播放');
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await expect(play).toBeEnabled();await expect(play).toHaveText('播放');
  await slider.fill('0.75');await expect(slider).toHaveValue('0.75');
  await play.scrollIntoViewIfNeeded();await expect(play).toBeEnabled();
  // 暂停导演时钟后启动播放，保证切换系统动效偏好前不会跨越历史事件边界。
  const now=await page.evaluate(()=>Date.now());
  await page.clock.pauseAt(new Date(now+1000));
  await play.dispatchEvent('click');await expect(play).toHaveText('暂停');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(play).toBeDisabled();await expect(play).toHaveText('播放');await expect(slider).toHaveValue('0');
  await page.clock.runFor(500);await expect(slider).toHaveValue('0');
  await page.emulateMedia({reducedMotion:'no-preference'});await expect(play).toBeEnabled();await expect(play).toHaveText('播放');
});

test('永久离开后取消播放与所有观察输入订阅',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.clock.install();
  await page.goto(publishedChapterHref('appserver','outbox'));
  const root=page.locator('[data-knowledge-phase]'),play=root.locator('#phase-play'),slider=root.getByRole('slider');
  await play.scrollIntoViewIfNeeded();await expect(play).toBeEnabled();
  await play.click();await page.clock.runFor(1400);
  await expect(play).toHaveText('暂停');
  // 同一个浏览器任务内采样并终止，排除读取与 pagehide 之间正常推进的动画帧。
  const {before,after}=await root.evaluate(node=>{
    const snapshot=()=>({
      phase:node.querySelector('#phase-input').value,
      facts:node.querySelector('[data-phase-frame]:not([hidden]) [data-phase-facts]').textContent,
    });
    const before=snapshot();
    window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false}));
    return {before,after:snapshot()};
  });
  expect(after).toEqual(before);
  const {phase,facts}=after;
  await expect(play).toBeDisabled();await expect(play).toHaveText('播放');
  await page.clock.runFor(500);await expect(slider).toHaveValue(phase);
  await root.locator('[data-phase-seek="1"]').dispatchEvent('click');
  await expect(slider).toHaveValue(phase);
  await root.locator('[data-spatial-node]').first().dispatchEvent('click');
  await expect(root.locator('[data-spatial-node][aria-pressed="true"]')).toHaveCount(0);
  await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(facts);
});

// 与真实点击回归互补：固定时钟专门验证导演末帧的完整阅读窗口。
for(const [kind,frames] of Object.entries(knowledgeChronologies))test('末帧完整停留才结束播放：'+kind,async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  const start=new Date('2026-01-01T00:00:00Z');
  await page.clock.install({time:start});
  await page.goto(publishedChapterHref('appserver',kind));
  const root=page.locator('[data-knowledge-phase]'),play=root.locator('#phase-play'),slider=root.getByRole('slider');
  // 真实浏览器先完成挂载、布局稳定与可见性观察，之后再冻结导演时钟。
  await play.scrollIntoViewIfNeeded();await expect(play).toBeEnabled();
  const now=await page.evaluate(()=>Date.now());
  await page.clock.pauseAt(new Date(now+1000));
  const track=directorTrack(kind),last=track.at(-1),phase=frames.length-1.5;
  const elapsed=directorElapsed(track,phase);
  await slider.evaluate((input,value)=>{input.value=String(value);input.dispatchEvent(new Event('input',{bubbles:true}));},phase);
  await expect(slider).toHaveValue(String(phase));
  await play.dispatchEvent('click');
  // 最终事件到达后保留半段阅读时间，仍属于播放而非终止状态。
  await page.clock.runFor(Math.ceil(last.start-elapsed+last.hold/2));
  await expect(slider).toHaveValue(String(frames.length-1));
  await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(frames.at(-1).facts);
  await expect(play).toHaveText('暂停');
  await page.clock.runFor(last.hold+100);
  await expect(play).toHaveText('播放');
  await expect(slider).toHaveValue(String(frames.length-1));
  await play.dispatchEvent('click');
  await expect(slider).toHaveValue('0');
  await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(frames[0].facts);
  await expect(play).toHaveText('暂停');
  await play.dispatchEvent('click');
  await expect(play).toHaveText('播放');
});
