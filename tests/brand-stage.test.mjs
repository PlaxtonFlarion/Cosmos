import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createBrandStage} from '../src/engine/brand-stage.ts';
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('异步加载只执行一次，离屏不挂载、恢复使用最新帧、销毁幂等',async()=>{
  let loadCount=0,mounts=0,disposals=0,resolve;
  const frames=[];
  const stage=createBrandStage(()=>{loadCount++;return new Promise(r=>resolve=r);});
  stage.show({kind:'orbit'});stage.show({kind:'light'});stage.show(null);await flush();
  resolve({createBrandRenderer(){mounts++;return{show:frame=>frames.push(frame),dispose:()=>disposals++};}});
  await flush();assert.equal(mounts,0);
  const current={kind:'time'};stage.show(current);
  assert.equal(loadCount,1);assert.equal(mounts,1);assert.deepEqual(frames,[current]);
  stage.show(null);stage.dispose();stage.dispose();stage.show(current);
  assert.deepEqual(frames,[current,null]);assert.equal(disposals,1);
});
test('加载完成前销毁不会创建 GPU 实例',async()=>{
  let resolve,mounts=0;
  const stage=createBrandStage(()=>new Promise(r=>resolve=r));
  stage.show({kind:'orbit'});await flush();stage.dispose();
  resolve({createBrandRenderer(){mounts++;throw Error('不可挂载');}});
  await flush();assert.equal(mounts,0);
});

test('加载调用保持原时序，最新帧在已完成 Promise 的下一微任务提交',async()=>{
  let resolve,loads=0;
  const pending=new Promise(r=>resolve=r),frames=[];
  const stage=createBrandStage(()=>{loads++;return pending;});
  const a={kind:'orbit'},b={kind:'light'};
  stage.show(a);stage.show(b);assert.equal(loads,1);
  resolve({createBrandRenderer:()=>({show:frame=>frames.push(frame),dispose(){}})});
  await pending;await Promise.resolve();assert.deepEqual(frames,[b]);
  stage.dispose();
});

test('异步挂载使用最新帧队列唤醒回调，离屏清除旧回调',async()=>{
  let resolve;const frames=[],a=()=>{},b=()=>{};
  const stage=createBrandStage(()=>new Promise(r=>resolve=r));
  stage.show({kind:'orbit'},a);stage.show({kind:'light'},b);
  resolve({createBrandRenderer:()=>({show:(frame,wake)=>frames.push([frame,wake]),dispose(){}})});
  await flush();assert.deepEqual(frames,[[{kind:'light'},b]]);
  stage.show(null,a);assert.deepEqual(frames.at(-1),[null,undefined]);stage.dispose();
});
