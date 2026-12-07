import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replay,initialProjection,contextBudget,streamRetry,takeover,observeEvidence,eternityTrials} from '../src/engine/continuum-eternity.ts';
import {eternityChapters,publishedDomainRoutes,publishedChapters} from '../src/content/knowledge-publications.ts';
test('回放连续游标、身份、重复与冲突，观察不跨越缺口',()=>{
  const e={turn:'T1',seq:1,value:'开始'};
  const first=replay(initialProjection,e).state;
  assert.equal(first.cursor,1);
  for(const bad of [e,{...e,value:'不同'},{...e,turn:'T2',seq:2},{...e,seq:3}])assert.equal(replay(first,bad).state,first);
  assert.equal(replay(first,{...e,value:'不同'}).result,'历史冲突');
  const second=replay(first,{...e,seq:2}).state;
  assert.equal(replay(second,{...e,seq:3}).state.cursor,3);
});
test('上下文先保留必需事实和输出预算；流式重试不拼接已公开前缀',()=>{
  assert.deepEqual([100,70,60,40].map(limit=>contextBudget(limit,30,40,12,20).mode),['full','summary','blocked','blocked']);
  assert.equal(contextBudget(70,55,40,12,20).input,0);
  assert.equal(streamRetry(0,false,1,3),'新尝试 / 独立输出');
  assert.equal(streamRetry(1,false,1,3),'显式标记中断');
  assert.equal(streamRetry(0,true,1,3),'等待效果核对');
  assert.equal(streamRetry(0,false,3,3),'重试预算耗尽');
});
test('权威接管与恢复证据分离，已发生效果不得盲重放',()=>{
  assert.equal(takeover(2,1,'unavailable').decision,null);
  assert.equal(takeover(3,0,'unavailable').decision,null);
  const hold=takeover(3,1,'unavailable');
  assert.equal(hold.acquired.authority.token,2);
  assert.equal(hold.decision.decision,'hold');
  assert.equal(hold.state.effects,1);
  assert.equal(takeover(3,1,'committed').state.effects,1);
  const retry=takeover(3,1,'absent-and-quiescent');
  assert.equal(retry.decision.decision,'retry');
  assert.equal(retry.state.effects,1);
  assert.equal(retry.state.retries,1);
});
test('观测去重、关联身份及权威证据边界',()=>{
  const log={id:'L',operation:'OP-1',kind:'log',confirmed:true};
  const wrong={id:'R',operation:'OP-2',kind:'receipt',confirmed:true};
  assert.deepEqual(observeEvidence('OP-1',[log,log,wrong]),{samples:1,duplicates:1,confirmed:false});
  assert.equal(observeEvidence('OP-1',[{...wrong,operation:'OP-1'}]).confirmed,true);
});
test('六章拥有真实模型、唯一条件和完整八领域发布路由',()=>{
  assert.deepEqual(Object.keys(eternityTrials).sort(),eternityChapters.map(c=>c.id).sort());
  assert.equal(Object.values(eternityTrials).flat().length,29);
  for(const cases of Object.values(eternityTrials)){
    assert.equal(new Set(cases.map(c=>c.id)).size,cases.length);
    assert.ok(cases.every(c=>c.result&&c.note&&c.values.length===3));
  }
  assert.equal(publishedChapters('appserver').length,24);
  assert.equal(publishedDomainRoutes().filter(r=>r.world==='appserver').length,8);
});
