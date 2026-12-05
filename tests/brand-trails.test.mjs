import {test} from 'node:test';
import assert from 'node:assert/strict';
import {trailCount,trailSegments,trailVertices,trailOpacity,trailWeights,writeMorphTrail} from '../src/engine/brand-trails.ts';
import {writeMorphParticle} from '../src/engine/brand-morph.ts';
import {brandKinds,brandOrigin} from '../src/engine/brand-choreography.ts';

test('六章光迹与实际粒子头端一致，线段连续且可逆',()=>{
  const buffer=new Float32Array(trailVertices*3);
  const head=new Float32Array(3);
  for(const kind of brandKinds)for(let i=0;i<trailCount;i++){
    const index=i*4+Math.floor(i/6)%4;
    const origin=brandOrigin(kind,index,192);
    const target=[.4,-.5,.2];
    const start=i*trailSegments*6,end=start+trailSegments*6;
    for(const gather of [0,.13,.34,.62,.9,1,.62]){
      writeMorphTrail(buffer,i,kind,origin,...target,gather,index);
      writeMorphParticle(head,0,kind,origin,...target,gather,index);
      assert.deepEqual(buffer.slice(end-3,end),head);
      for(let j=1;j<trailSegments;j++){
        const p=start+j*6;
        assert.deepEqual(buffer.slice(p-3,p),buffer.slice(p,p+3));
      }
      assert.ok(buffer.slice(start,end).every(Number.isFinite));
      const copy=buffer.slice(start,end);
      writeMorphTrail(buffer,i,kind,origin,...target,1-gather,index);
      writeMorphTrail(buffer,i,kind,origin,...target,gather,index);
      assert.deepEqual(buffer.slice(start,end),copy);
    }
  }
});
test('光迹权重单调，起终点完全退场，非法输入有限',()=>{
  assert.equal(trailOpacity(0,1),0);assert.equal(trailOpacity(1,1),0);
  assert.equal(trailOpacity(.5,0),0);assert.equal(trailOpacity(NaN,1),0);
  const weights=trailWeights();assert.equal(weights.length,trailVertices);
  for(let i=0;i<trailCount;i++){
    const w=weights.slice(i*trailSegments*2,(i+1)*trailSegments*2);
    assert.equal(w[0],0);assert.equal(w.at(-1),1);
    assert.ok(w.every((v,j)=>!j||v>=w[j-1]));
  }
  for(let i=0;i<=1000;i++){const v=trailOpacity(i/1000,.8);assert.ok(v>=0&&v<=.8);}
});
