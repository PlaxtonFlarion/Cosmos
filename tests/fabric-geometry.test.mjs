import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cosine,projectionDistance,fabricGeometry} from '../src/engine/fabric-geometry.ts';
test('几何计算保留零向量未定义、方向与尺度差异',()=>{
 assert.equal(cosine([2,0],[4,0]),1);
 assert.equal(cosine([2,0],[0,3]),0);
 assert.equal(cosine([2,0],[-3,0]),-1);
 assert.equal(cosine([0,0],[1,0]),null);
 assert.equal(cosine([1,0],[0,0]),null);
 assert.deepEqual(projectionDistance([1,1,0],[1,1,3]),{original:3,projected:0});
 assert.deepEqual(projectionDistance([0,0,0],[3,4,12]),{original:13,projected:5});
 for(const a of [[1,2],[-2,4],[0,1]])for(const b of [[2,1],[3,-1],[0,0]]){
   assert.equal(cosine(a,b),cosine(b,a));
   if(b[0]||b[1])assert.ok(Math.abs(cosine(a,b)-cosine(a,b.map(x=>x*2)))<1e-12);
 }
 assert.ok(Math.abs(cosine([2,0],[2,-2])-Math.SQRT1_2)<1e-12);
 assert.equal(Object.values(fabricGeometry).flat().length,11);
});
