import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canDraw, canAnimate, pixelRatio, frameDelta, MAX_BUFFER_PIXELS } from '../src/engine/render-policy.ts';

const ready = { disposed:false, contextLost:false, inViewport:true, documentHidden:false, suspended:false, reducedMotion:false };
test('ready scene can draw and animate; reduced motion permits only static rendering', () => {
  assert.equal(canDraw(ready), true);
  assert.equal(canAnimate(ready), true);
  assert.equal(canDraw({...ready,reducedMotion:true}), true);
  assert.equal(canAnimate({...ready,reducedMotion:true}), false);
});
test('inactive, lost, suspended and disposed scenes cannot draw or animate', () => {
  for (const patch of [{disposed:true},{contextLost:true},{inViewport:false},{documentHidden:true},{suspended:true}]) {
    assert.equal(canDraw({...ready,...patch}), false);
    assert.equal(canAnimate({...ready,...patch}), false);
  }
});
test('pixel budget caps large, high density and ultrawide surfaces', () => {
  for (const [w,h,d] of [[390,844,3],[1440,900,2],[5120,1440,2],[1920,1080,1]]) {
    const ratio = pixelRatio(w,h,d);
    assert.ok(ratio <= d && ratio <= 1.5);
    assert.ok(w*h*ratio*ratio <= MAX_BUFFER_PIXELS+1e-6);
  }
  assert.equal(pixelRatio(100,100,1),1);
  assert.equal(pixelRatio(0,0,NaN),1);
});
test('clock ignores first frame, backwards time and long pauses', () => {
  assert.equal(frameDelta(null,100),0);
  assert.equal(frameDelta(100,116),0.016);
  assert.equal(frameDelta(100,10000),0.05);
  assert.equal(frameDelta(200,100),0);
  assert.equal(frameDelta(NaN,100),0);
});
