import {test} from 'node:test';
import assert from 'node:assert/strict';
import {knowledgeChronologies,chronologyChange,chronologyFocus} from '../src/engine/knowledge-continuum.ts';
import {persistenceTrials} from '../src/engine/persistence-causality.ts';
import {ledgerFrames} from '../src/engine/effect-ledger.ts';
test('连续路径只从已有合法模型状态提取，不串联反事实',()=>{
  assert.deepEqual(Object.keys(knowledgeChronologies),['durable-turn','outbox','effect-ledger']);
  assert.equal(knowledgeChronologies['durable-turn'].length,3);
  assert.ok(knowledgeChronologies['durable-turn'].every(f=>f.facts.includes('执行门 T1')));
  assert.deepEqual(knowledgeChronologies.outbox.map(f=>f.id),persistenceTrials.outbox.map(t=>t.id));
  const safe=ledgerFrames().filter(f=>f.id!=='rollback');
  assert.deepEqual(knowledgeChronologies['effect-ledger'].map(f=>f.id),safe.map(f=>f.id));
  assert.ok(safe.every(f=>f.safe.effects<=1&&f.safe.retries===0));
  for(const frames of Object.values(knowledgeChronologies)){
    assert.equal(new Set(frames.map(f=>f.id)).size,frames.length);
    assert.ok(frames.every(f=>f.title&&f.facts&&f.note));
  }
});

test('连续图面投影独立核对实际工程证据，而非依据视觉相位猜测',()=>{
  const turns=knowledgeChronologies['durable-turn'].map(f=>f.projection);
  assert.deepEqual(turns.map(p=>[p.gate,p.phase,p.connected]),[['T1','运行',true],['T1','运行',false],['T1','运行',true]]);
  assert.deepEqual(knowledgeChronologies.outbox.map(f=>[f.projection.message,f.projection.accepted,f.projection.confirmed]),[['MSG-1',0,false],['MSG-1',1,false],['MSG-1',2,true],['MSG-1',2,true]]);
  assert.deepEqual(knowledgeChronologies['effect-ledger'].map(f=>f.projection.state),ledgerFrames().filter(f=>f.id!=='rollback').map(f=>f.safe));
  assert.deepEqual(knowledgeChronologies['effect-ledger'].map(f=>f.projection.state.receipt),['none','none','none','unknown','observed','recorded','recorded']);
});

test('信号只来自历史相邻事实；无变化不伪造投递或效果',()=>{
  const expected={
    'durable-turn':[[],['disconnect'],['attach']],
    outbox:[[],['delivery'],['delivery','ack'],[]],
    'effect-ledger':[[],['commit'],['prepare'],['effect'],['proof'],['record'],['ignore']],
  };
  for(const [kind,frames] of Object.entries(knowledgeChronologies)){
    const changes=frames.map((f,i)=>chronologyChange(frames[i-1],f));
    assert.deepEqual(changes.map(c=>c.signals),expected[kind]);
    assert.ok(changes.every(c=>c.label&&c.detail));
    assert.deepEqual(frames.map((f,i)=>chronologyChange(frames[i-1],f)),changes);
  }
});

test('三种空间焦域随已完成历史证据切换，不增加反事实',()=>{
  const expected={
    'durable-turn':[['turn'],['observer','turn'],['observer','turn']],
    outbox:[['receipt'],['channel'],['channel','receipt'],['receipt']],
    'effect-ledger':[['ledger'],['ledger'],['channel','ledger'],['effect','receipt'],['receipt'],['ledger'],['boundary']],
  };
  for(const [kind,frames] of Object.entries(knowledgeChronologies)){
    const foci=frames.map((frame,i)=>chronologyFocus(frame,chronologyChange(frames[i-1],frame)));
    assert.deepEqual(foci,expected[kind]);
    assert.ok(foci.every(keys=>new Set(keys).size===keys.length));
  }
});
