import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveIdentity,minimumSandboxTimeout,outputSlice,runRetention,observeRun,fabricCompute} from '../src/engine/fabric-compute.ts';
test('顺序身份映射需要同一会话、映射与记录同时存在',()=>{
 for(const session of [false,true])for(const mapping of [false,true])for(const record of [false,true]){
  const m=resolveIdentity(session,mapping,record),reuse=session&&mapping&&record;
  assert.equal(m.reused,reuse);assert.equal(m.newRecords,reuse?0:1);
 }
});
test('启动时限与输出留存公式保留边界',()=>{
 for(const run of [1,30,60,300,3600])for(const deps of [false,true]){
  assert.equal(minimumSandboxTimeout(run,deps),run+30+(deps?120:0));
  assert.equal(runRetention(run),run+86400);
 }
 for(let length=0;length<=512;length++){
  assert.deepEqual(outputSlice(length,256),{returned:Math.min(length,256),truncated:length>256});
 }
});
test('缺失记录不冒充失败，未完成记录与会话终止分别观察',()=>{
 for(const status of ['pending','running','succeeded','failed','timed_out'])for(const running of [false,true]){
  assert.equal(observeRun(false,true,status,running),'not-found');
  assert.equal(observeRun(true,false,status,running),'not-found');
  assert.equal(observeRun(true,true,status,running),!running&&['pending','running'].includes(status)?'failed':status);
 }
 const running=fabricCompute['sync-async-run'].find(c=>c.id==='running');
 assert.equal(running.nodes[1].state,'waiting');
 const timeout=fabricCompute['sync-async-run'].find(c=>c.id==='timeout');
 assert.deepEqual(timeout.values,['async','timed_out','存在']);
 assert.equal(timeout.nodes[3].value,'超时');
 assert.equal(Object.values(fabricCompute).flat().length,19);
});
