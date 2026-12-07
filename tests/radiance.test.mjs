import {universes} from '../src/content/universes.ts';
const journeyKinds=universes.map(u=>u.symbol);
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {brandKinds} from '../src/engine/brand-timeline.ts';
import {radianceState,radianceShoulder} from '../src/engine/radiance.ts';
const near=(a,b,t=1e-12)=>assert.ok(Math.abs(a-b)<t);
test('六章光学独立、连续、有界并可逆',()=>{
  assert.equal(new Set(brandKinds.map(k=>radianceState(k,.5).join(':'))).size,6);
  for(const kind of brandKinds){
    let prev=radianceState(kind,0);
    for(let i=0;i<=1000;i++){
      const p=i/1000,v=radianceState(kind,p);
      assert.ok(v[0]>=.04&&v[0]<=.14&&v[1]>=0&&v[1]<=.82&&v[2]>=0&&v[2]<=.64&&v[3]>=.88&&v[3]<=1.06);
      assert.ok(v.every((x,k)=>Math.abs(x-prev[k])<.002));
      assert.deepEqual(v,radianceState(kind,p));prev=v;
    }
    assert.deepEqual(radianceState(kind,NaN),radianceState(kind,0));
  }
});
test('五组跨章光学精确端点，融合不改变颜色参数身份',()=>{
  for(let i=0;i<5;i++){
    const a=journeyKinds[i],b=journeyKinds[i+1],start=radianceState(a,1),end=radianceState(b,1);
    assert.deepEqual(radianceState(a,1,b,0),start);assert.deepEqual(radianceState(a,1,b,1),end);
    for(let j=0;j<=1000;j++){
      const p=j/1000,v=radianceState(a,1,b,p);
      v.forEach((x,k)=>near(x,start[k]+(end[k]-start[k])*p));
      assert.deepEqual(v,radianceState(a,1,b,p));
    }
  }
});
test('共享曝光肩部保持色度、单调及亮度上限，三类表面不过曝截断',()=>{
  for(const kind of brandKinds)for(const p of [0,.25,.5,.75,1])for(const knee of [.65,.8,.85,1]){
    const exposure=radianceState(kind,p)[3];
    let last=0;
    for(let i=0;i<=1000;i++){
      const amount=i*.05,rgb=[amount,amount*.57,amount*.19],out=radianceShoulder(rgb,exposure,knee);
      assert.ok(out.every(x=>Number.isFinite(x)&&x>=0&&x<1));
      assert.ok(out[0]>=last);last=out[0];
      near(out[1],out[0]*.57);near(out[2],out[0]*.19);
    }
    assert.deepEqual(radianceShoulder([0,0,0],exposure,knee),[0,0,0]);
  }
});
