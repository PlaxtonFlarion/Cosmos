import {test,expect} from '@playwright/test';
test('五处连续剪辑随滚动推进和反向恢复，不抢占章内手动控制',async({page},info)=>{
  test.skip(info.project.name!=='桌面 Chromium','电影剪辑滚动专项');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/#voyage-memrix');
  const chapter=page.locator('#voyage-memrix');
  const slider=chapter.getByRole('slider',{name:'场景进度'});
  await slider.fill('100');
  await expect(slider).toHaveValue('100');
  const cuts=page.locator('[data-voyage-cut]');
  await expect(cuts).toHaveCount(5);
  const cut=cuts.first();
  const jump=async(fraction)=>cut.evaluate((el,f)=>window.scrollTo({top:window.scrollY+el.getBoundingClientRect().top-innerHeight*f,behavior:'instant'}),fraction);
  const phase=()=>cut.evaluate(el=>Number(el.style.getPropertyValue('--cut')));
  await jump(.65);
  await expect.poll(phase).toBeGreaterThan(.05);
  const before=await phase();
  await jump(.2);
  await expect.poll(phase).toBeGreaterThan(before+.15);
  await jump(.65);
  await expect.poll(phase).toBeCloseTo(before,2);
  await expect(slider).toHaveValue('100');
  await expect(chapter.getByRole('button',{name:'跟随滚动'})).toHaveAttribute('aria-pressed','false');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect.poll(()=>cut.evaluate(el=>Number(getComputedStyle(el).getPropertyValue('--cut')))).toBe(.5);
  await cut.getByRole('link',{name:'继续 · Framix ↓'}).click();
  await expect(page).toHaveURL(/#voyage-framix$/);
});

test.describe('无脚本的章间电影叙事',()=>{
  test.use({javaScriptEnabled:false,reducedMotion:'reduce'});
  test('五处过场保留文字、光场和原生下一章链接',async({page})=>{
    await page.goto('/');
    const cuts=page.locator('[data-voyage-cut]');
    await expect(cuts).toHaveCount(5);
    for(const [i,slug] of ['framix','mind','aether','fabric','appserver'].entries()){
      await expect(cuts.nth(i).locator('svg')).toBeVisible();
      await expect(cuts.nth(i).getByRole('link')).toHaveAttribute('href','#voyage-'+slug);
    }
    await cuts.last().getByRole('link').click();
    await expect(page).toHaveURL(/#voyage-appserver$/);
  });
});
