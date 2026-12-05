import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sculptBand, sculptCrystal } from '../src/engine/brand-geometry.ts';
import { createBrandStage, isBrandKind } from '../src/engine/brand-stage.ts';

test('实体网格索引合法、确定、三角形非退化', () => {
  const models = [
    sculptBand({radius:.91,width:.27,depth:.13,arc:Math.PI*1.83,wave:.13,twist:.5}),
    sculptBand({radius:.67,width:.24,depth:.115,squareness:.36,arc:Math.PI*1.82}),
    sculptBand({radius:.91,width:.32,depth:.10,wave:.23,twist:1}),
    sculptCrystal(.76,1.14,.86,3),
    sculptCrystal(.3,.37,.37,8),
  ];
  for(const data of models) {
    assert.equal(data.positions.length%3,0);
    assert.equal(data.indices.length%3,0);
    assert.ok(data.positions.every(Number.isFinite));
    const count=data.positions.length/3;
    assert.ok(data.indices.every(i=>Number.isInteger(i)&&i>=0&&i<count));
    for(let i=0;i<data.indices.length;i+=3) {
      const [a,b,c]=data.indices.slice(i,i+3).map(n=>data.positions.slice(n*3,n*3+3));
      const u=b.map((v,j)=>v-a[j]),v=c.map((v,j)=>v-a[j]);
      assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-9);
    }
  }
  assert.deepEqual(sculptBand({radius:1,width:.2,depth:.1}),sculptBand({radius:1,width:.2,depth:.1}));
  assert.equal(isBrandKind('orbit'),true);
  assert.equal(isBrandKind('unknown'),false);
});

test('懒加载期间只使用最新目标，离页后不创建渲染器',async()=>{
  let resolve;
  const pending=new Promise(r=>{resolve=r});
  const calls=[];
  let creations=0;
  const stage=createBrandStage(()=>pending);
  const a={kind:'orbit'},b={kind:'light'};
  stage.show(a); stage.show(b);
  resolve({createBrandRenderer:()=>{creations++;return {show:x=>calls.push(x),dispose:()=>calls.push('dispose')};}});
  await pending; await Promise.resolve();
  assert.equal(creations,1);
  assert.deepEqual(calls,[b]);
  stage.show(null);stage.dispose();
  assert.deepEqual(calls,[b,null,'dispose']);
  const late=createBrandStage(async()=>({createBrandRenderer:()=>{throw Error('不得创建');}}));
  late.show(a);late.dispose();await Promise.resolve();
});

test('完整织带共享首尾索引，每条网格边恰好由两个三角面连接', () => {
  const data = sculptBand({radius:1,width:.3,depth:.1,wave:.2,twist:1});
  assert.equal(data.positions.length/3,96*8);
  const edges = new Map();
  for(let i=0;i<data.indices.length;i+=3) {
    const triangle=data.indices.slice(i,i+3);
    for(let j=0;j<3;j++){
      const key=[triangle[j],triangle[(j+1)%3]].sort((a,b)=>a-b).join(':');
      edges.set(key,(edges.get(key)??0)+1);
    }
  }
  assert.ok([...edges.values()].every(count=>count===2));
  const cut=sculptBand({radius:1,width:.3,depth:.1,arc:Math.PI});
  assert.equal(cut.positions.length/3,(49+2)*8);
});
