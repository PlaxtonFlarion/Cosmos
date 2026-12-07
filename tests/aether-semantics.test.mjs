import {test} from 'node:test';
import assert from 'node:assert/strict';
import {aetherExperiments} from '../src/engine/aether-experiments.ts';
import {aetherSemantics,aetherSemantic,semanticStyles} from '../src/engine/aether-semantics.ts';
test('165 个条件逐项显式焦点，覆盖全部章节且无孤立条件',()=>{
 assert.deepEqual(Object.keys(aetherSemantics),Object.keys(aetherExperiments));
 let count=0;const used=new Set();
 for(const [kind,trials] of Object.entries(aetherExperiments)){
  assert.deepEqual(Object.keys(aetherSemantics[kind]),trials.map(t=>t.id));
  for(const trial of trials){const mark=aetherSemantic(kind,trial.id);assert.ok([0,1,2].includes(mark.focus));assert.ok(trial.labels[mark.focus]);assert.ok(mark.path);used.add(mark.mode);count++;}
 }
 assert.equal(count,165);assert.equal(used.size,5);assert.equal(new Set(Object.values(semanticStyles).map(s=>s.path)).size,5);
 assert.throws(()=>aetherSemantic('timeline','absent'));
});
test('边界、观察、未知和拒绝不合并',()=>{
 for(const [kind,id,mode,focus] of [['encoding','depth-limit','boundary',2],['encoding','backlog','rejected',2],['ios','grace','waiting',1],['ui-automation','write-error','unknown',2],['pending-recovery','confirm','unknown',2],['pending-recovery','success','observed',2],['migration-rollback','failed','observed',0],['automation-jobs','failed','observed',2],['device-lease','late','boundary',2]]){
  const mark=aetherSemantic(kind,id);assert.equal(mark.mode,mode);assert.equal(mark.focus,focus);
 }
});
