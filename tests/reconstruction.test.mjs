import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decideRecovery,recoveryFrames,restartLedger,recoveryCases,recover} from '../src/engine/reconstruction.ts';

test('持久记录相同的两种真实效果不能仅凭本地信息区分',()=>{
  const frames=recoveryFrames();
  const [before,after]=frames.slice(1,3);
  const local=s=>[s.business,s.outbox,s.ledger,s.receipt];
  assert.deepEqual(local(before.restored),local(after.restored));
  assert.deepEqual([before.restored.effects,after.restored.effects],[0,1]);
  for(const f of [before,after]){
    assert.equal(f.unknown.decision,'hold');
    assert.equal(f.unknown.state.ledger,'prepared');
    assert.equal(f.unknown.state.effects,f.restored.effects);
  }
});
test('权威证据决定安全恢复，未知证据不允许重放',()=>{
  const frames=recoveryFrames();
  assert.deepEqual(frames,recoveryFrames());
  assert.deepEqual(frames.map(f=>f.unknown.decision),['publish','hold','hold','hold','complete']);
  assert.deepEqual(frames.map(f=>f.verified.decision),['publish','retry','confirm','confirm','complete']);
  assert.deepEqual(frames.map(f=>f.verified.state.effects),[0,1,1,1,1]);
  assert.deepEqual(frames.map(f=>f.verified.state.retries),[0,1,0,0,0]);
  assert.equal(frames[0].verified.state.outbox,'pending');
  for(const f of frames.slice(1))assert.equal(f.verified.state.ledger,'complete');
  const observed=recoveryCases[3].state;
  assert.equal(observed.receipt,'observed');
  assert.equal(restartLedger(observed).receipt,'unknown');
});
test('已完成记录再次恢复不产生效果，纯决策不读取教学外部真值',()=>{
  const done=recoveryFrames().at(-1).restored;
  for(const evidence of ['unavailable','committed','absent-and-quiescent']){
    assert.equal(recover(done,evidence).state,done);
    assert.equal(decideRecovery(done,evidence),'complete');
  }
  const prepared=recoveryFrames()[1].restored;
  for(const evidence of ['unavailable','committed','absent-and-quiescent'])
    assert.equal(decideRecovery(prepared,evidence),decideRecovery({...prepared,effects:999},evidence));
});
