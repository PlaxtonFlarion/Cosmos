import {test} from 'node:test';
import assert from 'node:assert/strict';
import {topologies,topologyPath,edgeKey,createEngineeringReplay,replayModes} from '../src/engine/engineering-topology.ts';
import {engineeringFrame} from '../src/engine/engineering-model.ts';

test('六种有向拓扑覆盖所有事件路径且坐标有限',()=>{
  for(const [id,topology] of Object.entries(topologies)){
    assert.equal(new Set(topology.positions.map(p=>p.join(','))).size,4);
    const allowed=new Set(topology.edges.map(([a,b])=>edgeKey(a,b)));
    assert.equal(allowed.size,topology.edges.length);
    for(const [a,b] of topology.edges){assert.notEqual(a,b);assert.match(topologyPath(topology.positions[a],topology.positions[b]),/^M[\d.]+ [\d.]+ Q[\d.]+ [\d.]+ [\d.]+ [\d.]+$/);}
    const replay=createEngineeringReplay(id);
    for(let step=0;step<=12;step++)for(const {mode,frame,flow} of replay.at(step)){
      assert.deepEqual(frame,engineeringFrame(id,mode,step));
      assert.ok(flow.edges.every(key=>allowed.has(key)),id+' '+mode+' '+step);
      assert.ok(frame.trace.every(n=>n>=replay.lo&&n<=replay.hi));
      assert.deepEqual(replay.history(mode,step).at(-1),frame);
    }
  }
});
test('故障与安全分支可区分，对照共享同一量程并可逆',()=>{
  const app=createEngineeringReplay('appserver');
  assert.deepEqual(app.at(5)[1].flow.edges,['0-1','1-3']);
  assert.deepEqual(app.at(5)[2].flow.edges,['0-2']);
  assert.equal(app.at(3)[1].flow.attention,true);
  const mind=createEngineeringReplay('mind');
  assert.deepEqual(mind.at(1)[0].flow.edges,['0-1','1-3']);
  assert.deepEqual(mind.at(2)[0].flow.edges,['0-1','1-2']);
  assert.ok(createEngineeringReplay('aether').at(3)[1].flow.edges.includes('2-0'));
  const mem=createEngineeringReplay('memrix');
  assert.equal(mem.lo,100);assert.ok(mem.hi>=148);
  assert.deepEqual(mem.at(9),mem.at(9));
  assert.deepEqual(mem.at(99),mem.at(12));assert.deepEqual(mem.at(NaN),mem.at(0));
  assert.deepEqual(mem.at(6).map(s=>s.mode),[...replayModes]);
});

test('回放预计算完整因果投影，往返读取同一关键帧而不重复生成',()=>{
  for(const id of Object.keys(topologies)){
    const replay=createEngineeringReplay(id);
    const first=replay.at(5);
    replay.at(12);replay.at(0);
    assert.equal(replay.at(5),first);
    assert.equal(replay.at(5)[2].flow,first[2].flow);
    assert.notEqual(createEngineeringReplay(id).at(5),first);
  }
});
