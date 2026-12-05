import {test} from 'node:test';
import assert from 'node:assert/strict';
import {emptyLedger,ledgerTransition,ledgerFrames,resolveUnknown} from '../src/engine/effect-ledger.ts';

test('本地事务回滚不留下部分提交，提交同时产生业务记录与 Outbox',()=>{
  assert.equal(ledgerTransition(emptyLedger,'rollback','reconcile'),emptyLedger);
  assert.equal(ledgerTransition(emptyLedger,'dispatch','reconcile'),emptyLedger);
  const committed=ledgerTransition(emptyLedger,'commit','reconcile');
  assert.equal(committed.business,true);
  assert.equal(committed.outbox,'pending');
  assert.equal(committed.effects,0);
  assert.equal(ledgerTransition(committed,'commit','reconcile'),committed);
});
test('外部效果与回执分离，未知结果不能标记完成',()=>{
  const lost=ledgerFrames()[4].safe;
  assert.equal(lost.effects,1);
  assert.equal(lost.receipt,'unknown');
  assert.equal(ledgerTransition(lost,'record','reconcile'),lost);
  const unavailable=resolveUnknown(lost,'reconcile',false);
  assert.equal(unavailable.receipt,'unknown');
  assert.equal(unavailable.effects,1);
  assert.equal(unavailable.queries,1);
  assert.equal(ledgerTransition(unavailable,'record','reconcile'),unavailable);
  const proven=resolveUnknown(unavailable,'reconcile',true);
  assert.equal(proven.receipt,'observed');
  assert.equal(proven.effects,1);
});
test('两条轨迹共享输入，核对不重复提交，盲重试增加效果',()=>{
  const frames=ledgerFrames();
  assert.deepEqual(frames,ledgerFrames());
  assert.equal(frames.length,8);
  for(const f of frames.slice(0,5))assert.deepEqual(f.safe,f.blind);
  for(const f of frames.slice(5)){
    assert.equal(f.safe.effects,1);
    assert.equal(f.blind.effects,2);
  }
  const last=frames.at(-1);
  assert.equal(last.safe.ledger,'complete');
  assert.equal(last.blind.ledger,'complete');
  assert.equal(last.safe.receipt,'recorded');
  assert.equal(last.safe.deliveries,2);
  assert.equal(last.safe.ignored,1);
  assert.equal(last.blind.ignored,1);
  assert.equal(ledgerTransition(last.safe,'lost','reconcile'),last.safe);
});
