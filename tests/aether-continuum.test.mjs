import {test} from 'node:test';
import assert from 'node:assert/strict';
import {aetherChronologies,aetherFilm,isAetherFrame} from '../src/engine/aether-continuum.ts';
import {aetherReadingLines,aetherReadingWidth} from '../src/engine/aether-visual.ts';
import {fabricChronologies} from '../src/engine/fabric-continuum.ts';
import {directorDuration,directorPosition,directorElapsed} from '../src/engine/knowledge-director-clock.ts';
test('三部影片十四帧，稳定身份与独立证据边界',()=>{
 assert.deepEqual(Object.values(aetherChronologies).map(f=>f.length),[4,5,5]);
 assert.deepEqual(aetherChronologies['hybrid-topology'].map(f=>f.nodes[2].evidence),['0','0','0','3']);
 assert.deepEqual(aetherChronologies['device-lease'].map(f=>f.nodes[1].evidence),['无','待激活','L1 有效','L1 有效','已释放']);
 assert.deepEqual(aetherChronologies['device-lease'].map(f=>f.nodes[2].evidence),['未派发','未派发','未派发','有响应','有响应']);
 assert.deepEqual(aetherChronologies['node-upgrades'].map(f=>f.nodes[0].evidence),['V1','V1','V1','V2 启动','V2 已确认']);
 assert.deepEqual(aetherChronologies['node-upgrades'].map(f=>f.nodes[1].evidence),['正常','排空中','已暂停','已暂停','已恢复']);
 for(const kind of Object.keys(aetherChronologies)){
  const {frames,cues,related,anchors,shots}=aetherFilm(kind);
  assert.equal(cues.length,frames.length);assert.equal(shots.length,frames.length);
  assert.equal(new Set(frames.map(f=>f.id)).size,frames.length);
  assert.ok(related.every(indices=>indices[0]===0));
  for(const [i,f] of frames.entries()){
   assert.deepEqual(f.nodes.map(n=>n.id),frames[0].nodes.map(n=>n.id));
   assert.ok(f.nodes.some(n=>n.historicalFocus));
   assert.ok(f.nodes.every(n=>anchors[n.id]));
   assert.equal(f.facts,f.nodes.map(n=>n.label+' '+n.evidence).join(' · '));
   assert.equal(directorPosition(cues,cues[i].start).frameId,f.id);
   if(i)assert.equal(directorPosition(cues,cues[i].start-.01).frameId,frames[i-1].id);
   for(const fraction of [0,.01,.25,.5,.75,.99]){
    const p=Math.min(frames.length-1,i+fraction);assert.equal(directorPosition(cues,directorElapsed(cues,p)).index,Math.floor(p));
   }
  }
  assert.equal(directorPosition(cues,directorDuration(cues)).frameId,frames.at(-1).id);
 }
});

test('历史帧类型判别与完整读数拆行',()=>{
 let count=0;
 for(const frames of Object.values(aetherChronologies))for(const f of frames){assert.equal(isAetherFrame(f),true);for(const n of f.nodes){const lines=aetherReadingLines(n.evidence);assert.equal(lines.join(''),n.evidence);assert.ok(lines.length<=2);assert.ok(lines.every(l=>aetherReadingWidth(l)<=6.15+1e-9));count++;}}
 assert.equal(count,42);
 for(const frames of Object.values(fabricChronologies))for(const f of frames)assert.equal(isAetherFrame(f),false);
 for(const f of [null,undefined,42,{}, {film:'unknown',nodes:[]}])assert.equal(isAetherFrame(f),false);
});
