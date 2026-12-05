import {test} from 'node:test';
import assert from 'node:assert/strict';
import {motionPose} from '../src/engine/chapter-motion-model.ts';

test('视口相位有界、可逆且中心聚焦，指针与滚动互不污染',()=>{
  for(const viewport of [320,768,1440]){
    const center=viewport*.52-80;
    const a=motionPose(center,160,viewport);
    assert.equal(a.travel,0);assert.equal(a.phase,.9);assert.equal(a.scale,1);
    for(let i=-1000;i<=1000;i++){
      const b=motionPose(center+i,160,viewport,2,-2);
      assert.ok(b.phase>=.28&&b.phase<=.9);
      assert.ok(b.scale>=.91&&b.scale<=1);
      assert.equal(b.x,1);assert.equal(b.y,-1);
      assert.ok(Math.abs(b.phase-motionPose(center-i,160,viewport).phase)<1e-12);
    }
    assert.deepEqual(motionPose(center,160,viewport),a);
  }
  assert.ok(Object.values(motionPose(NaN,0,0,NaN,Infinity)).every(Number.isFinite));
});
