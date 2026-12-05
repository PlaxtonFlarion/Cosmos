import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canDraw, canAnimate, pixelRatio, frameDelta, MAX_BUFFER_PIXELS, adaptiveQuality, qualityScales } from '../src/engine/render-policy.ts';

const ready = { disposed:false, contextLost:false, inViewport:true, documentHidden:false, suspended:false, reducedMotion:false };
test('正常场景可绘制及播放动画；减少动态效果时仅允许静态绘制', () => {
  assert.equal(canDraw(ready), true);
  assert.equal(canAnimate(ready), true);
  assert.equal(canDraw({...ready,reducedMotion:true}), true);
  assert.equal(canAnimate({...ready,reducedMotion:true}), false);
});
test('不可见、上下文丢失、挂起及销毁状态禁止绘制和动画', () => {
  for (const patch of [{disposed:true},{contextLost:true},{inViewport:false},{documentHidden:true},{suspended:true}]) {
    assert.equal(canDraw({...ready,...patch}), false);
    assert.equal(canAnimate({...ready,...patch}), false);
  }
});
test('像素预算约束高分辨率、高密度及超宽画布', () => {
  for (const [w,h,d] of [[390,844,3],[1440,900,2],[5120,1440,2],[1920,1080,1]]) {
    const ratio = pixelRatio(w,h,d);
    assert.ok(ratio <= d && ratio <= 1.5);
    assert.ok(w*h*ratio*ratio <= MAX_BUFFER_PIXELS+1e-6);
  }
  assert.equal(pixelRatio(100,100,1),1);
  assert.equal(pixelRatio(0,0,NaN),1);
});
test('时钟处理首帧、时间倒退及长时间间隔', () => {
  assert.equal(frameDelta(null,100),0);
  assert.equal(frameDelta(100,116),0.016);
  assert.equal(frameDelta(100,10000),0.05);
  assert.equal(frameDelta(200,100),0);
  assert.equal(frameDelta(NaN,100),0);
});

test('画质滞回、连续慢帧降级、较长稳定快帧恢复，像素预算不突破',()=>{
  const q=adaptiveQuality();
  const feed=(n,ms)=>{let changes=0;for(let i=0;i<n;i++)if(q.sample(ms))changes++;return changes;};
  assert.equal(q.name,'ultra');
  assert.equal(feed(8,25),0);
  assert.equal(feed(1,25),1);assert.equal(q.name,'balanced');
  assert.equal(feed(20,25),0);
  assert.equal(feed(1,25),1);assert.equal(q.name,'performance');
  assert.equal(feed(38,5),0);
  assert.equal(feed(1,5),1);assert.equal(q.name,'balanced');
  q.reset();
  assert.equal(feed(3,5),0);
  for(let i=0;i<80;i++){q.sample(30);q.sample(5);}
  assert.equal(q.name,'balanced');
  assert.equal(q.sample(NaN),false);assert.equal(q.sample(-1),false);
  for(const [w,h,d] of [[390,844,3],[1440,900,2],[5120,1440,2]]){
    const ratio=q.ratio(w,h,d);
    assert.ok(Math.abs(ratio-pixelRatio(w,h,d)*qualityScales[1])<1e-12);
    assert.ok(w*h*ratio*ratio<=MAX_BUFFER_PIXELS);
  }
  assert.equal(feed(24,5),1);assert.equal(q.name,'ultra');
});

test('CPU 提交耗时只允许保守降档，不作为 GPU 恢复证据',()=>{
  const q=adaptiveQuality();
  for(let i=0;i<60;i++)q.sample(28,'cpu-submit');
  assert.equal(q.name,'performance');assert.equal(q.detail,.45);
  for(let i=0;i<500;i++)q.sample(2,'cpu-submit');
  assert.equal(q.name,'performance');
  for(let i=0;i<26;i++)q.sample(2,'gpu');
  assert.equal(q.name,'performance');
  assert.equal(q.sample(2,'gpu'),true);assert.equal(q.name,'balanced');assert.equal(q.detail,.75);
  for(let i=0;i<39;i++)q.sample(2,'gpu');
  assert.equal(q.name,'ultra');assert.equal(q.detail,1);
});
