import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialInspection,inspectRotate,inspectZoom,inspectDistance} from '../src/engine/brand-inspection.ts';

test('自由观察旋转完整一周，俯仰有限，无异常输入污染',()=>{
  const start=initialInspection();
  const a=inspectRotate(start,100,0,400);
  assert.ok(Math.abs(a.yaw-Math.PI/2)<1e-9);
  assert.ok(Math.abs(inspectRotate(a,-100,0,400).yaw)<1e-9);
  assert.ok(Math.abs(inspectRotate(start,400,0,400).yaw)<1e-9);
  assert.equal(inspectRotate(start,0,1000,400).pitch,1.15);
  assert.equal(inspectRotate(start,0,-1000,400).pitch,-1.15);
  assert.equal(inspectRotate(start,NaN,0,400),start);
  assert.equal(inspectRotate(start,20,10,0),start);
  assert.deepEqual(start,{yaw:0,pitch:0,zoom:1});
});

test('双指间距比例和滚轮缩放可逆，严格限定观察距离',()=>{
  const a={x:0,y:0},b={x:60,y:80};
  assert.equal(inspectDistance(a,b),100);
  const v=inspectZoom(initialInspection(),1.4);
  assert.equal(v.zoom,1.4);
  assert.ok(Math.abs(inspectZoom(v,1/1.4).zoom-1)<1e-9);
  assert.equal(inspectZoom(v,10).zoom,1.8);
  assert.equal(inspectZoom(v,.01).zoom,.7);
  assert.equal(inspectZoom(v,0),v);
});
