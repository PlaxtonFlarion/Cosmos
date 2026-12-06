import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gestureVelocity,motionGlide,motionFrame,wheelFactor,glideDuration,arrowDelta} from '../src/engine/gesture-motion.ts';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
test('多种采样频率下恒速位移估算一致，惯性终点与渲染帧率无关',()=>{
  for(const hz of [60,90,120,240,500,1000]){
    const v=gestureVelocity();
    for(let i=0;i<=hz/5;i++){const t=i*1000/hz;v.push(t*.6,t*-.2,t);}
    const sample=v.release(200);
    near(sample.dx/sample.dt,.6);near(sample.dy/sample.dt,-.2);
    const glide=motionGlide(sample.dx,sample.dy,sample.dt,sample.age,400,1000);
    assert.ok(glide);
    let previous=0;
    for(let i=0;i<=glideDuration;i++){
      const f=motionFrame(glide,1000+i);assert.ok(f.dx>=previous);previous=f.dx;
    }
    near(motionFrame(glide,1180).dx,36);near(motionFrame(glide,1180).dy,-12);
    assert.deepEqual(motionFrame(glide,1180),motionFrame(glide,9000));
    assert.equal(motionFrame(glide,1180).active,false);
  }
});
test('静止、停顿、无效和乱序输入不产生虚假惯性，缩放单位一致',()=>{
  const v=gestureVelocity();
  v.push(0,0,0);v.push(20,0,20);v.push(20,0,80);v.push(20,0,110);
  let s=v.release(110);assert.equal(motionGlide(s.dx,s.dy,s.dt,s.age,400,0),null);
  v.clear();v.push(0,0,200);v.push(30,0,210);v.push(999,999,205);v.push(NaN,1,211);
  s=v.release(212);assert.equal(s.dx,30);assert.equal(s.dt,10);
  assert.equal(motionGlide(s.dx,s.dy,s.dt,81,400,0),null);
  const fast=motionGlide(s.dx,s.dy,s.dt,s.age,400,0);
  near(Math.hypot(fast.dx,fast.dy),84);
  v.push(60,0,400);s=v.release(400);assert.equal(s.dt,0);
  assert.equal(motionGlide(s.dx,s.dy,s.dt,s.age,400,0),null);
  assert.equal(wheelFactor(1,1,400),wheelFactor(16,0,400));
  near(wheelFactor(100,0,400)*wheelFactor(-100,0,400),1);
  assert.equal(wheelFactor(NaN,0,400),1);
});

test('共享方向键只返回四种真实位移，其他键及原型名不产生观察动作',()=>{
  assert.deepEqual(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].map(arrowDelta),[[-1,0],[1,0],[0,-1],[0,1]]);
  for(const key of ['Home','+','-','toString','constructor','__proto__',''])assert.equal(arrowDelta(key),undefined);
});
