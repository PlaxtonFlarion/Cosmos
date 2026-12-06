import {test} from 'node:test';
import assert from 'node:assert/strict';
import {horizonConstellationAt as at,horizonEventAt as eventAt} from '../src/engine/horizon-constellation.ts';

test('瞬息星座按两组错峰形成、驻留、消隐，循环边界完全透明',()=>{
  assert.deepEqual(at(0),[0,0,0]);
  for(const start of [6,24,42,60]){
    const group=((start-6)/18)%2;
    assert.deepEqual(at(start),[group,0,0]);
    assert.deepEqual(at(start+3),[group,1,1]);
    assert.deepEqual(at(start+6),[group,1,1]);
    assert.deepEqual(at(start+9),[group,1,0]);
    assert.deepEqual(at(start+17.99),[group,1,0]);
  }
  for(let i=0;i<=3600;i++){
    const t=6+i/100;
    const [group,progress,opacity]=at(t);
    assert.ok(group===0||group===1);
    assert.ok(progress>=0&&progress<=1&&opacity>=0&&opacity<=1);
    const next=at(t+.0001);
    assert.ok(Math.abs(next[2]-opacity)<.001);
    assert.deepEqual(at(t,true),[0,0,0]);
  }
  for(const t of [NaN,Infinity,-Infinity,-1])assert.deepEqual(at(t),[0,0,0]);
});

test('深空天象只在星座静默期出现，边界透明且减少动效关闭',()=>{
  for(let i=0;i<=21600;i++){
    const t=i/100;
    const [progress,opacity,side]=eventAt(t);
    assert.ok(progress>=0&&progress<=1&&opacity>=0&&opacity<=1);
    assert.ok(side===0||side===1);
    if(opacity>0)assert.equal(at(t)[2],0);
    assert.ok(Math.abs(opacity-eventAt(t+.0001)[1])<.001);
    assert.deepEqual(eventAt(t,true),[0,0,0]);
  }
  for(const start of [16,36,89,124,144,197]){
    assert.deepEqual(eventAt(start),[0,0,0]);
    assert.equal(eventAt(start+1.5)[1],1);
    assert.deepEqual(eventAt(start+3),[0,0,0]);
  }
  for(const t of [NaN,Infinity,-Infinity,-1])assert.deepEqual(eventAt(t),[0,0,0]);
});
