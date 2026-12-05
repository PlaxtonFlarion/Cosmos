import { test } from 'node:test';
import assert from 'node:assert/strict';
import { brandKinds } from '../src/engine/brand-choreography.ts';
import { brandWorlds, brandAct, cinemaLight } from '../src/engine/brand-world.ts';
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
