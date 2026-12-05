import {test} from 'node:test';
import assert from 'node:assert/strict';
import {atlasPoint,atlasHome,atlasTurn,atlasZoom,atlasFocus,atlasFlight,atlasRoutePoint,atlasRouteFlight,routeProgress,atlasProjector,projectAtlas} from '../src/engine/atlas-space.ts';
const points=[[18,29],[50,18],[82,29],[82,70],[50,79],[18,70]].map(([x,y],i)=>atlasPoint(x,y,i));
test('六星域深度不同，初始投影保留阅读环与窄屏可点击空间',()=>{
  assert.equal(new Set(points.map(p=>p[2])).size,6);
  for(const [w,h] of [[320,310],[390,400],[768,460],[1200,520]]){
    const projected=points.map(p=>projectAtlas(p,atlasHome(),w,h));
    for(const p of projected)assert.ok(p.x>35&&p.x<w-35&&p.y>30&&p.y<h-44);
    for(let i=0;i<projected.length;i++)for(let j=i+1;j<projected.length;j++)assert.ok(Math.hypot(projected[i].x-projected[j].x,projected[i].y-projected[j].y)>53);
  }
});
test('航行曲线可中断、连续且有限，直接拖动不积累漂移',()=>{
  const start=atlasHome();
  assert.equal(atlasTurn(start,10000,10000,300).yaw,.48);
  assert.equal(atlasTurn(start,10000,10000,300).pitch,.34);
  assert.equal(atlasTurn(start,NaN,0,300),start);
  for(const point of points){
    const target=atlasFocus(point);
    assert.deepEqual(atlasFlight(start,target,0),start);
    for(let i=0;i<=1000;i++){
      const view=atlasFlight(start,target,i/1000);
      assert.ok(Object.values(view).every(Number.isFinite));
      const p=projectAtlas(point,view,390,400);
      assert.ok(p.x>0&&p.x<390&&p.y>0&&p.y<400);
    }
    const end=atlasFlight(start,target,1);
    for(const key of Object.keys(end))assert.ok(Math.abs(end[key]-target[key])<1e-12);
  }
});

test('五段空间航线精确经过星域、共享切线且镜头连续接管',()=>{
  for(let leg=0;leg<5;leg++){
    assert.deepEqual(atlasRoutePoint(points,leg,0),points[leg]);
    assert.deepEqual(atlasRoutePoint(points,leg,1),points[leg+1]);
    const from=atlasFocus(points[leg]),to=atlasFocus(points[leg+1]);
    assert.deepEqual(atlasRouteFlight(points,leg,from,0),from);
    assert.deepEqual(atlasRouteFlight(points,leg,from,1),to);
    let previous=from;
    for(let i=0;i<=1000;i++){
      const p=i/1000,camera=atlasRouteFlight(points,leg,from,p),beacon=atlasRoutePoint(points,leg,routeProgress(p));
      assert.ok(Object.values(camera).every(Number.isFinite));
      assert.ok(Object.keys(camera).every(k=>Math.abs(camera[k]-previous[k])<.01));
      assert.ok(camera.zoom>=.96&&camera.zoom<=1.08);
      const projected=projectAtlas(beacon,camera,320,310);
      assert.ok(projected.x>0&&projected.x<320&&projected.y>0&&projected.y<310);
      previous=camera;
    }
    if(leg<4){
      const eps=1e-5,join=points[leg+1],left=atlasRoutePoint(points,leg,1-eps),right=atlasRoutePoint(points,leg+1,eps);
      join.forEach((v,k)=>assert.ok(Math.abs((v-left[k])/eps-(right[k]-v)/eps)<.001));
    }
    const interrupted=atlasRouteFlight(points,leg,atlasTurn(from,100,-40,320),.46);
    assert.deepEqual(atlasRouteFlight(points,leg,interrupted,0),interrupted);
  }
});

test('星图缩放连续可逆、边界有界，不改变空间姿态',()=>{
  const camera=atlasTurn(atlasHome(),15,-10,320);
  const zoom=atlasZoom(camera,1.2);
  assert.equal(zoom.zoom,1.2);
  assert.ok(Math.abs(atlasZoom(zoom,1/1.2).zoom-1)<1e-12);
  assert.equal(atlasZoom(camera,100).zoom,1.25);
  assert.equal(atlasZoom(camera,.001).zoom,.8);
  assert.equal(atlasZoom(camera,NaN),camera);
  for(const k of ['yaw','pitch','x','y'])assert.equal(zoom[k],camera[k]);
});

test('帧内复用投影等价于原逐点计算，闭包保留相机快照',()=>{
  function baseline([x,y,z],camera,w,h){
    const cy=Math.cos(camera.yaw),sy=Math.sin(camera.yaw),cp=Math.cos(camera.pitch),sp=Math.sin(camera.pitch);
    const rx=x*cy+z*sy,rz=-x*sy+z*cy,ry=y*cp-rz*sp,depth=y*sp+rz*cp;
    const perspective=7/Math.max(2.8,7-depth),scale=Math.min(w/5.8,h/3.6)*camera.zoom*perspective;
    return {x:w/2+(rx-camera.x)*scale,y:h/2-(ry-camera.y)*scale,depth,perspective};
  }
  for(const [w,h] of [[320,310],[390,400],[768,460],[1200,520]])for(let i=0;i<=100;i++){
    const camera=atlasRouteFlight(points,i%5,atlasHome(),i/100),project=atlasProjector(camera,w,h);
    for(const point of [...points,[0,0,0],atlasRoutePoint(points,i%5,i/100)])assert.deepEqual(project(point),baseline(point,camera,w,h));
    const before=project(points[0]);camera.yaw+=.1;assert.deepEqual(project(points[0]),before);
  }
});
