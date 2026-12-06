import {test} from 'node:test';
import assert from 'node:assert/strict';
import {knowledgeChronologies,chronologyChange} from '../src/engine/knowledge-continuum.ts';
import {directorPhase} from '../src/engine/knowledge-director-clock.ts';
import {directorTrack,directorDuration,directorPosition,directorElapsed,evidenceHold} from '../src/engine/knowledge-director.ts';

test('三条导演轨道与原始事件一一对应，停留和过渡连续且具有阅读节奏',()=>{
  for(const [kind,frames] of Object.entries(knowledgeChronologies)){
    const track=directorTrack(kind);
    assert.deepEqual(track.map(c=>c.frameId),frames.map(f=>f.id));
    assert.equal(track[0].start,0);
    track.forEach((cue,i)=>{
      assert.ok(cue.hold>=1000);
      assert.ok(cue.travel>=0);
      if(i>0)assert.equal(cue.start,track[i-1].start+track[i-1].hold+track[i-1].travel);
      const signals=chronologyChange(frames[i-1],frames[i]).signals;
      if(signals.includes('effect')||signals.includes('disconnect'))assert.ok(cue.hold>=1800);
      if(i<track.length-1)assert.ok(cue.travel>0);
      else assert.equal(cue.travel,0);
    });
  }
});

test('逐毫秒采样：停留、严格历史边界、单调相位与终点停留',()=>{
  for(const kind of Object.keys(knowledgeChronologies)){
    const track=directorTrack(kind),duration=directorDuration(track);
    let previous=0;
    for(let ms=0;ms<=duration;ms++){
      const frame=directorPosition(track,ms),cue=track[frame.index];
      assert.equal(directorPhase(track,ms),frame.phase);
      assert.ok(frame.phase>=previous);
      assert.equal(Math.floor(frame.phase),frame.index);
      assert.equal(frame.frameId,cue.frameId);
      assert.equal(frame.finished,ms===duration);
      if(ms<cue.start+cue.hold){assert.equal(frame.phase,frame.index);assert.equal(frame.holding,true);}
      else assert.equal(frame.holding,false);
      previous=frame.phase;
    }
    assert.equal(directorPosition(track,duration-1).phase,track.length-1);
    assert.equal(directorPosition(track,duration).finished,true);
  }
});

test('手动相位正反向接管无位置跳跃，并在整数事件重新开始停留',()=>{
  for(const kind of Object.keys(knowledgeChronologies)){
    const track=directorTrack(kind);
    const phases=Array.from({length:(track.length-1)*1000+1},(_,i)=>i/1000);
    for(const phase of [...phases,...phases.slice().reverse()]){
      const ms=directorElapsed(track,phase),position=directorPosition(track,ms);
      assert.ok(Math.abs(position.phase-phase)<1e-10);
      assert.equal(position.index,Math.floor(phase));
      if(Number.isInteger(phase))assert.equal(position.holding,true);
    }
  }
});

test('异常与越界输入安全收敛，单帧只停留，空轨道拒绝采样',()=>{
  const track=directorTrack('durable-turn'),duration=directorDuration(track);
  for(const input of [NaN,Infinity,-Infinity,-1]){
    assert.deepEqual(directorPosition(track,input),directorPosition(track,0));
    assert.equal(directorElapsed(track,input),0);
  }
  assert.deepEqual(directorPosition(track,duration+1),directorPosition(track,duration));
  assert.equal(directorElapsed(track,100),track.at(-1).start);
  const single=[{...track[0],travel:0}];
  assert.equal(directorPosition(single,500).phase,0);
  assert.equal(directorPosition(single,1000).finished,true);
  assert.throws(()=>directorPosition([],0),RangeError);
  assert.throws(()=>directorElapsed([],0),RangeError);
});

test('紧邻真实历史边界的电影相位不会提前切换，且无需分配证据对象',()=>{
  for(const kind of Object.keys(knowledgeChronologies)){
    const track=directorTrack(kind);
    for(let i=1;i<track.length;i++){
      const edge=track[i].start;
      assert.equal(Math.floor(directorPhase(track,edge-1e-9)),i-1);
      assert.equal(directorPhase(track,edge),i);
      assert.equal(Math.floor(directorPhase(track,edge+1e-9)),i);
    }
  }
});

test('独立电影节奏：断线、未知效果及确认优先保留阅读时间，终幕不缩短',()=>{
  const expected={
    'durable-turn':{travel:950,final:1800,emphasis:{disconnect:2200,attach:1600}},
    outbox:{travel:850,final:2000,emphasis:{delivery:1500,ack:2000}},
    'effect-ledger':{travel:1050,final:2200,emphasis:{commit:1600,prepare:1600,effect:2400,proof:2000,record:1800,ignore:2000}},
  };
  for(const [kind,frames] of Object.entries(knowledgeChronologies)){
    const track=directorTrack(kind),policy=expected[kind];
    assert.equal(track[0].hold,1000);
    assert.equal(track[0].travel,policy.travel+(chronologyChange(frames[0],frames[1]).signals.length?200:0));
    assert.ok(track.at(-1).hold>=policy.final);
    const seen=new Set();
    track.forEach((cue,i)=>{
      const signals=chronologyChange(frames[i-1],frames[i]).signals;
      for(const signal of signals){seen.add(signal);assert.ok(cue.hold>=policy.emphasis[signal],kind+' / '+signal);}
      if(i>0)assert.ok(cue.hold>=evidenceHold(frames[i].facts,frames[i].note));
      assert.equal(cue.travel,i===track.length-1?0:policy.travel+(chronologyChange(frames[i],frames[i+1]).signals.length?200:0));
      assert.equal(directorPosition(track,cue.start).frameId,frames[i].id);
      if(i)assert.equal(directorPosition(track,cue.start-.001).frameId,frames[i-1].id);
    });
    assert.deepEqual([...seen].sort(),Object.keys(policy.emphasis).sort());
  }
});

test('证据阅读时间下限有界且随内容增加，不截断关键事件的停留',()=>{
  assert.equal(evidenceHold('',''),1400);
  assert.equal(evidenceHold('证据'.repeat(20),'说明'.repeat(10)),3000);
  assert.equal(evidenceHold('证据'.repeat(100),''),3600);
  assert.equal(evidenceHold('𠮷'.repeat(40),''),2000);
  for(const [kind,frames] of Object.entries(knowledgeChronologies)){
    const track=directorTrack(kind);
    for(let i=1;i<track.length;i++){
      const cue=track[i];
      assert.ok(cue.hold>=evidenceHold(frames[i].facts,frames[i].note));
      assert.equal(directorPosition(track,cue.start+cue.hold-1).frameId,cue.frameId);
      assert.equal(directorPosition(track,cue.start+cue.hold-1).holding,true);
    }
  }
});
