import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFrameQueue} from '../src/engine/frame-queue.ts';

test('合并输入帧、零编号、取消后的迟到回调和重新申请隔离',()=>{
  const callbacks=new Map(),values=[];let id=0,active=true;
  const queue=createFrameQueue(()=>active,time=>values.push(time),cb=>{const key=id++;callbacks.set(key,cb);return key;},key=>callbacks.delete(key));
  queue.schedule();queue.schedule();assert.equal(callbacks.size,1);
  const stale=callbacks.get(0);queue.cancel();assert.equal(callbacks.size,0);
  queue.schedule();stale(10);assert.deepEqual(values,[]);assert.equal(callbacks.size,1);
  const next=callbacks.get(1);callbacks.delete(1);next(20);next(21);assert.deepEqual(values,[20]);
  queue.schedule();const waiting=callbacks.get(2);callbacks.delete(2);active=false;waiting(30);
  queue.schedule();assert.equal(callbacks.size,0);assert.deepEqual(values,[20]);
  active=true;queue.schedule();assert.equal(callbacks.size,1);
});
test('绘制期间申请下一帧不会被旧帧清除，空闲时不自行循环',()=>{
  const callbacks=new Map();let id=0,count=0;
  const queue=createFrameQueue(()=>true,()=>{if(++count===1){queue.schedule();queue.schedule();}},cb=>{callbacks.set(++id,cb);return id;},key=>callbacks.delete(key));
  queue.schedule();const run=()=>{const [key,fn]=callbacks.entries().next().value;callbacks.delete(key);fn(key*16)};
  run();assert.equal(callbacks.size,1);run();assert.equal(callbacks.size,0);assert.equal(count,2);
});
