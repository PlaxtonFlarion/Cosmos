import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gravityKeyframes,gravityFieldAt} from '../src/engine/gravity-field.ts';
import {lightKeyframes,lightFieldAt} from '../src/engine/light-field.ts';
import {spaceKeyframes,spaceFieldAt} from '../src/engine/space-field.ts';
import {interpolateGravity,interpolateLight,interpolateSpace} from '../src/engine/narrative-keyframes.ts';
import {readSceneKeyframes} from '../src/engine/scene-bindings.ts';
import {readFileSync} from 'node:fs';
const cases=[[gravityKeyframes,gravityFieldAt,interpolateGravity],[lightKeyframes,lightFieldAt,interpolateLight],[spaceKeyframes,spaceFieldAt,interpolateSpace]];
test('构建端关键帧完整序列化，三个场域 3003 个连续相位与原纯模型完全一致',()=>{
  for(const [track,original,interpolate] of cases){
    const restored=JSON.parse(JSON.stringify(track));
    assert.deepEqual(restored,track);
    for(let i=0;i<=1000;i++)assert.deepEqual(interpolate(restored,i/1000),original(i/1000));
  }
});
test('固定关键帧读取拒绝缺失、损坏及数量不匹配的数据',()=>{
  const root=raw=>({querySelector:()=>({getAttribute:()=>raw})});
  const valid=f=>f?.nodes?.length===20;
  assert.deepEqual(readSceneKeyframes(root(JSON.stringify(spaceKeyframes)),'space-timeline-field',4,valid),spaceKeyframes);
  for(const raw of [null,'{','{}','null','{"stages":[],"frames":[]}',JSON.stringify({...spaceKeyframes,frames:spaceKeyframes.frames.slice(1)})])assert.equal(readSceneKeyframes(root(raw),'space-timeline-field',4,valid),undefined);
});
test('三个客户端场景不再直接依赖构建端场域生成器',()=>{
  for(const field of ['gravity','light','space']){
    const source=readFileSync(new URL('../src/engine/scenes/'+field+'-field.ts',import.meta.url),'utf8');
    assert.ok(source.includes('../narrative-keyframes.ts'));
    assert.ok(!source.includes('../'+field+'-field.ts'));
  }
});
