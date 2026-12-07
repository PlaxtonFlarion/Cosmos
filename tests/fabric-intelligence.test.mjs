import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadModel,partitionBatches,computeConfigs,fabricIntelligence} from '../src/engine/fabric-intelligence.ts';
test('装载门禁区分新增装载、复用和失败',()=>{
 assert.deepEqual(loadModel(false,true),{loads:1,ready:true,completed:1,stages:['done','done','done']});
 assert.deepEqual(loadModel(true,false),{loads:0,ready:true,completed:1,stages:['done','reused','done']});
 assert.deepEqual(loadModel(false,false),{loads:1,ready:false,completed:0,stages:['done','failed','pending']});
 assert.deepEqual(loadModel(true,true,false),{loads:0,ready:true,completed:0,stages:['done','reused','failed']});
 assert.deepEqual(loadModel(false,true,false),{loads:1,ready:true,completed:0,stages:['done','done','failed']});
});
test('固定批量容量 16，所有输入守恒且仅末批不足',()=>{
 for(let n=0;n<=128;n++){
   const batches=partitionBatches(n);
   assert.equal(batches.length,Math.ceil(n/16));
   assert.equal(batches.reduce((a,b)=>a+b,0),n);
   assert.ok(batches.slice(0,-1).every(x=>x===16));
   assert.ok(batches.every(x=>x>=1&&x<=16));
 }
 assert.deepEqual(partitionBatches(35),[16,16,3]);
 assert.throws(()=>partitionBatches(-1),RangeError);
 assert.throws(()=>partitionBatches(8,0),RangeError);
});
test('源码资源声明与教学证据区分，未声明 GPU 不替换成零',()=>{
 assert.deepEqual(computeConfigs.map(c=>[c.memory,c.maxContainers,c.gpu]),[[8192,1,'A10G'],[2048,1,null],[4096,1,null],[8192,1,null]]);
 assert.deepEqual(fabricIntelligence['compute-resources'].map(c=>c.values[2]),['A10G','未声明','未声明','未声明']);
 assert.equal(Object.values(fabricIntelligence).flat().length,11);
});
