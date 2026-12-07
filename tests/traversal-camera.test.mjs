import {universes} from '../src/content/universes.ts';
const journeyKinds=universes.map(u=>u.symbol);
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {brandKinds} from '../src/engine/brand-timeline.ts';
import {brandOptics} from '../src/engine/brand-choreography.ts';
import {blendDimensionOptics} from '../src/engine/dimension-lens.ts';
import {fusionPhase} from '../src/engine/brand-fusion-model.ts';
import {traversalFlight,traversalCamera} from '../src/engine/traversal-camera.ts';
const near=(a,b,t=1e-10)=>assert.ok(Math.abs(a-b)<t);
const zero=[0,0,0,0];
const scale=o=>1/(o.distance*Math.tan(o.fov*Math.PI/360));
function valid(route,base){
  const {eye,up,optics,flight}=route;
  assert.ok([...eye,...up,...flight,...Object.values(optics)].every(Number.isFinite));
  near(Math.hypot(...eye),optics.distance);
  near(Math.hypot(...up),1);
  near(eye.reduce((sum,x,k)=>sum+x*up[k],0),0);
  near(scale(optics),scale(base));
  near(optics.focus/optics.distance,base.focus/base.distance);
  assert.ok(eye[2]>.65*base.distance&&optics.fov<65&&optics.distance>=.79*base.distance-1e-10);
}
test('六章真实相机路径、独立姿态及端点，六画幅连续可逆',()=>{
  assert.equal(new Set(brandKinds.map(kind=>traversalFlight(kind,.5).join(':'))).size,6);
  for(const kind of brandKinds)for(const aspect of [.35,.65,1,1.33,1.8,3]){
    let last;
    for(let i=0;i<=1000;i++){
      const p=i/1000,base=brandOptics(kind,p,aspect),flight=traversalFlight(kind,p),route=traversalCamera(base,flight);
      valid(route,base);
      if(last)assert.ok(route.eye.every((x,k)=>Math.abs(x-last[k])<.05));
      assert.deepEqual(route,traversalCamera(base,traversalFlight(kind,p)));
      if(i===0||i===1000){assert.deepEqual(flight,zero);assert.deepEqual(route.optics,base);}
      last=route.eye;
    }
    assert.deepEqual(traversalFlight(kind,NaN),zero);
    const a=traversalFlight(kind,.0001),b=traversalFlight(kind,.9999);
    assert.ok([...a,...b].every(x=>Math.abs(x)<1e-7));
  }
});
test('五段跨星域真实航行保持匹配剪辑端点和中心投影尺度',()=>{
  const signatures=new Set();
  for(let i=0;i<5;i++){
    const kind=journeyKinds[i],target=journeyKinds[i+1];
    signatures.add(traversalFlight(kind,.5,target).join(':'));
    for(const aspect of [.35,.65,1,1.33,1.8,3]){
      const a=brandOptics(kind,1,aspect),b=brandOptics(target,1,aspect);
      let last;
      for(let j=0;j<=1000;j++){
        const p=j/1000,base=blendDimensionOptics(a,b,fusionPhase(p).mix),flight=traversalFlight(kind,p,target),route=traversalCamera(base,flight);
        valid(route,base);
        if(last)assert.ok(route.eye.every((x,k)=>Math.abs(x-last[k])<.05));
        last=route.eye;
        if(j===0||j===1000)assert.deepEqual(route.optics,j===0?a:b);
      }
    }
  }
  assert.equal(signatures.size,5);
});
test('手动观察完全接管导演轨迹，复位和反向读取不积累状态',()=>{
  for(const kind of brandKinds)for(let i=0;i<=1000;i++){
    const p=i/1000,base=brandOptics(kind,p,1,true);
    const auto=traversalFlight(kind,p);
    const manual=traversalFlight(kind,p,undefined,true);
    assert.deepEqual(manual,zero);
    const result=traversalCamera(base,manual);
    assert.deepEqual(result.eye,[0,0,base.distance]);assert.deepEqual(result.up,[0,1,0]);assert.deepEqual(result.optics,base);
    traversalFlight(kind,1-p,undefined,true);
    assert.deepEqual(traversalFlight(kind,p),auto);
  }
});
