import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialRuntime,submit,transition,observe,restart,ownsFact,genesisScenes} from '../src/engine/genesis-order.ts';
import {genesisChapters} from '../src/content/knowledge-publications.ts';
test('稳定命令去重及冲突不修改原始记录',()=>{
  const s=submit(initialRuntime,'T1','A').state;
  assert.equal(submit(s,'T1','A').result,'existing');
  assert.equal(submit(s,'T1','B').result,'conflict');
  assert.equal(submit(s,'T1','B').state,s);
  assert.deepEqual(s.queue,['T1']);
});
test('FIFO、执行门、终态与观察独立',()=>{
  const s=submit(submit(initialRuntime,'T1','A').state,'T2','B').state;
  assert.equal(transition(s,'T2','start').state,s);
  assert.deepEqual(restart(s).queue,['T1','T2']);
  const running=transition(s,'T1','start').state;
  assert.deepEqual(running.queue,['T2']);
  assert.equal(running.gate,'T1');
  const stopping=transition(running,'T1','interrupt').state;
  assert.equal(transition(stopping,'T2','start').state,stopping);
  const disconnected=observe(stopping,false);
  assert.equal(transition(disconnected,'T2','start').state,disconnected);
  const done=transition(disconnected,'T1','finish').state;
  assert.equal(done.gate,null);
  assert.equal(transition(done,'T1','start').state,done);
  assert.equal(transition(done,'T2','start').state.gate,'T2');
});
test('三个事实域拥有唯一权威，所有独立章节有实际案例',()=>{
  for(const [fact,owner] of [['intent','client'],['remote-terminal','runtime'],['compute-result','compute']]){
    assert.deepEqual(['client','runtime','compute'].filter(a=>ownsFact(fact,a)),[owner]);
  }
  assert.deepEqual(Object.keys(genesisScenes).sort(),genesisChapters.map(c=>c.id).sort());
  for(const cases of Object.values(genesisScenes))for(const c of cases){
    assert.ok(c.outcome&&c.explanation);
    assert.equal(c.state.turns.filter(t=>t.phase==='running'||t.phase==='interrupting').length,c.state.gate===null?0:1);
  }
});
