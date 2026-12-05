import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { brandKinds, brandShot, brandOptics, brandShotStops, brandOrigin, writeBrandParticle,cinemaFraming,blendFraming,framingOffset } from '../src/engine/brand-choreography.ts';

test('六章镜头独立且连续，粒子汇聚和实体成形单调可逆',()=>{
  assert.equal(new Set(brandKinds.map(kind=>JSON.stringify(brandShot(kind,.35)))).size,6);
  for(const kind of brandKinds){
    let prev=brandShot(kind,0);
    assert.equal(prev.gather,0);assert.equal(prev.solid,0);assert.equal(prev.dust,1);
    for(let i=1;i<=1000;i++){
      const p=i/1000, shot=brandShot(kind,p);
      assert.deepEqual(shot,brandShot(kind,p));
      assert.ok(Object.values(shot).every(Number.isFinite));
      assert.ok(shot.gather>=prev.gather-1e-12&&shot.solid>=prev.solid-1e-12);
      assert.ok(shot.gather<=1&&shot.solid<=1&&shot.dust>=0&&shot.dust<=1);
      assert.ok(Math.abs(shot.yaw-prev.yaw)<.015&&Math.abs(shot.distance-prev.distance)<.02);
      prev=shot;
    }
    assert.equal(prev.gather,1);assert.equal(prev.solid,1);assert.equal(prev.dust,0);
    assert.deepEqual(brandShot(kind,NaN),brandShot(kind,0));
    assert.deepEqual(brandShot(kind,10),brandShot(kind,1));
  }
});

test('192 个粒子在六种起源和真实目标间可逆汇聚，无越界或异常数值',()=>{
  const count=192,out=new Float32Array(3);
  const target=[.72,-.62,.91];
  for(const kind of brandKinds){
    for(let i=0;i<count;i++){
      const origin=brandOrigin(kind,i,count);
      assert.deepEqual(origin,brandOrigin(kind,i,count));
      for(const g of [0,.1,.25,.5,.75,.95,1,.5,0]){
        writeBrandParticle(out,0,origin,...target,g,i);
        assert.ok([...out].every(v=>Number.isFinite(v)&&Math.abs(v)<=2.5));
        if(g===0) origin.forEach((v,j)=>assert.ok(Math.abs(out[j]-v)<1e-6));
        if(g===1) target.forEach((v,j)=>assert.ok(Math.abs(out[j]-v)<1e-6));
      }
    }
  }
});

test('镜头跨非极值关键帧连续运镜，且所有通道保持关键帧范围',()=>{
  for(const kind of brandKinds){
    for(let j=0;j<3;j++){
      const a=brandShot(kind,brandShotStops[j]),b=brandShot(kind,brandShotStops[j+1]);
      for(let i=0;i<=200;i++){
        const p=brandShotStops[j]+(brandShotStops[j+1]-brandShotStops[j])*i/200;
        const shot=brandShot(kind,p);
        for(const k of ['distance','yaw','pitch','roll'])assert.ok(shot[k]>=Math.min(a[k],b[k])-1e-9&&shot[k]<=Math.max(a[k],b[k])+1e-9);
      }
    }
    for(const p of brandShotStops.slice(1,-1)){
      const h=.00001,a=brandShot(kind,p-h),b=brandShot(kind,p),c=brandShot(kind,p+h);
      for(const k of ['distance','yaw','pitch','roll'])assert.ok(Math.abs((b[k]-a[k])/h-(c[k]-b[k])/h)<.01);
      assert.ok((c.distance-a.distance)/(2*h)<-.1);
    }
  }
});
test('六章动态视场、焦平面与短边构图补偿可逆且观察模式独立',()=>{
  for(const kind of brandKinds)for(const aspect of [.5,1,1.7,2.5]){
    const start=brandOptics(kind,0,aspect),end=brandOptics(kind,1,aspect);
    assert.equal(start.fov,end.fov);assert.equal(start.distance,start.focus);assert.equal(end.distance,end.focus);
    for(let i=0;i<=200;i++){
      const p=i/200,o=brandOptics(kind,p,aspect),view=brandOptics(kind,p,aspect,true);
      assert.deepEqual(o,brandOptics(kind,p,aspect));
      assert.ok(o.fov>=25&&o.fov<=45&&Math.abs(o.focus-o.distance)<=.56);
      assert.ok(Math.abs(o.distance*Math.tan(o.fov*Math.PI/360)*Math.min(1,aspect)-brandShot(kind,p).distance*Math.tan(17*Math.PI/180))<1e-10);
      assert.equal(view.fov,start.fov);assert.equal(view.distance,view.focus);assert.equal(view.filmOffset,0);
    }
    assert.notEqual(brandOptics(kind,.5,aspect).fov,start.fov);
  }
});

test('真实 PerspectiveCamera 偏轴投影与背景 NDC 中心一致，中心焦平面尺度不漂移',()=>{
  const camera=new PerspectiveCamera(36,1,.1,30);
  camera.position.z=6;camera.updateMatrixWorld(true);
  for(const [w,h] of [[390,844],[900,600],[1600,900]])for(const kind of brandKinds){
    const frame=cinemaFraming(kind,.5,w/h),[x,y]=framingOffset(frame,w,h);
    camera.clearViewOffset();camera.aspect=w/h;camera.updateProjectionMatrix();
    const before=new Vector3(.5,.5,0).project(camera);
    camera.setViewOffset(w,h,x,y,w,h);
    const center=new Vector3().project(camera),point=new Vector3(.5,.5,0).project(camera);
    assert.ok(Math.abs(center.x-frame[0])<1e-12&&Math.abs(center.y-frame[1])<1e-12);
    assert.ok(Math.abs(point.x-center.x-before.x)<1e-12&&Math.abs(point.y-center.y-before.y)<1e-12);
  }
});
