import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mountObservationGesture} from '../src/engine/observation-gesture.ts';
import {initialInspection,inspectRotate,inspectZoom} from '../src/engine/brand-inspection.ts';

class Host extends EventTarget{
  dataset={};captured=new Set();clientWidth=400;clientHeight=400;
  closest(){return null;}
  setPointerCapture(id){this.captured.add(id);}
  hasPointerCapture(id){return this.captured.has(id);}
  releasePointerCapture(id){this.captured.delete(id);}
}
globalThis.Element=Host;
function fixture(reduced=false){
  const host=new Host(),motion=new EventTarget(),life=new AbortController();
  motion.matches=reduced;
  let view=initialInspection(),takeovers=0;
  const gesture=mountObservationGesture(host,life.signal,motion,{
    get:()=>view,set:next=>view=next,rotate:inspectRotate,zoom:inspectZoom,takeover:()=>takeovers++,
  });
  function send(type,id,x,y,at,opts={}){
    const event=new Event(type);
    for(const [k,v] of Object.entries({pointerId:id,clientX:x,clientY:y,timeStamp:at,button:0,isPrimary:id===1,pointerType:'touch',...opts}))Object.defineProperty(event,k,{value:v});
    host.dispatchEvent(event);
    if(type==='pointerup')host.captured.delete(id);
  }
  return {host,motion,life,gesture,send,get view(){return view;},get takeovers(){return takeovers;}};
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
test('真实位移只计算一次，合并采样仅影响释放速度，接管取消旧惯性',()=>{
  const f=fixture();
  f.send('pointerdown',1,0,0,100);
  f.send('pointermove',1,40,0,140,{getCoalescedEvents:()=>[{clientX:20,clientY:0,timeStamp:120},{clientX:40,clientY:0,timeStamp:140}]});
  near(f.view.yaw,Math.PI*.2);
  f.send('pointerup',1,40,0,141);
  assert.equal(f.host.dataset.gliding,'');
  assert.equal(f.gesture.frame(performance.now()+80),true);
  assert.ok(f.view.yaw>Math.PI*.2);
  f.send('pointerdown',1,40,0,200);
  const held=f.view;
  assert.equal(f.host.dataset.gliding,undefined);assert.equal(f.takeovers,2);
  f.gesture.frame(performance.now()+200);assert.deepEqual(f.view,held);
  f.gesture.cancel();assert.equal(f.host.captured.size,0);assert.equal(f.gesture.active,false);
  f.life.abort();
});
test('捏合后重新基线，取消事件释放所有捕获，减少动效不触发惯性',()=>{
  const f=fixture();
  f.send('pointerdown',1,0,0,100);f.send('pointerdown',2,100,0,101);
  f.send('pointermove',2,140,0,120);near(f.view.zoom,1.4);near(f.view.yaw,0);
  f.send('pointerup',2,140,0,121);f.send('pointerup',1,0,0,122);
  assert.equal(f.host.dataset.gliding,undefined);assert.equal(f.gesture.active,false);
  f.send('pointerdown',1,0,0,200);f.send('pointerdown',2,100,0,201);
  f.send('pointercancel',2,100,0,220);assert.equal(f.host.captured.size,0);assert.equal(f.gesture.active,false);
  const before=f.view;f.send('pointermove',1,80,0,225);assert.deepEqual(f.view,before);
  f.motion.matches=true;f.motion.dispatchEvent(new Event('change'));
  f.send('pointerdown',1,0,0,300);f.send('pointermove',1,40,0,320);f.send('pointerup',1,40,0,321);
  assert.equal(f.host.dataset.gliding,undefined);assert.equal(f.gesture.active,false);
  f.life.abort();
});
