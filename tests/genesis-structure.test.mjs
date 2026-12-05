import {test} from 'node:test';
import assert from 'node:assert/strict';
import {brandKinds} from '../src/engine/brand-timeline.ts';
import {worldLandmark} from '../src/engine/genesis-world.ts';
import {structureSegments,structureVertices,structureIndices,structureTopology,writeWorldStructure} from '../src/engine/genesis-structure.ts';
const make=()=>[new Float32Array(structureVertices*3),new Float32Array(structureVertices)];
const near=(a,b)=>assert.ok(Math.abs(a-b)<5e-7);
test('六个独立世界共享 56 段 112 三角面拓扑，实体截面锚定真实标志点',()=>{
  const {index,across}=structureTopology();
  assert.equal(index.length,structureIndices);assert.equal(across.length,structureVertices);
  assert.equal(new Set(index).size,structureVertices);
  const signatures=new Set();
  for(const kind of brandKinds){
    const [pos,alpha]=make();
    for(let i=0;i<=200;i++){
      const p=i/200;writeWorldStructure(pos,alpha,kind,p);
      assert.ok(pos.every(v=>Number.isFinite(v)&&Math.abs(v)<3.3));
      assert.ok(alpha.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
      for(let g=0;g<7;g++)for(let j=0;j<8;j++){
        const start=(g*8+j)*12,point=worldLandmark(kind,g*8+j,p);
        for(let k=0;k<3;k++){
          near((pos[start+k]+pos[start+3+k])/2,point[k]);
          near(pos[start+6+k],pos[(g*8+(j+1)%8)*12+k]);
        }
        assert.ok(Math.hypot(...point.map((_,k)=>pos[start+k]-pos[start+3+k]))>.02);
      }
    }
    signatures.add(pos.join(':'));
  }
  assert.equal(signatures.size,6);
});
test('五组世界融合保持固定顶点身份及精确端点，随机访问不依赖历史',()=>{
  for(let i=0;i<brandKinds.length-1;i++){
    const from=brandKinds[i],to=brandKinds[i+1],a=make(),b=make(),out=make(),again=make();
    writeWorldStructure(...a,from,1);writeWorldStructure(...b,to,1);
    writeWorldStructure(...out,from,1,to,0);assert.deepEqual(out,a);
    writeWorldStructure(...out,from,1,to,1);assert.deepEqual(out,b);
    for(let j=0;j<=100;j++){
      const t=j/100;writeWorldStructure(...out,from,1,to,t);
      writeWorldStructure(...again,from,1,to,1-t);writeWorldStructure(...again,from,1,to,t);
      assert.deepEqual(out,again);
      out.forEach((v,k)=>v.forEach((x,n)=>near(x,a[k][n]+(b[k][n]-a[k][n])*t)));
    }
  }
});
test('闭环接合、开放路径不伪造闭环，双星桥随叙事建立',()=>{
  const [pos,alpha]=make();
  for(const kind of brandKinds){
    writeWorldStructure(pos,alpha,kind,1);
    for(let g=0;g<7;g++){
      const closed=kind==='orbit'||kind==='time'||(kind==='connection'&&g<6);
      assert.equal(alpha[(g*8+7)*4],closed?1:0);
    }
  }
  for(const p of [0,.1,.3]){writeWorldStructure(pos,alpha,'connection',p);assert.equal(alpha[51*4],0);}
  writeWorldStructure(pos,alpha,'connection',1);assert.equal(alpha[51*4],1);
});
