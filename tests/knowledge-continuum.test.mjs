import {test} from 'node:test';
import assert from 'node:assert/strict';
import {knowledgeChronologies} from '../src/engine/knowledge-continuum.ts';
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
