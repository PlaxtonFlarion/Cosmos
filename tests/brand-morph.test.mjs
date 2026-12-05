import {test} from 'node:test';
import assert from 'node:assert/strict';
import {surfaceSampler,surfaceBirth,writeMorphParticle} from '../src/engine/brand-morph.ts';
const kinds=['orbit','light','time','space','mind','connection'];
test('面积采样在真实三角面内，面积比例准确且确定',()=>{
  const sample=surfaceSampler([0,0,0,1,0,0,0,1,0,3,0,1,5,0,1,3,2,1],[0,1,2,3,4,5]);
  let small=0;
  for(let i=0;i<100;i++){
    const p=sample(i,100);assert.deepEqual(p,sample(i,100));
    if(p[2]<.5){small++;assert.ok(p[0]>=0&&p[1]>=0&&p[0]+p[1]<=1+1e-10);}
    else{assert.ok(Math.abs(p[2]-1)<1e-10&&p[0]>=3&&p[1]>=0&&p[0]-3+p[1]<=2+1e-10);}
  }
  assert.equal(small,20);
});
test('六种路径可逆、端点精确且局部出生相位连续有界',()=>{
  const out=new Float32Array(3),origin=[.7,-.8,.5],target=[-.4,.5,-.3];
  const mids=new Set();
  for(const kind of kinds){
    writeMorphParticle(out,0,kind,origin,...target,.5,11);mids.add(String(out));
    for(let i=0;i<192;i++){
      for(const g of [0,.1,.25,.5,.75,.9,1,.5,0]){
        writeMorphParticle(out,0,kind,origin,...target,g,i);
        assert.ok([...out].every(v=>Number.isFinite(v)&&Math.abs(v)<2));
        if(g===0||g===1)(g===0?origin:target).forEach((v,j)=>assert.ok(Math.abs(out[j]-v)<1e-6));
      }
      const x=Math.sin(i),y=Math.cos(i),z=Math.sin(i*.7);
      const p=surfaceBirth(kind,x,y,z,i%6);
      assert.ok(p>=.14&&p<=.82+1e-12);
      assert.ok(Math.abs(p-surfaceBirth(kind,x+.0001,y,z,i%6))<.001);
    }
  }
  assert.equal(mids.size,6);
});
