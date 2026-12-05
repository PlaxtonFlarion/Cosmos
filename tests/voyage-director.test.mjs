import {test} from 'node:test';
import assert from 'node:assert/strict';
import {brandKinds,brandShotStops} from '../src/engine/brand-timeline.ts';
import {directorPhase,directorTime,shotDurations,createVoyageDirector} from '../src/engine/voyage-director.ts';
test('六章独立分镜时长、关键帧停靠、可逆时间映射',()=>{
  assert.equal(new Set(Object.values(shotDurations).map(d=>d.join(','))).size,6);
  for(const kind of brandKinds){
    const d=shotDurations[kind],total=d.reduce((a,b)=>a+b,0);
    assert.deepEqual([0,d[0],d[0]+d[1],total].map(ms=>directorPhase(kind,ms)),[...brandShotStops]);
    let previous=0;
    for(let i=0;i<=1000;i++){
      const p=i/1000,t=directorTime(kind,p),actual=directorPhase(kind,t);
      assert.ok(t>=previous&&t<=total&&Math.abs(p-actual)<1e-8);previous=t;
    }
    assert.equal(directorPhase(kind,NaN),0);
    assert.equal(directorTime(kind,Infinity),0);
  }
});
test('唯一播放所有者、暂停续播、超长帧及终点重播',()=>{
  const d=createVoyageDirector();
  assert.equal(d.start('a','orbit',.42),.42);
  assert.ok(Math.abs(d.tick('a',100)-.42)<1e-8);
  const next=d.tick('a',100000);
  assert.ok(next>.42&&next<.45);
  d.start('b','light',.66);
  assert.equal(d.owns('a'),false);assert.equal(d.tick('a',100001),null);
  assert.equal(d.pause('a'),false);assert.equal(d.tick('b',200000),.66);
  assert.equal(d.pause('b'),true);assert.equal(d.tick('b',300000),null);
  d.start('b','light',.66);assert.equal(d.tick('b',500000),.66);
  for(let i=1;i<100;i++)d.tick('b',500000+i*50);
  assert.equal(d.owns('b'),false);assert.equal(d.start('b','light',1),0);
});
