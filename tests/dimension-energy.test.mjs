import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dimensionEnergy,dimensionLayerDepth,applyDimensionLayers} from '../src/engine/dimension-energy.ts';
import {writeWorldLandmarks,worldLandmarkCount} from '../src/engine/genesis-world.ts';
import {writeWorldStructure,structureVertices,structureStride,structureSectionSize} from '../src/engine/genesis-structure.ts';
const kinds=['orbit','light','time','space','mind','connection'];
const near=(a,b)=>assert.ok(Math.abs(a-b)<6e-7);
function frame(kind,p,target,mix=0){
  const nodes=new Float32Array(worldLandmarkCount*3),mesh=new Float32Array(structureVertices*3),alpha=new Float32Array(structureVertices),points=new Float32Array(worldLandmarkCount),energy=new Float32Array(structureVertices);
  writeWorldLandmarks(nodes,kind,p,target,mix);writeWorldStructure(mesh,alpha,kind,p,target,mix);
  applyDimensionLayers(nodes,mesh,points,energy,kind,p,target,mix);
  return {nodes,mesh,alpha,points,energy};
}
test('六章独立能量规律连续有界，时间回溯与双星建立遵守相位',()=>{
  const signatures=new Set();
  for(const kind of kinds){
    const sample=[];
    for(let g=0;g<7;g++)for(let i=0;i<8;i++){
      let last=dimensionEnergy(kind,g,i,0),depth=dimensionLayerDepth(kind,g,0);
      sample.push(dimensionEnergy(kind,g,i,.43));
      for(let n=0;n<=1000;n++){
        const p=n/1000,v=dimensionEnergy(kind,g,i,p),z=dimensionLayerDepth(kind,g,p);
        assert.ok(v>=.12&&v<=1.000000000001&&Math.abs(v-last)<.025);
        assert.ok(Math.abs(z)<=.32&&Math.abs(z-depth)<.002);
        last=v;depth=z;
      }
    }
    signatures.add(sample.join(':'));
  }
  assert.equal(signatures.size,6);
  for(let i=0;i<8;i++)for(const p of [0,.15,.3])assert.equal(dimensionEnergy('connection',6,i,p),.12);
  assert.ok(dimensionEnergy('connection',6,3,1)>.75);
  assert.ok(dimensionEnergy('light',3,0,.1)>dimensionEnergy('light',3,7,.1));
  assert.ok(dimensionEnergy('light',3,7,.9)>dimensionEnergy('light',3,0,.9));
});
test('分层后信标与截面共点，能量接缝严格一致，原段显隐不受影响',()=>{
  for(const kind of kinds)for(let n=0;n<=100;n++){
    const p=n/100,{nodes,mesh,alpha,points,energy}=frame(kind,p);
    for(let g=0;g<7;g++)for(let i=0;i<8;i++){
      const id=g*8+i,next=g*8+(i+1)%8,start=id*structureStride;
      for(let k=0;k<3;k++)near((mesh[start*3+k]+mesh[(start+2)*3+k])/2,nodes[id*3+k]);
      for(let j=0;j<structureStride;j++){
        assert.equal(energy[start+j],points[j<structureSectionSize?id:next]);
        assert.ok(Number.isFinite(mesh[(start+j)*3+2]));
      }
      for(let j=0;j<structureSectionSize;j++)for(let k=0;k<3;k++)assert.equal(mesh[(start+structureSectionSize+j)*3+k],mesh[(next*structureStride+j)*3+k]);
      if(kind==='connection'&&g===6&&i===3&&p<=.3)assert.equal(alpha[start],0);
    }
  }
});
test('五组世界能量与纵深融合精确端点、可逆求值且固定缓冲',()=>{
  for(let k=0;k<5;k++){
    const a=kinds[k],b=kinds[k+1],start=frame(a,1),end=frame(b,1);
    assert.deepEqual(frame(a,1,b,0),start);assert.deepEqual(frame(a,1,b,1),end);
    for(let i=0;i<=100;i++){
      const p=i/100,f=frame(a,1,b,p);
      assert.deepEqual(f,frame(a,1,b,p));
      for(const key of ['nodes','mesh','points','energy'])f[key].forEach((v,j)=>near(v,start[key][j]+(end[key][j]-start[key][j])*p));
    }
  }
});
