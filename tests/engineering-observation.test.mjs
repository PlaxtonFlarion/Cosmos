import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sandboxControls} from '../src/engine/engineering-model.ts';
import {createEngineeringReplay,replayModes} from '../src/engine/engineering-topology.ts';
import {encodeExperiment,decodeExperiment,captureExperiment,compareExperiment,observationFrame,observationEvents} from '../src/engine/engineering-observation.ts';

test('六章配置链接可重现且拒绝错误版本、跨章、额外字段与越界参数',()=>{
  for(const [id,knobs] of Object.entries(sandboxControls))for(const mode of replayModes)for(let step=0;step<=12;step++){
    for(const parameters of [undefined,knobs.map(k=>k.initial)]){
      const experiment={mode,step,...(parameters?{parameters}:{})};
      assert.deepEqual(decodeExperiment(id,encodeExperiment(id,experiment)),experiment);
    }
  }
  for(const raw of ['v2:appserver:normal:0','v1:mind:normal:0','v1:appserver:fake:0','v1:appserver:normal:13','v1:appserver:normal:1:9:0','v1:appserver:normal:1:1','v1:appserver:normal:1:1:0:0','v1:appserver:normal:-1','v1:appserver:normal:1:0.5:0','x'.repeat(81)])assert.equal(decodeExperiment('appserver',raw),undefined);
});
test('快照与配置变更隔离，差异来自真实模型值，事件不泄露未来',()=>{
  const before={mode:'compare',step:5,parameters:[1,0]};
  const first=createEngineeringReplay('appserver',before.parameters);
  const snapshot=captureExperiment(before,observationFrame(first,before).frame);
  before.parameters[1]=1;
  const second=createEngineeringReplay('appserver',before.parameters);
  assert.deepEqual(snapshot.experiment.parameters,[1,0]);
  const diff=compareExperiment(snapshot,observationFrame(second,before).frame);
  assert.equal(diff.delta,1);
  assert.deepEqual(diff.metrics[0],{label:'已提交效果',before:'1',after:'2',changed:true});
  for(const [id,knobs] of Object.entries(sandboxControls)){
    const replay=createEngineeringReplay(id,knobs.map(k=>k.initial));
    for(const mode of replayModes)for(let step=0;step<=12;step++){
      const experiment={mode,step};const events=observationEvents(replay,experiment);
      assert.equal(events.length,step+1);
      assert.equal(events.at(-1).event,observationFrame(replay,experiment).frame.event);
      assert.ok(events.every((event,i)=>event.step===i&&Number.isFinite(event.value)));
    }
  }
  assert.deepEqual(observationEvents(first,{mode:'fault',step:5}).filter(e=>e.attention).map(e=>e.step),[3]);
});
