import {test} from 'node:test';
import assert from 'node:assert/strict';
import {worldProtection,architectureMaterial} from '../src/engine/genesis-composition.ts';
const kinds=['orbit','light','time','space','mind','connection'];
test('保护区随真实投影中心、焦距、距离与缩放变化，六种画幅有界',()=>{
  for(const aspect of [.35,.65,1,1.33,1.8,3])for(const zoom of [.7,1,1.8])for(let i=0;i<=100;i++){
    const p=i/100,center=[-.15*Math.sin(p*Math.PI),.05],d=8-2*p;
    const f=1/Math.tan(34*Math.PI/360),x=f*zoom/aspect,y=f*zoom;
    const v=worldProtection(center,d,x,y,p);
    assert.deepEqual(v.slice(0,2),center);
    assert.ok(v.every(Number.isFinite)&&v.slice(2).every(n=>n>=.06&&n<=1.5));
    const near=worldProtection(center,d*.8,x,y,p);
    assert.ok(near[2]>=v[2]&&near[3]>=v[3]);
    const wider=worldProtection(center,d,x*1.2,y*1.2,p);
    assert.ok(wider[2]>=v[2]&&wider[3]>=v[3]);
    const radius=1.02+.42*p*p*(3-2*p);
    assert.ok(Math.abs(v[2]-Math.max(.06,Math.min(1.5,x*radius/d)))<1e-12);
  }
  assert.ok(worldProtection([NaN,NaN],NaN,NaN,NaN,NaN).every(Number.isFinite));
});
test('六种独立建筑材质，五组混合端点精确、连续且可逆',()=>{
  assert.equal(new Set(kinds.map(k=>architectureMaterial(k).join(':'))).size,6);
  for(let i=0;i<5;i++){
    const a=architectureMaterial(kinds[i]),b=architectureMaterial(kinds[i+1]);
    assert.deepEqual(architectureMaterial(kinds[i],kinds[i+1],0),a);
    assert.deepEqual(architectureMaterial(kinds[i],kinds[i+1],1),b);
    let previous=a;
    for(let j=0;j<=1000;j++){
      const p=j/1000,v=architectureMaterial(kinds[i],kinds[i+1],p);
      assert.ok(v.every((n,k)=>Math.abs(n-previous[k])<.02));
      assert.ok(v[0]>=8&&v[0]<=24&&v.slice(1).every(n=>n>=0&&n<=1));
      assert.deepEqual(v,architectureMaterial(kinds[i],kinds[i+1],p));previous=v;
    }
  }
});
