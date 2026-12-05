import {test} from 'node:test';
import assert from 'node:assert/strict';
import {kineticPartCounts,assemblyPose} from '../src/engine/brand-kinetics.ts';
import {lifeState,livingPose} from '../src/engine/brand-life.ts';
const flatten=p=>[...p.position,...p.rotation,...p.scale];
test('六章生命律动独立、端点不变、24 部件可逆且保持局部体积',()=>{
  const kinds=Object.keys(kineticPartCounts);
  assert.equal(new Set(kinds.map(k=>lifeState(k,.6).join(':'))).size,6);
  for(const kind of kinds)for(let index=0;index<kineticPartCounts[kind];index++){
    let previous=flatten(livingPose(kind,index,0)),changed=false;
    for(let i=0;i<=1000;i++){
      const p=i/1000,state=lifeState(kind,p),base=assemblyPose(kind,index,p),actual=livingPose(kind,index,p,state),values=flatten(actual);
      assert.ok(state.every(Number.isFinite)&&state[1]>=0&&state[1]<=1);
      assert.ok(values.every(Number.isFinite)&&actual.scale.every(v=>v>0&&v<1.8));
      assert.deepEqual(actual.position,base.position);
      assert.ok(Math.abs(actual.scale.reduce((a,b)=>a*b,1)-base.scale.reduce((a,b)=>a*b,1))<1e-12);
      assert.ok(values.every((v,j)=>Math.abs(v-previous[j])<.06));previous=values;
      assert.deepEqual(actual,livingPose(kind,index,p));
      if(JSON.stringify(actual)!==JSON.stringify(base))changed=true;
    }
    assert.ok(changed);
    for(const p of [0,1,NaN])assert.deepEqual(livingPose(kind,index,p),assemblyPose(kind,index,p));
  }
});
test('生命律动不改变双星桥的端点约束与融合终态',()=>{
  for(let i=0;i<=1000;i++){
    const p=i/1000,bridge=livingPose('connection',2,p),base=assemblyPose('connection',2,p);
    assert.deepEqual(bridge.position,base.position);assert.deepEqual(bridge.rotation,base.rotation);
    assert.equal(bridge.scale[0],base.scale[0]);
    const [x,y,z]=bridge.rotation,L=.75*bridge.scale[0];
    const delta=[L*Math.cos(y)*Math.cos(z),L*Math.sin(z),-L*Math.sin(y)*Math.cos(z)];
    for(const [index,sign] of [[0,-1],[1,1]])livingPose('connection',index,p).position.forEach((v,j)=>assert.ok(Math.abs(v-bridge.position[j]-sign*delta[j])<1e-12));
    assert.equal(x,0);
  }
  for(const kind of Object.keys(kineticPartCounts))assert.equal(lifeState(kind,1)[1],0);
});
