import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dimensionLens,dimensionLensFromField,blendDimensionOptics} from '../src/engine/dimension-lens.ts';
import {brandKinds} from '../src/engine/brand-timeline.ts';
import {brandOptics} from '../src/engine/brand-choreography.ts';
import {dimensionField} from '../src/engine/dimension-field.ts';
test('六章焦域连续、视差有界、随尺度正向推进且可逆',()=>{
  for(const kind of brandKinds)for(const zoom of [.7,1,1.8])for(const distance of [4,6,12,24]){
    let last=dimensionLens(kind,0,zoom,distance,distance);
    for(let i=0;i<=1000;i++){
      const p=i/1000,v=dimensionLens(kind,p,zoom,distance,distance);
      assert.ok(v.every(Number.isFinite));
      assert.ok(v[0]>=.5&&v[1]>0&&v[2]>.9&&v[2]<=1.15&&v[3]>=-.24&&v[3]<=.28);
      assert.ok(v.every((x,j)=>Math.abs(x-last[j])<.025));
      assert.ok(v[0]<=last[0]+1e-12&&v[1]>=last[1]-1e-12);
      assert.deepEqual(v,dimensionLens(kind,p,zoom,distance,distance));
      last=v;
    }
    const far=dimensionLens(kind,.5,.7,distance,distance),near=dimensionLens(kind,.5,1.8,distance,distance);
    assert.ok(far[0]>near[0]&&far[1]<near[1]&&far[2]>near[2]&&far[3]<near[3]);
    assert.deepEqual(dimensionLens(kind,.5,1,distance,distance).filter((_,i)=>i!==1),[distance,1,0]);
  }
  assert.ok(dimensionLens('orbit',NaN,NaN,NaN,NaN).every(Number.isFinite));
});
test('五组跨世界焦域精确端点、焦距插值与逆向求值',()=>{
  for(let i=0;i<5;i++){
    const a=brandKinds[i],b=brandKinds[i+1];
    assert.deepEqual(dimensionLens(a,1,1,6,6,b,0),dimensionLens(a,1,1,6,6));
    assert.deepEqual(dimensionLens(a,1,1,7,7,b,1),dimensionLens(b,1,1,7,7));
    let last=dimensionLens(a,1,1,6,6);
    for(let j=0;j<=1000;j++){
      const p=j/1000,v=dimensionLens(a,1,1,6+p,6+p,b,p);
      assert.ok(v.every((x,k)=>Math.abs(x-last[k])<.005));
      assert.deepEqual(v,dimensionLens(a,1,1,6+p,6+p,b,p));last=v;
    }
  }
});

test('共享焦域入口与原入口精确相同，缩放恢复不依赖前一帧',()=>{
  for(const kind of brandKinds)for(const aspect of [.35,.65,1,1.8,3])for(let i=0;i<=100;i++){
    const p=i/100,o=brandOptics(kind,p,aspect,true);
    const baseline=dimensionLens(kind,p,1,o.distance,o.focus);
    for(const zoom of [.7,1.8,1]){
      const weights=dimensionField(kind,p,zoom).weights;
      assert.deepEqual(dimensionLensFromField(kind,weights,o.distance,o.focus),dimensionLens(kind,p,zoom,o.distance,o.focus));
    }
    assert.deepEqual(dimensionLens(kind,p,1,o.distance,o.focus),baseline);
  }
});
test('五组实际跨章镜头在六种画幅内投影倍率单调，无额外尺度呼吸',()=>{
  const magnification=o=>1/(o.distance*Math.tan(o.fov*Math.PI/360));
  for(let i=0;i<5;i++)for(const aspect of [.35,.65,1,1.33,1.8,3]){
    const a=brandOptics(brandKinds[i],1,aspect),b=brandOptics(brandKinds[i+1],1,aspect);
    assert.deepEqual(blendDimensionOptics(a,b,0),a);
    assert.deepEqual(blendDimensionOptics(a,b,1),b);
    const start=magnification(a),end=magnification(b);
    for(let j=0;j<=1000;j++){
      const p=j/1000,o=blendDimensionOptics(a,b,p),m=magnification(o);
      assert.ok(Object.values(o).every(Number.isFinite));
      assert.ok(Math.abs(m-start*Math.exp(Math.log(end/start)*p))<1e-12);
      assert.ok(m>=Math.min(start,end)-1e-12&&m<=Math.max(start,end)+1e-12);
      assert.ok(Math.abs(o.focus/o.distance-1)<1e-12);
      const reverse=blendDimensionOptics(b,a,1-p);
      for(const key of ['fov','distance','focus','filmOffset'])assert.ok(Math.abs(o[key]-reverse[key])<1e-10);
    }
  }
});
