import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deformationOffsets,deformationPhase} from '../src/engine/brand-deform.ts';
import {artRibbon,cutCrystal} from '../src/engine/brand-art.ts';
import {surfaceSampler} from '../src/engine/brand-morph.ts';
const gem=(r,t,b,s)=>cutCrystal(r,t,b,s);
const meshes={orbit:[artRibbon('orbit'),artRibbon('orbit',1),gem(.3,.37,.37,8)],light:[gem(.67,1.02,.78,3),artRibbon('light'),...Array.from({length:4},(_,i)=>gem(.14+i*.025,.37,.22,3))],time:[...Array.from({length:3},(_,i)=>artRibbon('time',i)),gem(.14,.21,.21,4)],space:[artRibbon('space'),artRibbon('space',1)],mind:[artRibbon('mind'),...Array.from({length:3},()=>gem(.23,.61,.27,6)),gem(.17,.24,.24,5)],connection:[artRibbon('connection'),artRibbon('connection',1),artRibbon('bridge'),gem(.12,.18,.18,5)]};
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
