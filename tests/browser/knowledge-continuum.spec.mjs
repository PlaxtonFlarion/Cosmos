import {test,expect} from '@playwright/test';
import {knowledgeChronologies} from '../../src/engine/knowledge-continuum.ts';
import {publishedChapterHref} from '../../src/content/knowledge-publications.ts';
test.describe('连续视觉相位与离散事实',()=>{
  test.use({reducedMotion:'no-preference'});
  for(const [kind,frames] of Object.entries(knowledgeChronologies))test(kind+' 同步、反向及事件边界',async({page})=>{
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto(publishedChapterHref('appserver',kind));
    const root=page.locator('[data-knowledge-phase="'+kind+'"]');
    const slider=root.getByRole('slider');
    const marker=root.locator('[data-phase-marker]');
    await expect(slider).toBeVisible();
    async function seek(value){
      await slider.evaluate((input,v)=>{input.value=String(v);input.dispatchEvent(new Event('input',{bubbles:true}));},value);
      await expect(root.locator('[data-phase-frame]:visible')).toHaveCount(1);
      await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(frames[Math.floor(value)].facts);
      const t=value/(frames.length-1);
      expect(Number(await marker.getAttribute('cx'))).toBeCloseTo(24+312*t,4);
      expect(Number(await marker.getAttribute('cy'))).toBeCloseTo(56+Number(await marker.getAttribute('data-bend'))*t*(1-t),4);
    }
    await seek(.25);await seek(.75);await seek(1);await seek(1.5);await seek(.25);
    await seek(frames.length-1);await seek(0);await seek(.75);
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(slider).toHaveAttribute('step','1');
    await expect(slider).toHaveValue('0');
    await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(frames[0].facts);
    await slider.focus();
    await page.keyboard.press('ArrowRight');
    await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(frames[1].facts);
  });
});
test.describe('连续时间轴无脚本降级',()=>{
  test.use({javaScriptEnabled:false});
  test('保留可见首帧和原生事件条件',async({page})=>{
    await page.goto(publishedChapterHref('appserver','outbox'));
    const root=page.locator('[data-knowledge-phase="outbox"]');
    await expect(root.locator('input')).toBeHidden();
    await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(knowledgeChronologies.outbox[0].facts);
    await expect(page.locator('[data-living-scene="outbox"]').getByRole('radio')).toHaveCount(4);
  });
});

test.describe('单次连续播放与控制权接管',()=>{
  test.use({reducedMotion:'no-preference'});
  test('正反向、暂停、手动输入、离屏及媒体偏好',async({page})=>{
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto(publishedChapterHref('appserver','effect-ledger'));
    const root=page.locator('[data-knowledge-phase="effect-ledger"]');
    const slider=root.getByRole('slider'),play=root.getByRole('button',{name:'正向播放 / 暂停'}),back=root.getByRole('button',{name:'反向播放 / 暂停'});
    const read=async()=>Number(await slider.inputValue());
    await play.click();
    await expect(play).toHaveAttribute('aria-pressed','true');
    await expect.poll(read).toBeGreaterThan(.2);
    await play.click();
    await expect(play).toHaveAttribute('aria-pressed','false');
    const paused=await read();
    await page.waitForTimeout(150);
    expect(await read()).toBe(paused);
    await slider.fill('2.5');
    await back.click();
    await expect(back).toHaveAttribute('aria-pressed','true');
    await expect.poll(read).toBeLessThan(2.4);
    await play.click();
    await expect(back).toHaveAttribute('aria-pressed','false');
    await expect(play).toHaveAttribute('aria-pressed','true');
    await slider.fill('1.25');
    await expect(play).toHaveAttribute('aria-pressed','false');
    await expect(slider).toHaveValue('1.25');
    await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(knowledgeChronologies['effect-ledger'][1].facts);
    await play.click();
    await page.locator('h1').scrollIntoViewIfNeeded();
    await expect(play).toHaveAttribute('aria-pressed','false');
    await play.click();
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(play).toBeDisabled();await expect(back).toBeDisabled();
    await expect(play).toHaveAttribute('aria-pressed','false');
    expect(await read()).toBe(Math.floor(await read()));
  });
  test('末端自动停止并反向返回，不重复执行',async({page})=>{
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto(publishedChapterHref('appserver','outbox'));
    const root=page.locator('[data-knowledge-phase="outbox"]'),slider=root.getByRole('slider');
    const play=root.getByRole('button',{name:'正向播放 / 暂停'}),back=root.getByRole('button',{name:'反向播放 / 暂停'});
    await slider.fill('2.9');await play.click();
    await expect(slider).toHaveValue('3');await expect(play).toHaveAttribute('aria-pressed','false');
    await slider.fill('.1');await back.click();
    await expect(slider).toHaveValue('0');await expect(back).toHaveAttribute('aria-pressed','false');
    await expect(root.locator('[data-phase-frame]:visible [data-phase-facts]')).toHaveText(knowledgeChronologies.outbox[0].facts);
  });
});
