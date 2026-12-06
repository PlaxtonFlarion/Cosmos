import {test,expect} from '@playwright/test';
import {gravityKeyframes,gravityFieldAt} from '../../src/engine/gravity-field.ts';
import {lightKeyframes,lightFieldAt} from '../../src/engine/light-field.ts';
import {spaceKeyframes,spaceFieldAt} from '../../src/engine/space-field.ts';
const cases=[
  ['appserver','gravity','timeline-field',gravityKeyframes,gravityFieldAt,'[data-particles] circle',f=>f.particles[0].x],
  ['memrix','light','light-timeline-field',lightKeyframes,lightFieldAt,'[data-wavefront]',f=>f.wavefronts[0].x],
  ['fabric','space','space-timeline-field',spaceKeyframes,spaceFieldAt,'[data-space-node]',f=>f.nodes[0].x],
];
for(const [slug,kind,field,track,model,selector,x] of cases)test(kind+' 按场域数据规模选择生成方式，连续输入驱动精确坐标',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/macrocosm/'+slug+'/');
  const root=page.locator('[data-narrative-runtime="'+kind+'"]');
  await expect(root).toBeVisible();
  const svg=root.locator('[data-'+field+']');
  if(kind==='gravity'){
    // 粒子浮点数据体积过大，保留确定性生成器而不序列化完整关键帧。
    await expect(page.locator('[data-scene-keyframes]')).toHaveCount(0);
  }else{
    expect(JSON.parse(await svg.getAttribute('data-scene-keyframes'))).toEqual(track);
    await expect(page.locator('[data-scene-keyframes]')).toHaveCount(1);
  }
  const slider=root.getByRole('slider');
  const max=Number(await slider.getAttribute('max'));
  for(const raw of [0,Math.round(max*.37),max,Math.round(max*.19),0]){
    await slider.fill(String(raw));
    await expect(svg.locator(selector).first()).toHaveAttribute('cx',x(model(raw/max)).toFixed(3));
  }
});
