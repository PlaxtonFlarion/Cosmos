import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spatialNodes,spatialEvidenceIndices} from '../src/engine/knowledge-spatial.ts';
import {knowledgeChronologies,chronologyChange,chronologyFocus} from '../src/engine/knowledge-continuum.ts';

const histories=Object.fromEntries(Object.entries(knowledgeChronologies).map(([kind,frames])=>[kind,frames.map((frame,i)=>({frame,focus:chronologyFocus(frame,chronologyChange(frames[i-1],frame))}))]));
const keys={'durable-turn':['observer','turn'],outbox:['outbox','channel','broker','receipt'],'effect-ledger':['ledger','channel','effect','receipt','boundary']};

test('每个空间的节点身份稳定、独立于历史焦域且无重复',()=>{
  for(const [kind,history] of Object.entries(histories))for(const {frame,focus} of history){
    const nodes=spatialNodes(frame,focus);
    assert.deepEqual(nodes.map(n=>n.id),keys[kind]);
    assert.equal(new Set(nodes.map(n=>n.id)).size,nodes.length);
    assert.deepEqual(nodes.filter(n=>n.historicalFocus).map(n=>n.id).sort(),[...focus].sort());
    assert.ok(nodes.every(n=>n.label&&n.evidence));
    assert.deepEqual(spatialNodes(frame,[]).map(n=>n.evidence),nodes.map(n=>n.evidence));
  }
});

test('断线不改变持久执行证据；重复接受不等于本地确认',()=>{
  const turn=histories['durable-turn'].map(({frame,focus})=>spatialNodes(frame,focus));
  assert.equal(new Set(turn.map(nodes=>nodes.find(n=>n.id==='turn').evidence)).size,1);
  assert.notEqual(turn[0][0].evidence,turn[1][0].evidence);
  const outbox=histories.outbox.map(({frame,focus})=>spatialNodes(frame,focus));
  assert.match(outbox[1].find(n=>n.id==='broker').evidence,/1 次/);
  assert.match(outbox[1].find(n=>n.id==='receipt').evidence,/缺失/);
  assert.match(outbox[2].find(n=>n.id==='receipt').evidence,/落盘/);
});

test('外部效果、回执和去重证据保持独立',()=>{
  const nodes=histories['effect-ledger'].map(({frame,focus})=>spatialNodes(frame,focus));
  const evidence=(i,id)=>nodes[i].find(n=>n.id===id).evidence;
  assert.match(evidence(3,'effect'),/实际效果 1 次/);
  assert.match(evidence(3,'receipt'),/结果未知/);
  assert.match(evidence(4,'receipt'),/可信回执/);
  assert.equal(evidence(3,'effect'),evidence(6,'effect'));
  assert.notEqual(evidence(5,'boundary'),evidence(6,'boundary'));
});

test('证据索引稳定、限定在同一轨道、不写入历史事实',()=>{
  for(const [kind,history] of Object.entries(histories)){
    const before=JSON.stringify(history);
    for(const id of keys[kind]){
      const indices=spatialEvidenceIndices(history,id);
      assert.equal(indices[0],0);
      assert.deepEqual(indices,[...new Set(indices)].sort((a,b)=>a-b));
      assert.ok(indices.every(i=>i>=0&&i<history.length));
      assert.deepEqual(spatialEvidenceIndices(history,id),indices);
    }
    assert.equal(JSON.stringify(history),before);
  }
  assert.deepEqual(spatialEvidenceIndices(histories.outbox,'effect'),[]);
  assert.deepEqual(spatialEvidenceIndices([], 'receipt'),[]);
  assert.deepEqual(spatialEvidenceIndices([histories.outbox[0],histories['effect-ledger'][0]],'receipt'),[]);
  assert.deepEqual(spatialEvidenceIndices(histories.outbox,'broker'),[0,1,2]);
  assert.deepEqual(spatialEvidenceIndices(histories['effect-ledger'],'boundary'),[0,6]);
});

test('证据导航保留无变化但具有历史焦域的事件，排除其余无关帧',()=>{
  assert.deepEqual(spatialEvidenceIndices(histories['durable-turn'],'turn'),[0,1,2]);
  assert.deepEqual(spatialEvidenceIndices(histories.outbox,'receipt'),[0,2,3]);
  assert.deepEqual(spatialEvidenceIndices(histories['effect-ledger'],'effect'),[0,3]);
  assert.deepEqual(spatialEvidenceIndices(histories['effect-ledger'],'receipt'),[0,3,4,5]);
});
