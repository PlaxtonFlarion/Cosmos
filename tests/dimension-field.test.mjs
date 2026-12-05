import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dimensionField} from '../src/engine/dimension-field.ts';
const kinds=['orbit','light','time','space','mind','connection'];
test('六章尺度权重分割、连续焦域迁移与缩放可逆',()=>{
  for(const kind of kinds)for(const zoom of [.7,.85,1,1.3,1.8]){
    let previous=dimensionField(kind,0,zoom);
    for(let i=0;i<=1000;i++){
      const p=i/1000,f=dimensionField(kind,p,zoom),[far,mid,near,z]=f.weights;
      assert.ok(Math.abs(far+mid+near-1)<1e-12);
      assert.ok([far,mid,near].every(v=>v>=0&&v<=1));assert.equal(z,zoom);
      assert.ok(f.space.every(v=>Number.isFinite(v)&&v>.7&&v<1.5));
      assert.ok(f.weights.every((v,j)=>Math.abs(v-previous.weights[j])<.006));
      assert.ok(f.space.every((v,j)=>Math.abs(v-previous.space[j])<.002));
      assert.deepEqual(f,dimensionField(kind,p,zoom));previous=f;
      const wide=dimensionField(kind,p,.7),close=dimensionField(kind,p,1.8);
      assert.ok(wide.weights[0]>=close.weights[0]&&wide.weights[2]<=close.weights[2]);
    }
    const start=dimensionField(kind,0),mid=dimensionField(kind,.5),end=dimensionField(kind,1);
    assert.ok(start.weights[0]>.8&&mid.weights[1]===1&&end.weights[2]>.8);
  }
  assert.deepEqual(dimensionField('orbit',NaN,NaN),dimensionField('orbit',0,1));
});
test('五组跨世界场域混合端点精确且保持连续深度，六套空间签名独立',()=>{
  assert.equal(new Set(kinds.map(k=>dimensionField(k,.5).space.join(':'))).size,6);
  for(let i=0;i<5;i++){
    const a=kinds[i],b=kinds[i+1];
    assert.deepEqual(dimensionField(a,1,1,b,0),dimensionField(a,1));
    assert.deepEqual(dimensionField(a,1,1,b,1),dimensionField(b,1));
    let previous=dimensionField(a,1);
    for(let j=0;j<=1000;j++){
      const p=j/1000,f=dimensionField(a,1,1,b,p);
      assert.ok(f.space.every((v,k)=>Math.abs(v-previous.space[k])<.002));
      assert.deepEqual(f.weights,previous.weights);
      assert.deepEqual(f,dimensionField(a,1,1,b,p));previous=f;
    }
  }
});
