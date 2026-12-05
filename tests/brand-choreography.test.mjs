import { test } from 'node:test';
import assert from 'node:assert/strict';
import { brandKinds, brandShot, brandOrigin, writeBrandParticle } from '../src/engine/brand-choreography.ts';

test('六章镜头独立且连续，粒子汇聚和实体成形单调可逆',()=>{
  assert.equal(new Set(brandKinds.map(kind=>JSON.stringify(brandShot(kind,.35)))).size,6);
  for(const kind of brandKinds){
    let prev=brandShot(kind,0);
    assert.equal(prev.gather,0);assert.equal(prev.solid,0);assert.equal(prev.dust,1);
    for(let i=1;i<=1000;i++){
      const p=i/1000, shot=brandShot(kind,p);
      assert.deepEqual(shot,brandShot(kind,p));
      assert.ok(Object.values(shot).every(Number.isFinite));
      assert.ok(shot.gather>=prev.gather-1e-12&&shot.solid>=prev.solid-1e-12);
      assert.ok(shot.gather<=1&&shot.solid<=1&&shot.dust>=0&&shot.dust<=1);
      assert.ok(Math.abs(shot.yaw-prev.yaw)<.015&&Math.abs(shot.distance-prev.distance)<.02);
      prev=shot;
    }
    assert.equal(prev.gather,1);assert.equal(prev.solid,1);assert.equal(prev.dust,0);
    assert.deepEqual(brandShot(kind,NaN),brandShot(kind,0));
    assert.deepEqual(brandShot(kind,10),brandShot(kind,1));
  }
});

test('192 个粒子在六种起源和真实目标间可逆汇聚，无越界或异常数值',()=>{
  const count=192,out=new Float32Array(3);
  const target=[.72,-.62,.91];
  for(const kind of brandKinds){
    for(let i=0;i<count;i++){
      const origin=brandOrigin(kind,i,count);
      assert.deepEqual(origin,brandOrigin(kind,i,count));
      for(const g of [0,.1,.25,.5,.75,.95,1,.5,0]){
        writeBrandParticle(out,0,origin,...target,g,i);
        assert.ok([...out].every(v=>Number.isFinite(v)&&Math.abs(v)<=2.5));
        if(g===0) origin.forEach((v,j)=>assert.ok(Math.abs(out[j]-v)<1e-6));
        if(g===1) target.forEach((v,j)=>assert.ok(Math.abs(out[j]-v)<1e-6));
      }
    }
  }
});
