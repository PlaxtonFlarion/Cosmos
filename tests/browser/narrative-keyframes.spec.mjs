import {test,expect} from '@playwright/test';
import {gravityKeyframes,gravityFieldAt} from '../../src/engine/gravity-field.ts';
import {lightKeyframes,lightFieldAt} from '../../src/engine/light-field.ts';
import {spaceKeyframes,spaceFieldAt} from '../../src/engine/space-field.ts';
const cases=[
  ['appserver','gravity','timeline-field',gravityKeyframes,gravityFieldAt,'[data-particles] circle',f=>f.particles[0].x],
  ['memrix','light','light-timeline-field',lightKeyframes,lightFieldAt,'[data-wavefront]',f=>f.wavefronts[0].x],
  ['fabric','space','space-timeline-field',spaceKeyframes,spaceFieldAt,'[data-space-node]',f=>f.nodes[0].x],
];
for(const [slug,kind,field,track,model,selector,x] of cases)test(kind+' 构建端关键帧契约与连续输入驱动精确坐标',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/macrocosm/'+slug+'/');
  const root=page.locator('[data-narrative-runtime="'+kind+'"]');
  await expect(root).toBeVisible();
  const svg=root.locator('[data-'+field+']');
  expect(JSON.parse(await svg.getAttribute('data-scene-keyframes'))).toEqual(track);
  await expect(page.locator('[data-scene-keyframes]')).toHaveCount(1);
  const slider=root.getByRole('slider');
  const max=Number(await slider.getAttribute('max'));
  for(const raw of [0,Math.round(max*.37),max,Math.round(max*.19),0]){
    await slider.fill(String(raw));
    await expect(svg.locator(selector).first()).toHaveAttribute('cx',x(model(raw/max)).toFixed(3));
  }
});

import {timeKeyframes,timeFieldAt} from '../../src/engine/time-field.ts';
import {mindKeyframes,mindFieldAt} from '../../src/engine/mind-field.ts';
import {connectionKeyframes,connectionFieldAt} from '../../src/engine/connection-field.ts';
for(const [slug,kind,track,model,selector,attribute,value] of [
  ['framix','time',timeKeyframes,timeFieldAt,'[data-time-slice]','opacity',f=>f.slices[0].opacity],
  ['mind','mind',mindKeyframes,mindFieldAt,'[data-mind-channel="signals"]','opacity',f=>f.signals],
  ['aether','connection',connectionKeyframes,connectionFieldAt,'[data-connection-front]','cx',f=>f.links[0].x],
])test(kind+' 序列化预设与连续图面一致',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/macrocosm/'+slug+'/');
  const root=page.locator('[data-narrative-runtime="'+kind+'"]'),svg=root.locator('[data-'+kind+'-timeline-field]');
  expect(JSON.parse(await svg.getAttribute('data-scene-keyframes'))).toEqual(track);
  const slider=root.getByRole('slider'),max=Number(await slider.getAttribute('max'));
  for(const raw of [0,Math.round(max*.37),max,Math.round(max*.19),0]){
    await slider.fill(String(raw));
    await expect(svg.locator(selector).first()).toHaveAttribute(attribute,value(model(raw/max)).toFixed(3));
  }
});
