import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sceneSlots,setSceneAttribute} from '../src/engine/scene-bindings.ts';
test('固定场景槽位完整且顺序稳定；缺失或多余节点保留静态画面',()=>{
  const a={},b={},c={};const svg={querySelectorAll:s=>s==='a'?[a,b]:[c]};
  const root={querySelector:s=>s==='[data-field]'?svg:null};
  assert.deepEqual(sceneSlots(root,'field',[['a',2],['b',1]]),[[a,b],[c]]);
  assert.equal(sceneSlots(root,'field',[['a',1]]),undefined);
  assert.equal(sceneSlots(root,'field',[['a',3]]),undefined);
  assert.equal(sceneSlots(root,'missing',[['a',2]]),undefined);
});
test('数值精度、字符串及差异写入不变',()=>{
  const attributes=new Map();let writes=0;
  const node={getAttribute:k=>attributes.get(k)??null,setAttribute:(k,v)=>{writes++;attributes.set(k,v)}};
  setSceneAttribute(node,'cx',1.23456);setSceneAttribute(node,'cx',1.2346);
  assert.equal(attributes.get('cx'),'1.235');assert.equal(writes,1);
  setSceneAttribute(node,'d','M0 0');assert.equal(attributes.get('d'),'M0 0');assert.equal(writes,2);
});
