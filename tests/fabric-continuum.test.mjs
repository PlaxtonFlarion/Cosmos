import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fabricChronologies,fabricFilm} from '../src/engine/fabric-continuum.ts';
import {directorDuration,directorPosition,directorElapsed} from '../src/engine/knowledge-director-clock.ts';
test('Fabric 三部影片十四帧、合法单一路径和证据索引',()=>{
 assert.deepEqual(Object.values(fabricChronologies).map(f=>f.length),[4,5,5]);
 assert.deepEqual(fabricChronologies.inference.map(f=>f.nodes[2].state),['idle','idle','active','done']);
 assert.deepEqual(fabricChronologies['workspace-materialization'].map(f=>f.nodes.filter(n=>n.state==='done').length),[0,1,2,3,4]);
 assert.deepEqual(fabricChronologies['sync-async-run'].map(f=>f.nodes[0].evidence),['未创建','R1','R1','R1','R1']);
 for(const kind of Object.keys(fabricChronologies)){
  const {frames,cues,related,anchors,shots}=fabricFilm(kind);
  assert.equal(cues.length,frames.length);assert.equal(shots.length,frames.length);
  assert.ok(related.every(indices=>indices[0]===0));
  assert.ok(frames.every(f=>f.nodes.every(n=>anchors[n.id])));
  for(const i of frames.keys()){
   assert.equal(directorPosition(cues,cues[i].start).frameId,frames[i].id);
   if(i>0)assert.equal(directorPosition(cues,cues[i].start-0.01).frameId,frames[i-1].id);
   for(const fraction of [0,.25,.5,.99]){
    const p=Math.min(frames.length-1,i+fraction);
    assert.equal(directorPosition(cues,directorElapsed(cues,p)).index,Math.floor(p));
   }
  }
  assert.equal(directorPosition(cues,directorDuration(cues)).frameId,frames.at(-1).id);
 }
});
