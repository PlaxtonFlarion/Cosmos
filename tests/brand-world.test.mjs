import {universes} from '../src/content/universes.ts';
const journeyKinds=universes.map(u=>u.symbol);
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { brandKinds } from '../src/engine/brand-choreography.ts';
import { brandWorlds, brandAct, cinemaLight, cinemaDepth, surfaceLight, cinemaRig, blendRig } from '../src/engine/brand-world.ts';
import { createBrandCache } from '../src/engine/brand-cache.ts';

test('六章光谱与材质参数各自独立且有限，四幕字幕可逆定位',()=>{
  assert.deepEqual(Object.keys(brandWorlds),[...brandKinds]);
  assert.equal(new Set(Object.values(brandWorlds).map(w=>w.mode)).size,6);
  assert.equal(new Set(Object.values(brandWorlds).map(w=>w.accent)).size,6);
  for(const world of Object.values(brandWorlds)){
    assert.match(world.accent,/^#[a-f0-9]{6}$/);
    assert.ok(world.key.every(Number.isFinite)&&Math.hypot(...world.key)>0);
    for(const n of [world.roughness,world.brush,world.film]) assert.ok(n>=0&&n<=1);
  }
  let previous=0;
  for(let i=0;i<=1200;i++){
    const act=brandAct(i/1200);
    assert.ok(act>=previous&&act<=3);
    assert.equal(act,brandAct(i/1200));
    previous=act;
  }
  assert.deepEqual([0,.27,.66,1].map(brandAct),[0,1,2,3]);
  assert.equal(brandAct(NaN),0);
});

test('相邻模型切换复用资源，缓存上限为二，清空时完整释放',()=>{
  const made=[],released=[];
  const cache=createBrandCache(key=>{const value={key};made.push(value);return value;},value=>released.push(value));
  const a=cache.get('orbit'),b=cache.get('light');
  assert.equal(cache.get('orbit'),a);
  const c=cache.get('time');
  assert.deepEqual(released,[b]);
  assert.equal(cache.get('orbit'),a);
  cache.clear();cache.clear();
  assert.equal(made.length,3);
  assert.equal(new Set(released).size,3);
  assert.equal(released.length,3);
  assert.ok(released.includes(c)&&released.includes(a));
});

test('六章电影光照曲线有界、可逆，形成后减雾且保留独立材质参数',()=>{
  const profiles=Object.values(brandWorlds).map(world=>world.cinema.join(':'));
  assert.equal(new Set(profiles).size,6);
  for(const kind of brandKinds){
    const start=cinemaLight(kind,0),end=cinemaLight(kind,1);
    assert.ok(end[0]>start[0]&&end[1]<start[1]);
    assert.ok(cinemaLight(kind,.5)[2]>start[2]);
    for(let i=0;i<=1000;i++){
      const result=cinemaLight(kind,i/1000);
      assert.ok(result.every(Number.isFinite));
      assert.ok(result[0]>=.7&&result[0]<=1.4);
      assert.ok(result.slice(1).every(v=>v>=0&&v<=1));
      assert.deepEqual(cinemaLight(kind,i/1000),result);
    }
    assert.deepEqual(cinemaLight(kind,NaN),start);
    assert.deepEqual(cinemaLight(kind,99),end);
  }
});

test('六章远近层逆投影、散射及进度复现有界且各自独立',()=>{
  assert.equal(new Set(brandKinds.map(k=>cinemaDepth(k,.5,6).join(':'))).size,6);
  for(const kind of brandKinds){
    const start=cinemaDepth(kind,0,6),end=cinemaDepth(kind,1,6);
    assert.deepEqual(start,end);
    assert.ok(cinemaDepth(kind,.5,6)[2]>start[2]);
    for(const d of [3,5.8,10,60,120]){
      for(let i=0;i<=200;i++){
        const p=i/200,v=cinemaDepth(kind,p,d);
        assert.deepEqual(v,cinemaDepth(kind,p,d));
        assert.ok(v.every(Number.isFinite));
        assert.ok(v[0]>1&&v[0]<=2.2&&v[1]>=.45-1e-12&&v[1]<1);
        assert.ok(v[2]>=0&&v[2]<=1&&v[3]>=.65&&v[3]<=1);
      }
    }
    const close=cinemaDepth(kind,.5,3),far=cinemaDepth(kind,.5,30);
    assert.ok(close[0]>far[0]&&close[1]<far[1]);
    assert.deepEqual(cinemaDepth(kind,NaN,NaN),cinemaDepth(kind,0,5.8));
  }
});

test('六章微表面参数独立、可逆且结晶能量在终点消退',()=>{
  assert.equal(new Set(brandKinds.map(k=>surfaceLight(k,.5).join(':'))).size,6);
  for(const kind of brandKinds){
    const start=surfaceLight(kind,0),end=surfaceLight(kind,1);
    assert.equal(start[3],0);assert.equal(end[3],0);assert.ok(end[2]>start[2]);
    for(let i=0;i<=1000;i++){
      const v=surfaceLight(kind,i/1000);
      assert.ok(v.every(Number.isFinite)&&v[0]>0&&Math.abs(v[1])<Math.PI&&v[2]>=0&&v[2]<=1&&v[3]>=0&&v[3]<=1);
      assert.deepEqual(v,surfaceLight(kind,i/1000));
    }
    assert.deepEqual(surfaceLight(kind,NaN),start);
  }
});

test('六章动态摄影灯光单位向量、可逆、融合端点一致',()=>{
  for(const kind of brandKinds){
    const start=cinemaRig(kind,0),end=cinemaRig(kind,1);
    assert.deepEqual(start,end);
    assert.notDeepEqual(cinemaRig(kind,.5),start);
    assert.deepEqual(cinemaRig(kind,NaN),start);
    for(let i=0;i<=1000;i++){
      const rig=cinemaRig(kind,i/1000);
      assert.ok(Math.abs(Math.hypot(...rig.slice(0,3))-1)<1e-12);
      assert.ok(rig[3]>0&&rig[3]<1);
      assert.deepEqual(rig,cinemaRig(kind,i/1000));
    }
  }
  for(let i=0;i<brandKinds.length-1;i++){
    const a=cinemaRig(journeyKinds[i],1),b=cinemaRig(journeyKinds[i+1],1);
    assert.deepEqual(blendRig(a,b,0),a);assert.deepEqual(blendRig(a,b,1),b);
    for(let j=0;j<=1000;j++){
      const p=j/1000,v=blendRig(a,b,p),rev=blendRig(b,a,1-p);
      assert.ok(Math.abs(Math.hypot(...v.slice(0,3))-1)<1e-12);
      assert.ok(v.every((n,k)=>Math.abs(n-rev[k])<1e-12));
    }
  }
});

test('成组预约保留已缓存目标、创建前释放非目标，活动资源从不超过二',()=>{
  const live=new Set(),released=[];
  const cache=createBrandCache(key=>{const entry={key};live.add(entry);assert.ok(live.size<=2);return entry;},entry=>{assert.ok(live.delete(entry));released.push(entry.key);});
  const b=cache.get('light');cache.get('time');
  const [a,target]=cache.acquire(['orbit','light']);
  assert.equal(target,b);assert.deepEqual(released,['time']);
  assert.equal(cache.size,2);assert.equal(cache.get('orbit'),a);
  assert.throws(()=>cache.acquire(['orbit','orbit']));
  assert.throws(()=>cache.acquire(['orbit','light','space']));
  for(let i=0;i<1000;i++)cache.acquire(i%2?['time','space']:['orbit','light']);
  cache.clear();cache.clear();assert.equal(live.size,0);assert.equal(cache.size,0);
});
