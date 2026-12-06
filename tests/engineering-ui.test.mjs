import {test} from 'node:test';
import assert from 'node:assert/strict';
import {engineeringUI,put} from '../src/engine/engineering-ui.ts';

test('实验室与观测器共用可撤销绑定，保留选择器命名空间及文本差异更新',()=>{
  const queries=[],node=new EventTarget(),controller=new AbortController();
  let value='',writes=0,events=0;
  Object.defineProperty(node,'textContent',{get:()=>value,set:next=>{value=next;writes++}});
  const root={querySelector:selector=>{queries.push(selector);return node},querySelectorAll:selector=>{queries.push(selector);return [node]}};
  const main=engineeringUI(root,controller.signal),panel=engineeringUI(root,controller.signal,'observe-');
  assert.equal(main.q('engineering-step'),node);
  assert.deepEqual(panel.all('row'),[node]);
  assert.deepEqual(queries,['[data-engineering-step]','[data-observe-row]']);
  put(node,'证据');put(node,'证据');put(null,'忽略');
  assert.equal(writes,1);assert.equal(value,'证据');
  main.on(node,'click',()=>events++);
  panel.on(node,'click',()=>events++);
  node.dispatchEvent(new Event('click'));assert.equal(events,2);
  controller.abort();node.dispatchEvent(new Event('click'));assert.equal(events,2);
});
