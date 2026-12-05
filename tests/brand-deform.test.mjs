import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generatedPoint,generatedOffsets,shapeWeights} from '../src/engine/brand-generative.ts';
import {deformationOffsets,deformationPhase} from '../src/engine/brand-deform.ts';
import {artRibbon,cutCrystal} from '../src/engine/brand-art.ts';
import {packSigned,unpackSigned,offsetRange} from '../src/engine/vertex-packing.ts';
import {surfaceSampler} from '../src/engine/brand-morph.ts';
const gem=(r,t,b,s,cut)=>cutCrystal(r,t,b,s,cut);
const meshes={orbit:[artRibbon('orbit'),artRibbon('orbit',1),gem(.3,.37,.37,8,'orbit')],light:[gem(.67,1.02,.78,3,'light'),artRibbon('light'),...Array.from({length:4},(_,i)=>gem(.14+i*.025,.37,.22,3,'light'))],time:[...Array.from({length:3},(_,i)=>artRibbon('time',i)),gem(.14,.21,.21,4,'time')],space:[artRibbon('space'),artRibbon('space',1)],mind:[artRibbon('mind'),...Array.from({length:3},()=>gem(.23,.61,.27,6,'mind')),gem(.17,.24,.24,5,'mind')],connection:[artRibbon('connection'),artRibbon('connection',1),artRibbon('bridge'),gem(.12,.18,.18,5,'connection')]};
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
test('六章 24 个真实部件的形变有界、可逆且端点复位',()=>{
  for(const [kind,parts] of Object.entries(meshes)){
    assert.equal(deformationPhase(kind,0),0);assert.equal(deformationPhase(kind,1),0);assert.equal(deformationPhase(kind,NaN),0);
    let peak=0,previous=0;
    for(let i=0;i<=1000;i++){const p=deformationPhase(kind,i/1000);assert.ok(p>=0&&p<=1);assert.ok(Math.abs(p-previous)<.02);assert.equal(p,deformationPhase(kind,i/1000));previous=p;peak=Math.max(peak,p);}
    assert.ok(peak>.99);
    parts.forEach(({positions,indices},part)=>{
      const delta=deformationOffsets(kind,part,positions),seen=new Map();
      assert.ok(delta.every(v=>Number.isFinite(v)&&Math.abs(v)<.5));assert.ok(delta.some(v=>Math.abs(v)>.01));
      for(let i=0;i<positions.length;i+=3){const key=positions.slice(i,i+3).map(n=>Math.round(n*1e7)).join(',');const value=delta.slice(i,i+3);if(seen.has(key))value.forEach((v,k)=>near(v,seen.get(key)[k]));else seen.set(key,value);}
      for(const amount of [0,.25,.5,.75,1]){
        for(let i=0;i<indices.length;i+=3){const [a,b,c]=indices.slice(i,i+3).map(j=>positions.slice(j*3,j*3+3).map((v,k)=>v+amount*delta[j*3+k]));const u=b.map((v,k)=>v-a[k]),v=c.map((v,k)=>v-a[k]);assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-9);}
      }
    });
  }
});
test('相同面积采样的重心权重在变形三角面上精确追踪粒子',()=>{
  for(const [kind,parts] of Object.entries(meshes))parts.forEach(({positions,indices},part)=>{
    const delta=deformationOffsets(kind,part,positions),sample=surfaceSampler(positions,indices);
    for(const amount of [0,.2,.6,1]){
      const deformed=positions.map((v,i)=>v+delta[i]*amount);
      for(let i=0;i<32;i++){const rest=sample(i,32),shift=sample(i,32,delta),expected=sample(i,32,deformed);expected.forEach((v,k)=>near(v,rest[k]+shift[k]*amount));}
    }
  });
});

test('六章种子曲面复现、局部坐标连续、双目标权重有界且端点复位',()=>{
  const kinds=Object.keys(meshes);
  assert.equal(new Set(kinds.map(k=>generatedPoint(k,0,.31,.48,.25).join(':'))).size,6);
  for(const kind of kinds){
    let previous=[0,0];
    for(let i=0;i<=1000;i++){
      const p=i/1000,w=shapeWeights(kind,p);
      assert.ok(w.every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&w[0]+w[1]<=1+1e-12);
      assert.ok(w.every((v,j)=>Math.abs(v-previous[j])<.02));previous=w;
      assert.deepEqual(w,shapeWeights(kind,p));
    }
    for(const p of [0,1,NaN])assert.deepEqual(shapeWeights(kind,p),[0,0]);
    assert.ok(shapeWeights(kind,.65)[1]>.7);
    for(const x of [-.75,.75])assert.deepEqual(generatedPoint('connection',2,x,0,0),[x,0,0]);
  }
});
test('真实部件双目标生成网格不退化，端盖无裂缝，粒子重心与渲染曲面一致',()=>{
  for(const [kind,parts] of Object.entries(meshes))parts.forEach(({positions,indices},part)=>{
    const a=deformationOffsets(kind,part,positions),b=generatedOffsets(kind,part,positions),sample=surfaceSampler(positions,indices);
    assert.deepEqual(b,generatedOffsets(kind,part,positions));
    assert.ok(b.every(v=>Number.isFinite(v)&&Math.abs(v)<.5)&&b.some(v=>Math.abs(v)>.01));
    const seen=new Map();
    for(let i=0;i<positions.length;i+=3){
      const key=positions.slice(i,i+3).map(n=>Math.round(n*1e7)).join(','),delta=b.slice(i,i+3);
      if(seen.has(key))delta.forEach((v,k)=>near(v,seen.get(key)[k]));else seen.set(key,delta);
    }
    for(const [wa,wb] of [[0,1],...Array.from({length:11},(_,i)=>shapeWeights(kind,i/10))]){
      const actual=positions.map((v,i)=>v+wa*a[i]+wb*b[i]);
      let volume=0;
      for(let i=0;i<indices.length;i+=3){
        const [x,y,z]=indices.slice(i,i+3).map(j=>actual.slice(j*3,j*3+3));
        const u=y.map((v,k)=>v-x[k]),v=z.map((n,k)=>n-x[k]);
        const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
        assert.ok(Math.hypot(...n)>1e-9);volume+=(x[0]*n[0]+x[1]*n[1]+x[2]*n[2])/6;
      }
      assert.ok(volume>0);
      for(let i=0;i<32;i++){
        const p=sample(i,32),d=sample(i,32,a),g=sample(i,32,b);
        sample(i,32,actual).forEach((v,k)=>near(v,p[k]+wa*d[k]+wb*g[k]));
      }
    }
  });
});

test('24 个真实部件的压缩位移误差有界，端盖一致且批量粒子采样等价',()=>{
  for(const [kind,parts] of Object.entries(meshes))parts.forEach(({positions,indices},part)=>{
    const rest=Float32Array.from(positions),sample=surfaceSampler(rest,indices);
    const fields=[deformationOffsets(kind,part,rest),generatedOffsets(kind,part,rest)];
    const decoded=fields.map(field=>{
      const packed=packSigned(field,offsetRange),out=unpackSigned(packed,offsetRange);
      assert.equal(packed.byteLength,field.byteLength/2);
      field.forEach((v,i)=>near(v,out[i],offsetRange/32767/2+1e-7));
      const seen=new Map();
      for(let i=0;i<rest.length;i+=3){
        const key=Array.from(rest.slice(i,i+3)).join(','),delta=Array.from(packed.slice(i,i+3));
        if(seen.has(key))assert.deepEqual(delta,seen.get(key));else seen.set(key,delta);
      }
      return out;
    });
    for(const [wa,wb] of [[1,0],[0,1],[.2,.6]]){
      const actual=rest.map((v,j)=>v+wa*decoded[0][j]+wb*decoded[1][j]);
      let volume=0;
      for(let i=0;i<indices.length;i+=3){
        const [a,b,c]=indices.slice(i,i+3).map(j=>actual.slice(j*3,j*3+3));
        const u=b.map((v,k)=>v-a[k]),v=c.map((n,k)=>n-a[k]);
        const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
        assert.ok(Math.hypot(...n)>1e-9);volume+=(a[0]*n[0]+a[1]*n[1]+a[2]*n[2])/6;
      }
      assert.ok(volume>0);
    }
    for(let i=0;i<32;i++){
      const values=[rest,...decoded];
      assert.deepEqual(sample.many(i,32,values),values.map(v=>sample(i,32,v)));
      const [p,a,b]=sample.many(i,32,values);
      for(const [wa,wb] of [[0,0],[1,0],[0,1],[.2,.6]]){
        const actual=rest.map((v,j)=>v+wa*decoded[0][j]+wb*decoded[1][j]);
        sample(i,32,actual).forEach((v,j)=>near(v,p[j]+wa*a[j]+wb*b[j]));
      }
    }
  });
});
