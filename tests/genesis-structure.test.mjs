import {test} from 'node:test';
import assert from 'node:assert/strict';
import {brandKinds} from '../src/engine/brand-timeline.ts';
import {worldLandmark} from '../src/engine/genesis-world.ts';
import {structureSegments,structureVertices,structureIndices,structureStride,structureSectionSize,structureTopology,writeWorldStructure} from '../src/engine/genesis-structure.ts';
const make=()=>[new Float32Array(structureVertices*3),new Float32Array(structureVertices)];
const near=(a,b)=>assert.ok(Math.abs(a-b)<5e-7);
test('六个独立世界共享 56 段 448 三角面拓扑，四角截面锚定真实标志点',()=>{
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
        const start=(g*8+j)*structureStride*3,point=worldLandmark(kind,g*8+j,p),next=(g*8+(j+1)%8)*structureStride*3;
        for(let k=0;k<3;k++){
          near((pos[start+k]+pos[start+6+k])/2,point[k]);
          for(let v=0;v<structureSectionSize;v++)near(pos[start+(v+structureSectionSize)*3+k],pos[next+v*3+k]);
        }
        assert.ok(Math.hypot(...point.map((_,k)=>pos[start+k]-pos[start+6+k]))>.02);
        const left=point.map((_,k)=>pos[start+6+k]-pos[start+k]),crest=point.map((_,k)=>pos[start+3+k]-pos[start+k]);
        assert.ok(Math.hypot(left[1]*crest[2]-left[2]*crest[1],left[2]*crest[0]-left[0]*crest[2],left[0]*crest[1]-left[1]*crest[0])>.0005);
        // 上下脊线在边缘轴的相反侧，避免以重合薄片冒充实体。
        const top=point.map((v,k)=>pos[start+3+k]-v),bottom=point.map((v,k)=>pos[start+9+k]-v);
        assert.ok(top.reduce((sum,v,k)=>sum+v*bottom[k],0)<0);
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
      assert.equal(alpha[(g*8+7)*structureStride],closed?1:0);
    }
  }
  for(const p of [0,.1,.3]){writeWorldStructure(pos,alpha,'connection',p);assert.equal(alpha[51*structureStride],0);}
  writeWorldStructure(pos,alpha,'connection',1);assert.equal(alpha[51*structureStride],1);
});

test('六章 1001 相位连续取样，已显示三角面不退化且脊线不突变',()=>{
  const {index}=structureTopology(),[pos,alpha]=make();
  for(const kind of brandKinds){
    let previous;
    for(let i=0;i<=1000;i++){
      writeWorldStructure(pos,alpha,kind,i/1000);
      if(previous)assert.ok(pos.every((v,j)=>Math.abs(v-previous[j])<.004));
      previous=pos.slice();
      for(let j=0;j<index.length;j+=3){
        if(alpha[index[j]]<.002)continue;
        const a=index[j]*3,b=index[j+1]*3,c=index[j+2]*3;
        const u=[0,1,2].map(k=>pos[b+k]-pos[a+k]),v=[0,1,2].map(k=>pos[c+k]-pos[a+k]);
        assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>.004);
      }
    }
  }
});
