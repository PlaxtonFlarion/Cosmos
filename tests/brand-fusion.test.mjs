import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fusionCount,fusionFace,fusionPhase} from '../src/engine/brand-fusion-model.ts';
test('融合的两个实体端点完整，中心只有空间碎片，时间可逆',()=>{
  assert.deepEqual(fusionPhase(0),{mix:0,arc:0,source:1,target:0,opacity:0});
  assert.deepEqual(fusionPhase(1),{mix:1,arc:0,source:0,target:1,opacity:0});
  const mid=fusionPhase(.5);assert.ok(Math.abs(mid.mix-.5)<1e-12);
  assert.equal(mid.source,0);assert.equal(mid.target,0);assert.equal(mid.opacity,1);
  for(let i=0;i<=1000;i++){
    const p=i/1000,a=fusionPhase(p),b=fusionPhase(1-p);
    assert.ok(Object.values(a).every(v=>v>=0&&v<=1&&Number.isFinite(v)));
    assert.ok(Math.abs(a.mix+b.mix-1)<1e-10&&Math.abs(a.source-b.target)<1e-10&&Math.abs(a.opacity-b.opacity)<1e-10);
    assert.deepEqual(a,fusionPhase(p));
  }
  assert.deepEqual(fusionPhase(NaN),fusionPhase(0));
});
test('240 个面槽轮换全部部件且真实面索引有界',()=>{
  for(const parts of [2,3,4,5,6])for(const faces of [1,20,100,3000]){
    const seen=new Set();
    for(let i=0;i<fusionCount;i++){
      const f=fusionFace(i,parts,faces);
      assert.ok(Number.isInteger(f)&&f>=0&&f<faces);seen.add(i%parts);
    }
    assert.equal(seen.size,parts);
  }
});
