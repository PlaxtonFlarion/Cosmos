import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sandboxLifecycle,pathAdmission,materialization,dependencyAdmission,executionAdmission,fabricIsolation} from '../src/engine/fabric-isolation.ts';
test('会话生命周期与执行完成分离',()=>{
 assert.deepEqual(sandboxLifecycle(true,false),{admitted:true,completed:1,session:'running'});
 assert.deepEqual(sandboxLifecycle(true,true),{admitted:true,completed:1,session:'terminated'});
 assert.deepEqual(sandboxLifecycle(false,true),{admitted:false,completed:0,session:'terminated'});
 assert.deepEqual(['relative','absolute','parent','empty'].map(pathAdmission),[true,false,false,false]);
});
test('物化按照固定来源顺序，失败后未执行，缺少来源不冒充完成',()=>{
 for(let mask=0;mask<8;mask++){
  const input=['archive','repository','files'].filter((_,i)=>mask&(1<<i));
  for(const fail of [null,...input]){
   const m=materialization(input,fail);
   assert.equal(m.requested,input.length);
   assert.equal(m.failed,fail!==null);
   assert.equal(m.completed,fail===null?input.length:input.indexOf(fail));
   assert.deepEqual(m.stages.map(s=>s.source),['archive','repository','files']);
  }
 }
 assert.equal(materialization([]).completed,0);
 for(let mask=0;mask<8;mask++){
  const requested=['archive','repository','files'].filter((_,i)=>mask&(1<<i));
  const m=materialization(requested,null,false);
  assert.equal(m.rootReady,false);
  assert.equal(m.failed,true);
  assert.equal(m.completed,0);
  assert.ok(m.stages.every(s=>s.state===(requested.includes(s.source)?'idle':'skipped')));
 }
});
test('依赖来源、网络和执行输入门禁独立',()=>{
 for(const required of [false,true])for(const source of [false,true])for(const offline of [false,true]){
  assert.equal(dependencyAdmission(required,source,offline),!required?'not-needed':!source?'source-denied':offline?'network-denied':'admitted');
 }
 for(const code of [false,true])for(const files of [false,true])for(const limit of [false,true]){
  assert.equal(executionAdmission(code,files,limit),code===files?'input-denied':limit?'admitted':'limit-denied');
 }
 assert.equal(Object.values(fabricIsolation).flat().length,20);
});
