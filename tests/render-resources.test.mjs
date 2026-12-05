import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resourceScope,releaseAll} from '../src/engine/render-resources.ts';
test('资源作用域逆序且仅释放一次，关闭后不得泄漏新增资源',()=>{
  const scope=resourceScope(),released=[];
  const make=id=>({dispose:()=>released.push(id)});
  const a=make('a');assert.equal(scope.own(a),a);
  scope.own(make('b'));scope.close();scope.close();
  assert.deepEqual(released,['b','a']);
  assert.throws(()=>scope.own(make('c')),/已经关闭/);
  assert.deepEqual(released,['b','a','c']);
});
test('单个释放失败不阻断剩余资源清理',()=>{
  const scope=resourceScope(),released=[];
  scope.own({dispose:()=>released.push('first')});
  scope.own({dispose:()=>{throw new Error('故障');}});
  scope.own({dispose:()=>released.push('last')});
  assert.throws(()=>scope.close(),/故障/);
  scope.close();assert.deepEqual(released,['last','first']);
});

test('独立清理动作全部执行，异常后仍保留首个错误',()=>{
  const events=[];assert.throws(()=>releaseAll([()=>{events.push(1);throw Error('first');},()=>{events.push(2);throw Error('second');},()=>events.push(3)]),/first/);
  assert.deepEqual(events,[1,2,3]);
});
