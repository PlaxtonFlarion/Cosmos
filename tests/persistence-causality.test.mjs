import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkpoint,originCheckpoint,publish,pendingMessage,authorize,initialApproval,persistenceTrials} from '../src/engine/persistence-causality.ts';
import {persistenceChapters} from '../src/content/knowledge-publications.ts';
test('检查点只接受同输入连续且原子提交的内部进度',()=>{
  const one=checkpoint(originCheckpoint,'IN-1',1,true);
  assert.deepEqual(one,{input:'IN-1',cursor:1,value:1});
  assert.equal(checkpoint(one,'IN-1',2,false),one);
  assert.equal(checkpoint(one,'IN-2',2,true),one);
  assert.equal(checkpoint(one,'IN-1',3,true),one);
  assert.equal(checkpoint(one,'IN-1',1,true),one);
  assert.deepEqual(checkpoint(one,'IN-1',2,true),{input:'IN-1',cursor:2,value:3});
});
test('代理确认丢失导致稳定消息重复发布，确认后不再发布',()=>{
  const lost=publish(pendingMessage,false);
  assert.equal(lost.pending,true);
  const ack=publish(lost,true);
  assert.deepEqual(ack,{message:'MSG-1',pending:false,accepted:2});
  assert.equal(publish(ack,true),ack);
});
test('审批绑定身份、载荷、版本、期限与单次消费',()=>{
  const used=authorize(initialApproval,'CALL-1','P1',1,2);
  assert.equal(used.allowed,true);
  for(const [a,call,payload,v,t] of [[initialApproval,'CALL-2','P1',1,2],[initialApproval,'CALL-1','P2',1,2],[initialApproval,'CALL-1','P1',0,2],[initialApproval,'CALL-1','P1',1,3],[used.approval,'CALL-1','P1',2,2],[{...initialApproval,status:'denied'},'CALL-1','P1',1,2]]){
    const r=authorize(a,call,payload,v,t);
    assert.equal(r.allowed,false);
    assert.equal(r.approval,a);
  }
});
test('六章模型证据覆盖提交、未决与盲重试边界',()=>{
  assert.deepEqual(Object.keys(persistenceTrials).sort(),persistenceChapters.map(c=>c.id).sort());
  for(const trials of Object.values(persistenceTrials)){
    assert.equal(new Set(trials.map(t=>t.id)).size,trials.length);
    assert.ok(trials.every(t=>t.note&&t.result&&t.values.length===3));
  }
  assert.deepEqual(persistenceTrials.transaction.map(t=>t.values),[['无记录','无记录','0'],['无记录','无记录','0'],['已提交','待发布','0'],['已提交','待发布','0']]);
  assert.deepEqual(persistenceTrials['effect-ledger'].map(t=>t.values),[['已准备','1','0'],['已准备','1','0'],['已完成','1','0'],['已完成','2','1'],['已完成','1','0']]);
  assert.deepEqual(persistenceTrials['tool-lifecycle'].map(t=>t.values[1]),['未取得','未取得','未知','已持久化']);
});
