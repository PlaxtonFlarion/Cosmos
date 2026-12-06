import {test} from 'node:test';
import assert from 'node:assert/strict';
import {engineeringLabels,engineeringSeries,engineeringSeriesWithLabels,sandboxControls,scenarios} from '../src/engine/engineering-model.ts';
import {createEngineeringReplay,createEngineeringReplayWithLabels} from '../src/engine/engineering-topology.ts';

test('六世界固定指标标签与趋势由构建端提供，浏览器复用标签而不改变模拟证据',()=>{
  for(const id of Object.keys(engineeringLabels)){
    const labels=JSON.parse(JSON.stringify(engineeringLabels[id]));
    const [a,b]=sandboxControls[id];
    for(const parameters of [undefined,[a.min,b.min],[a.max,b.max],[a.initial,b.initial]]){
      for(const mode of scenarios){
        const expected=Array.from(engineeringSeries(id,mode,12,parameters));
        const actual=Array.from(engineeringSeriesWithLabels(id,labels,mode,12,parameters));
        assert.deepEqual(actual,expected);
        actual.forEach(frame=>{assert.deepEqual(frame.metrics.map(metric=>metric.label),labels.metrics);assert.equal(frame.trend,labels.trend)});
      }
      const expected=createEngineeringReplay(id,parameters),actual=createEngineeringReplayWithLabels(id,labels,parameters);
      assert.equal(actual.lo,expected.lo);assert.equal(actual.hi,expected.hi);
      for(let step=0;step<=12;step++)assert.deepEqual(actual.at(step),expected.at(step));
    }
  }
});
test('替换展示标签不会改变任何数值、因果边或事件',()=>{
  const id='appserver',labels={metrics:['A','B','C'],trend:'T'};
  const actual=createEngineeringReplayWithLabels(id,labels),expected=createEngineeringReplay(id);
  for(let step=0;step<=12;step++)for(let i=0;i<3;i++){
    const sample=actual.at(step)[i],reference=expected.at(step)[i];
    assert.deepEqual(sample.flow,reference.flow);
    assert.deepEqual(sample.frame,{...reference.frame,trend:'T',metrics:reference.frame.metrics.map((metric,j)=>({...metric,label:labels.metrics[j]}))});
  }
});
