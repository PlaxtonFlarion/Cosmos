import {test} from 'node:test';
import assert from 'node:assert/strict';
import {atlasPoint,atlasHome,atlasTurn,atlasFocus,atlasFlight,projectAtlas} from '../src/engine/atlas-space.ts';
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
