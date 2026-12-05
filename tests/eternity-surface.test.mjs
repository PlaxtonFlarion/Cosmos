import {test} from 'node:test';
import assert from 'node:assert/strict';
import {brandKinds} from '../src/engine/brand-timeline.ts';
import {writeWorldStructure,structureVertices,structureStride,structureSectionSize} from '../src/engine/genesis-structure.ts';
import {refineSurface,surfaceVertices,surfaceSteps,formationScale} from '../src/engine/eternity-surface.ts';
const make=()=>[new Float32Array(surfaceVertices*3),new Float32Array(surfaceVertices),new Float32Array(surfaceVertices)];
const input=()=>[new Float32Array(structureVertices*3),new Float32Array(structureVertices),Float32Array.from({length:structureVertices},(_,i)=>.12+.88*((Math.floor(i/8)+(i%8>=4?1:0))%8)/7)];
function frame(kind,p,target,mix=0){const raw=input(),out=make();writeWorldStructure(raw[0],raw[1],kind,p,target,mix);refineSurface(...raw,...out,kind,target,mix);return {raw,out};}
test('六章三倍细分保持节点端点、能量、隐藏段及段内精确接缝',()=>{
  for(const kind of brandKinds)for(let n=0;n<=200;n++){
    const {raw:[source,strength,energy],out:[pos,alpha,charge]}=frame(kind,n/200);
    assert.ok(pos.every(v=>Number.isFinite(v)&&Math.abs(v)<3.6));
    for(let id=0;id<56;id++)for(let k=0;k<structureSectionSize;k++){
      const a=id*structureStride+k,b=a+structureSectionSize,start=id*surfaceSteps*structureStride+k,end=start+(surfaceSteps-1)*structureStride+structureSectionSize;
      assert.equal(charge[start],energy[a]);assert.equal(charge[end],energy[b]);
      for(let axis=0;axis<3;axis++){
        assert.equal(pos[start*3+axis],source[a*3+axis]);assert.equal(pos[end*3+axis],source[b*3+axis]);
        for(let step=0;step<surfaceSteps-1;step++)assert.equal(pos[(start+step*structureStride+structureSectionSize)*3+axis],pos[(start+(step+1)*structureStride)*3+axis]);
      }
      for(let step=0;step<surfaceSteps;step++)assert.equal(alpha[start+step*structureStride],strength[a]);
    }
  }
  const {raw:[source],out:[pos]}=frame('orbit',1);
  assert.ok(Math.abs(pos[12]-(source[0]*2+source[12])/3)>.001);
});
test('五组跨章细分连续、精确端点、逆向复现，无新增可见连接段',()=>{
  for(let i=0;i<5;i++){
    const a=brandKinds[i],b=brandKinds[i+1];let prev=frame(a,1).out;
    assert.deepEqual(frame(a,1,b,0).out,prev);
    assert.deepEqual(frame(a,1,b,1).out,frame(b,1).out);
    for(let j=0;j<=200;j++){
      const p=j/200,{out,raw}=frame(a,1,b,p);
      assert.deepEqual(out,frame(a,1,b,p).out);
      assert.ok(out[0].every((v,k)=>Math.abs(v-prev[0][k])<.04));
      assert.ok(out[1].every((v,k)=>v===raw[1][Math.floor(k/(surfaceSteps*structureStride))*structureStride]));prev=out;
    }
  }
});
test('成形主体尺度连续、可逆，首尾和手动观察不变',()=>{
  assert.equal(formationScale(0),1);assert.equal(formationScale(1),1);assert.equal(formationScale(.5),1.24);
  for(let i=0;i<=1000;i++){const p=i/1000,v=formationScale(p);assert.ok(v>=1&&v<=1.24);assert.equal(formationScale(p,true),1);assert.ok(Math.abs(v-formationScale(1-p))<1e-12);}
});
