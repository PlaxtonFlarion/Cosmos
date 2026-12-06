import {test} from 'node:test';
import {sampleNarrativeTrack,narrativeProgress,mixSceneFields} from '../src/engine/narrative-progress.ts';
import {timePresets,timeFieldStages,timeFieldAt,timeSlices} from '../src/engine/time-field.ts';
import {mindPresets,mindFieldStages,mindFieldAt} from '../src/engine/mind-field.ts';
import {connectionPresets,connectionStages,connectionFieldAt,connectionField} from '../src/engine/connection-field.ts';
import assert from 'node:assert/strict';
import {gravityKeyframes,gravityFieldAt} from '../src/engine/gravity-field.ts';
import {lightKeyframes,lightFieldAt} from '../src/engine/light-field.ts';
import {spaceKeyframes,spaceFieldAt} from '../src/engine/space-field.ts';
import {interpolateGravity,interpolateLight,interpolateSpace} from '../src/engine/narrative-keyframes.ts';
import {bindSceneTrack,setScenePoint,readSceneKeyframes} from '../src/engine/scene-bindings.ts';
import {readFileSync} from 'node:fs';
const cases=[[gravityKeyframes,gravityFieldAt,interpolateGravity],[lightKeyframes,lightFieldAt,interpolateLight],[spaceKeyframes,spaceFieldAt,interpolateSpace]];
test('构建端关键帧完整序列化，三个场域 3003 个纯模型连续相位与原纯模型完全一致',()=>{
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
test('两个轻量客户端场景不再直接依赖构建端场域生成器',()=>{
  for(const field of ['light','space']){
    const source=readFileSync(new URL('../src/engine/scenes/'+field+'-field.ts',import.meta.url),'utf8');
    assert.ok(source.includes('../narrative-keyframes.ts'));
    assert.ok(!source.includes('../'+field+'-field.ts'));
  }
});

test('共享相邻关键帧映射精确保持阶段身份、取样顺序及原有插值',()=>{
  for(const stages of [timeFieldStages,mindFieldStages,connectionStages]){
    for(const phase of [NaN,-Infinity,Infinity,-1,2,...Array.from({length:1001},(_,i)=>i/1000)]){
      const expected=narrativeProgress(phase,stages.length);
      const reads=[];
      const actual=sampleNarrativeTrack(stages,(key,index)=>{reads.push(index);return key},phase);
      assert.deepEqual(reads,[expected.index,expected.index+1]);
      assert.equal(actual.stage,stages[expected.stageIndex]);
      assert.equal(actual.a,stages[expected.index]);
      assert.equal(actual.b,stages[expected.index+1]);
      assert.equal(actual.mix(-1.25,3.75),expected.mix(-1.25,3.75));
    }
  }
});
test('时间、概率与连接三类场域保留原有独立预设和连续数值',()=>{
  for(let i=0;i<=1000;i++){
    const phase=i/1000,{index,stageIndex,mix}=narrativeProgress(phase,4);
    const ta=timePresets[timeFieldStages[index]],tb=timePresets[timeFieldStages[index+1]],tf=timeFieldAt(phase);
    const cursor=mix(ta.cursor,tb.cursor),left=Math.min(Math.floor(cursor),timeSlices.length-2),local=cursor-left;
    assert.equal(tf.stage,timeFieldStages[stageIndex]);
    assert.deepEqual(tf.slices,timeSlices.map((point,j)=>({...point,opacity:mix(ta.slices[j],tb.slices[j])})));
    assert.deepEqual(tf.cursor,{x:timeSlices[left].x+(timeSlices[left+1].x-timeSlices[left].x)*local,y:timeSlices[left].y+(timeSlices[left+1].y-timeSlices[left].y)*local});
    assert.equal(tf.trace,mix(ta.trace,tb.trace));
    const ma=mindPresets[mindFieldStages[index]],mb=mindPresets[mindFieldStages[index+1]],mf=mindFieldAt(phase);
    assert.equal(mf.stage,mindFieldStages[stageIndex]);
    for(const key of Object.keys(ma))assert.equal(mf[key],mix(ma[key],mb[key]));
    const ca=connectionPresets[connectionStages[index]],cb=connectionPresets[connectionStages[index+1]],cf=connectionFieldAt(phase);
    assert.equal(cf.stage,connectionStages[stageIndex]);
    assert.deepEqual(cf.links.map(link=>link.reach),ca.map((reach,j)=>mix(reach,cb[j])));
    if(i===0||i===1000)assert.deepEqual(cf,connectionField(connectionStages[stageIndex]));
  }
});

test('六场域构建端序列化契约：后三类场域精确保持路径、光学与往返相位',async()=>{
  const {timeKeyframes,interpolateTime,timeTrail,timeTrailFor,timeFieldAt}=await import('../src/engine/time-field.ts');
  const {mindKeyframes,interpolateMind,mindOptics,mindFieldAt}=await import('../src/engine/mind-field.ts');
  const {connectionKeyframes,interpolateConnection,connectionLights,connectionLightsFor,connectionFieldAt}=await import('../src/engine/connection-field.ts');
  const [t,m,c]=[timeKeyframes,mindKeyframes,connectionKeyframes].map(track=>JSON.parse(JSON.stringify(track)));
  for(let i=0;i<=1000;i++){
    const p=i/1000;
    const tf=interpolateTime(t,p),mf=interpolateMind(m,p),cf=interpolateConnection(c,p);
    assert.deepEqual(tf,timeFieldAt(p));assert.deepEqual(timeTrailFor(t.frames[0].points,tf),timeTrail(tf));
    assert.deepEqual(mf,mindFieldAt(p));assert.deepEqual(mindOptics(mf),mindOptics(mindFieldAt(p)));
    assert.deepEqual(cf,connectionFieldAt(p));assert.deepEqual(connectionLightsFor(c.frames[0],cf),connectionLights(cf));
  }
});

test('场景挂载一次查询且同时验证节点及数据，不完整时无绘制权',()=>{
  const raw=JSON.stringify(spaceKeyframes);
  let queries=0;
  const svg={querySelectorAll:()=>[{}],getAttribute:()=>raw};
  const root={querySelector:()=>{queries++;return svg}};
  const spec=[['[data-node]',1]],valid=f=>f?.nodes?.length===20;
  assert.deepEqual(bindSceneTrack(root,'space-timeline-field',spec,4,valid),{slots:[[{}]],track:spaceKeyframes});
  assert.equal(queries,1);
  assert.equal(bindSceneTrack(root,'space-timeline-field',[['[data-node]',2]],4,valid),undefined);
  assert.equal(bindSceneTrack(root,'space-timeline-field',spec,3,valid),undefined);
  assert.equal(bindSceneTrack(root,'space-timeline-field',spec,4,()=>false),undefined);
  assert.equal(bindSceneTrack({querySelector:()=>null},'space-timeline-field',spec,4,valid),undefined);
});
test('成对坐标写入保留精度、独立属性及重复写入保护',()=>{
  const attrs=new Map(),writes=[];
  const node={getAttribute:key=>attrs.get(key),setAttribute:(key,value)=>{attrs.set(key,value);writes.push([key,value])}};
  const point={x:1.23456,y:-2.34567};
  setScenePoint(node,point);
  setScenePoint(node,point);
  setScenePoint(node,point,'x1','y1');
  assert.deepEqual(writes,[['cx','1.235'],['cy','-2.346'],['x1','1.235'],['y1','-2.346']]);
});
test('固定数值字段只插值指定属性，保持输入与计算顺序',()=>{
  const a={x:1.25,y:-2.5,label:'a'},b={x:-3.5,y:4.25,label:'b'};
  for(let i=0;i<=1000;i++){
    const {mix}=narrativeProgress(i/1000,2);
    assert.deepEqual(mixSceneFields(a,b,mix,['x','y']),{x:mix(a.x,b.x),y:mix(a.y,b.y)});
  }
  assert.deepEqual(a,{x:1.25,y:-2.5,label:'a'});
  assert.deepEqual(b,{x:-3.5,y:4.25,label:'b'});
});
