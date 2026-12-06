import {test} from 'node:test';
import assert from 'node:assert/strict';
import {knowledgeChronologies,chronologyChange,chronologyFocus} from '../src/engine/knowledge-continuum.ts';
import {spatialAnchors} from '../src/engine/knowledge-spatial.ts';
import {cinematicTrack,cinematicSample} from '../src/engine/knowledge-cinematic.ts';

test('导演轨道覆盖全部真实历史帧，焦点严格来自已有证据锚点',()=>{
  let count=0;
  for(const [kind,frames] of Object.entries(knowledgeChronologies)){
    const track=cinematicTrack(kind);
    assert.deepEqual(track.map(s=>s.frameId),frames.map(f=>f.id));
    const anchors=spatialAnchors(frames[0].projection.kind);
    frames.forEach((frame,i)=>{
      const points=chronologyFocus(frame,chronologyChange(frames[i-1],frame)).map(key=>anchors[key]);
      const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
      const pose=track[i].pose;
      assert.equal(pose.x,(Math.min(...xs)+Math.max(...xs))/2);
      assert.equal(pose.y,(Math.min(...ys)+Math.max(...ys))/2);
      assert.ok(pose.scale>=1&&pose.scale<=1.08);
      assert.ok(pose.light>=.55&&pose.light<=.85);
      count++;
    });
  }
  assert.equal(count,14);
});

test('连续相位绝不提前改变历史事实；反向采样与正向逐点一致',()=>{
  for(const kind of Object.keys(knowledgeChronologies)){
    const track=cinematicTrack(kind),before=JSON.stringify(track);
    const phases=Array.from({length:(track.length-1)*1000+1},(_,i)=>i/1000);
    const samples=phases.map(p=>cinematicSample(track,p));
    phases.slice().reverse().forEach((p,j)=>{
      const result=cinematicSample(track,p);
      assert.deepEqual(result,samples[samples.length-1-j]);
      assert.equal(result.index,Math.floor(p));
      assert.equal(result.frameId,track[Math.floor(p)].frameId);
      assert.ok(Object.values(result.pose).every(Number.isFinite));
    });
    assert.equal(JSON.stringify(track),before);
  }
});

test('所有关键帧精确命中，边界镜头连续且不会超出相邻取值',()=>{
  for(const kind of Object.keys(knowledgeChronologies)){
    const track=cinematicTrack(kind);
    track.forEach((shot,i)=>{
      assert.deepEqual(cinematicSample(track,i).pose,shot.pose);
      if(i===0)return;
      const left=cinematicSample(track,i-1e-6);
      assert.equal(left.frameId,track[i-1].frameId);
      for(const key of Object.keys(shot.pose)){
        assert.ok(Math.abs(left.pose[key]-shot.pose[key])<1e-8);
        for(const offset of [.1,.25,.5,.75,.9]){
          const value=cinematicSample(track,i-1+offset).pose[key];
          const a=track[i-1].pose[key],b=shot.pose[key];
          assert.ok(value>=Math.min(a,b)-1e-12&&value<=Math.max(a,b)+1e-12);
        }
      }
    });
  }
});

test('无效输入回到基线，有限越界夹紧，单帧轨道稳定',()=>{
  const track=cinematicTrack('durable-turn'),start=cinematicSample(track,0),end=cinematicSample(track,track.length-1);
  for(const p of [NaN,Infinity,-Infinity,-10])assert.deepEqual(cinematicSample(track,p),start);
  assert.deepEqual(cinematicSample(track,100),end);
  assert.deepEqual(cinematicSample(track.slice(0,1),.5),start);
  assert.throws(()=>cinematicSample([],0),RangeError);
});
