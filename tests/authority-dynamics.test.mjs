import {test} from 'node:test';
import assert from 'node:assert/strict';
import {acquire,renew,emptyAuthority,emptyReceiver,writeResource} from '../src/engine/authority-field.ts';
import {initialRuntime,submit,transition} from '../src/engine/genesis-order.ts';
import {interrupt,assign,release,initialSchedule,dynamicsScenes} from '../src/engine/authority-dynamics.ts';
import {dynamicsChapters} from '../src/content/knowledge-publications.ts';
test('控制命令保持目标，重复或冲突不影响当前轮次',()=>{
  const runtime=transition(submit(submit(initialRuntime,'T1','A').state,'T2','B').state,'T1','start').state;
  const first=interrupt({runtime,commands:[]},{id:'I1',target:'T1'});
  assert.equal(first.state.runtime.gate,'T1');
  assert.equal(interrupt(first.state,{id:'I1',target:'T1'}).state,first.state);
  assert.equal(interrupt(first.state,{id:'I1',target:'T2'}).result,'冲突');
  const next=transition(transition(first.state.runtime,'T1','finish').state,'T2','start').state;
  assert.equal(interrupt({runtime:next,commands:first.state.commands},{id:'I2',target:'T1'}).result,'拒绝');
});
test('Worker 与会话双重约束及终态释放',()=>{
  const a=assign(initialSchedule,'A','S1').state;
  assert.equal(assign(a,'B','S1').state,a);
  const both=assign(a,'B','S2').state;
  assert.deepEqual(both.workers,{A:'S1',B:'S2'});
  assert.equal(assign(both,'A','S2').state,both);
  const released=release(both,'A','S1','T1');
  assert.equal(released.sessions.S1.gate,null);
  assert.equal(assign(released,'A','S1').state.sessions.S1.gate,'T2');
});
test('续约版本、到期边界及接收端令牌窗口',()=>{
  const a=acquire(emptyAuthority,'A',0,0);
  const r=renew(a.authority,a.grant,1,2);
  assert.equal(r.renewed,true);
  assert.equal(r.authority.token,1);
  assert.equal(r.authority.expires,5);
  assert.equal(renew(a.authority,a.grant,1,3).renewed,false);
  assert.equal(renew(r.authority,a.grant,1,3).renewed,false);
  const b=acquire(a.authority,'B',1,3);
  assert.equal(renew(b.authority,a.grant,2,4).renewed,false);
  assert.equal(writeResource(emptyReceiver,a.grant,true).value,'A');
  const seen=writeResource(emptyReceiver,b.grant,true);
  assert.equal(writeResource(seen,a.grant,true).value,'B');
  assert.equal(writeResource(seen,b.grant,true).accepted,2);
  assert.deepEqual(Object.keys(dynamicsScenes).sort(),dynamicsChapters.map(c=>c.id).sort());
});

test('被拒绝的控制身份也冻结，重试不因目标后来运行而变成成功',()=>{
  const queued=submit(initialRuntime,'T1','A').state;
  const r=interrupt({runtime:queued,commands:[]},{id:'I1',target:'T1'});
  assert.equal(r.result,'拒绝');
  const running=transition(r.state.runtime,'T1','start').state;
  const retry=interrupt({runtime:running,commands:r.state.commands},{id:'I1',target:'T1'});
  assert.equal(retry.result,'重复');
  assert.equal(retry.original,'拒绝');
  assert.equal(retry.state.runtime.turns[0].phase,'running');
});
test('迟到终态回执不能释放同一 Worker 的下一轮',()=>{
  const a=assign(initialSchedule,'A','S1').state;
  const next=assign(release(a,'A','S1','T1'),'A','S1').state;
  assert.equal(next.sessions.S1.gate,'T2');
  assert.equal(release(next,'A','S1','T1'),next);
  assert.equal(release(next,'A','S2','T2'),next);
});
