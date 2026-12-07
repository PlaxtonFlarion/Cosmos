import {test} from 'node:test';
import assert from 'node:assert/strict';
import {describeBox,classify,sampleFrames,fabricVision} from '../src/engine/fabric-vision.ts';
test('检测框位置、面积与置信度的分段边界',()=>{
 const {area,...description}=describeBox([0,0,10,10],.9,100,100);
 assert.ok(Math.abs(area-.01)<1e-12);
 assert.deepEqual(description,{position:'top-left',size:'small',level:'high'});
 assert.equal(describeBox([25,25,45,45],.7,100,100).position,'center-center');
 assert.equal(describeBox([25,25,45,45],.7,100,100).size,'medium');
 assert.equal(describeBox([0,0,50,50],.69,100,100).level,'low');
 assert.equal(describeBox([0,0,50,50],.69,100,100).size,'large');
 assert.equal(fabricVision.detection[2].objects.length,0);
});
test('通道门禁先于评分，低于阈值返回未知',()=>{
 assert.deepEqual(classify(3,1,[],.6),{matched:false,prediction:null});
 assert.deepEqual(classify(3,3,[.6,.4],.6),{matched:true,prediction:0});
 assert.deepEqual(classify(1,1,[.599999,.3,.1],.6),{matched:true,prediction:null});
 assert.deepEqual(classify(1,1,[.6,.6],.6),{matched:true,prediction:0});
 assert.equal(fabricVision.classification.find(c=>c.id==='exact').prediction,0);
 assert.deepEqual(classify(1,1,[.42,.34,.24],.6),{matched:true,prediction:null});
 assert.throws(()=>classify(1,1,[],.6));
});
test('非随机采样保留重复，所有采样属于含端点区间',()=>{
 assert.deepEqual(sampleFrames(1,8),[3,5,7]);
 assert.deepEqual(sampleFrames(3,5),[3,4,5]);
 assert.deepEqual(sampleFrames(4,4),[4,4,4]);
 for(let start=0;start<20;start++)for(let end=start;end<20;end++){
  const frames=sampleFrames(start,end);
  assert.equal(frames.length,3);
  assert.ok(frames.every(f=>f>=start&&f<=end));
 }
 assert.throws(()=>sampleFrames(5,4));
 assert.equal(Object.values(fabricVision).flat().length,11);
});
