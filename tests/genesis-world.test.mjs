import {test} from 'node:test';
import assert from 'node:assert/strict';
import {brandKinds} from '../src/engine/brand-timeline.ts';
import {worldForm,worldLandmarkCount,worldLandmark,writeWorldLandmarks} from '../src/engine/genesis-world.ts';
test('六种场域参数与 56 个空间标志连续、独立且确定性复现',()=>{
  assert.equal(new Set(brandKinds.map(k=>worldForm(k,.5).join(':'))).size,6);
  assert.equal(new Set(brandKinds.map(k=>worldLandmark(k,17,.5).join(':'))).size,6);
  for(const kind of brandKinds){
    assert.deepEqual(worldForm(kind,NaN),worldForm(kind,0));
    let previous=new Float32Array(worldLandmarkCount*3);
    writeWorldLandmarks(previous,kind,0);
    for(let i=0;i<=1000;i++){
      const p=i/1000,form=worldForm(kind,p),out=new Float32Array(previous.length);
      writeWorldLandmarks(out,kind,p);
      assert.ok(form.every(Number.isFinite)&&form[0]>.8&&form[0]<1.5&&form.slice(1).every(v=>v>0&&v<=1));
      assert.ok(out.every((v,j)=>Number.isFinite(v)&&Math.abs(v)<=3&&Math.abs(v-previous[j])<.02));
      previous=out;
    }
    assert.notDeepEqual(worldLandmark(kind,17,0),worldLandmark(kind,17,1));
  }
});
test('五组世界融合端点精确，固定缓冲复用且逆序求值不依赖历史',()=>{
  const a=new Float32Array(worldLandmarkCount*3),b=new Float32Array(a.length),out=new Float32Array(a.length),again=new Float32Array(a.length);
  for(let i=0;i<brandKinds.length-1;i++){
    const from=brandKinds[i],to=brandKinds[i+1];
    writeWorldLandmarks(a,from,1);writeWorldLandmarks(b,to,1);
    writeWorldLandmarks(out,from,1,to,0);assert.deepEqual(out,a);
    writeWorldLandmarks(out,from,1,to,1);assert.deepEqual(out,b);
    for(let j=0;j<=100;j++){
      const p=j/100;writeWorldLandmarks(out,from,1,to,p);
      writeWorldLandmarks(again,from,1,to,1-p);writeWorldLandmarks(again,from,1,to,p);
      assert.deepEqual(out,again);
      assert.ok(out.every((v,k)=>Math.abs(v-(a[k]+(b[k]-a[k])*p))<4e-7));
    }
  }
});

test('环形标志不重复首尾节点，双星桥初始保持分离',()=>{
  for(const kind of ['orbit','time','connection'])for(const p of [0,.5,1]){
    const out=new Float32Array(worldLandmarkCount*3);writeWorldLandmarks(out,kind,p);
    const points=Array.from({length:worldLandmarkCount},(_,i)=>Array.from(out.slice(i*3,i*3+3),x=>Math.round(x*1e5)).join(':'));
    assert.equal(new Set(points).size,worldLandmarkCount);
  }
  for(let i=48;i<56;i++)assert.ok(Math.abs(worldLandmark('connection',i,0)[0])>=1.4);
  assert.ok(Math.abs(worldLandmark('connection',51,1)[0])<.25);
});
