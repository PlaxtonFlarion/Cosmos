import {test} from 'node:test';
import assert from 'node:assert/strict';
import {horizonConstellationAt as at} from '../src/engine/horizon-constellation.ts';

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
