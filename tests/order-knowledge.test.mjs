import {test} from 'node:test';
import assert from 'node:assert/strict';
import {identitySnapshots,stateSnapshots} from '../src/engine/order-knowledge.ts';
import {engineeringFrame} from '../src/engine/engineering-model.ts';
import {decodeExperiment} from '../src/engine/engineering-observation.ts';

test('身份镜头共享稳定任务身份，重复效果仅出现在未核对路径',()=>{
  assert.equal(new Set(identitySnapshots.map(s=>s.identity)).size,1);
  assert.deepEqual(identitySnapshots.map(s=>s.effects),[1,1,2]);
  assert.deepEqual(identitySnapshots.map(s=>s.deduplicated),[0,1,0]);
});
test('七个状态证据切面与原模型及可分享配置完全一致',()=>{
  assert.equal(stateSnapshots.length,7);
  assert.equal(stateSnapshots[3].effects,1);
  assert.equal(stateSnapshots[3].receipt,'待确认');
  assert.equal(stateSnapshots[6].receipt,'确认');
  for(const shot of [...identitySnapshots,...stateSnapshots]){
    const url=new URL(shot.href,'https://cosmos.invalid');
    assert.deepEqual(decodeExperiment('appserver',url.searchParams.get('experiment')),{mode:shot.mode,step:shot.step});
    assert.equal(url.hash,'#mechanisms');
    const frame=engineeringFrame('appserver',shot.mode,shot.step);
    assert.equal(shot.event,frame.event);
    assert.equal(shot.effects,Number(frame.metrics[0].value));
  }
});
