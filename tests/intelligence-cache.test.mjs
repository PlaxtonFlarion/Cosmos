import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createBrandCache} from '../src/engine/brand-cache.ts';
test('两槽缓存释放异常不阻断其余实体，也不重复释放',()=>{
  const released=[];const c=createBrandCache(k=>k,k=>{released.push(k);if(k==='a')throw Error('a');});
  c.acquire(['a','b']);assert.throws(()=>c.clear(),/a/);assert.equal(c.size,0);c.clear();assert.deepEqual(released,['a','b']);
});
test('连续六章往返、过场预约与离屏释放不超过两槽',()=>{
  const live=new Set();const c=createBrandCache(k=>{assert.ok(live.size<2);const item={k};live.add(item);return item;},item=>assert.ok(live.delete(item)));
  const keys=['orbit','light','time','space','mind','connection'];
  for(let i=0;i<100;i++){for(let j=0;j<5;j++){c.get(keys[j]);c.acquire(keys.slice(j,j+2));}c.get(keys[5]);for(let j=4;j>=0;j--)c.acquire(keys.slice(j,j+2));c.clear();assert.equal(live.size,0);}
});
