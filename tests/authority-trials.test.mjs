import {test} from 'node:test';
import assert from 'node:assert/strict';
import {authorityTrials} from '../src/engine/authority-trials.ts';
import {dynamicsChapters} from '../src/content/knowledge-publications.ts';
test('五章分别提供四组独立反事实条件及唯一选择身份',()=>{
  assert.deepEqual(Object.keys(authorityTrials).sort(),dynamicsChapters.map(c=>c.id).sort());
  for(const trials of Object.values(authorityTrials)){
    assert.equal(trials.length,4);
    assert.equal(new Set(trials.map(t=>t.id)).size,4);
    assert.equal(new Set(trials.map(t=>t.choice)).size,4);
    assert.ok(trials.every(t=>t.note&&t.result&&t.values.length===3));
  }
});
test('组合条件区分版本、授权期限、接收端已见令牌与校验策略',()=>{
  assert.deepEqual(authorityTrials.cas.map(t=>t.result),['版本冲突','租约有效','版本冲突','获取成功']);
  assert.deepEqual(authorityTrials.lease.map(t=>t.result),['续约成功','续约拒绝','续约拒绝','续约拒绝']);
  assert.deepEqual(authorityTrials.fencing.map(t=>t.result),['接受 T1','接受 T1','拒绝 T1','接受 T1']);
  assert.deepEqual(authorityTrials.fencing.map(t=>t.values[2]),['A','A','B','A']);
  assert.deepEqual(authorityTrials['worker-scheduling'].map(t=>t.values[2]),['1','1','1','2']);
  assert.deepEqual(authorityTrials['input-interrupt'].map(t=>t.result),['重复','冲突','重复','冲突']);
});
