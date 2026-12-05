import {test} from 'node:test';
import assert from 'node:assert/strict';
import {artRibbon,cutCrystal,partFormation,ribbonSection,machiningSection} from '../src/engine/brand-art.ts';
function verify(data){
  const {positions,indices}=data;
  assert.ok(positions.every(Number.isFinite));assert.ok(indices.every(i=>i>=0&&i<positions.length/3&&Number.isInteger(i)));
  const edges=new Map();let volume=0;
  const keys=Array.from({length:positions.length/3},(_,i)=>positions.slice(i*3,i*3+3).map(n=>Math.round(n*1e7)).join(','));
  for(let i=0;i<indices.length;i+=3){
    const tri=indices.slice(i,i+3),[a,b,c]=tri.map(j=>positions.slice(j*3,j*3+3));
    const u=b.map((n,k)=>n-a[k]),v=c.map((n,k)=>n-a[k]);
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    assert.ok(Math.hypot(...n)>1e-9);
    volume+=(a[0]*n[0]+a[1]*n[1]+a[2]*n[2])/6;
    for(let j=0;j<3;j++){const x=keys[tri[j]],y=keys[tri[(j+1)%3]],key=[x,y].sort().join('|');const entry=edges.get(key)??[0,0];entry[0]++;entry[1]+=x<y?1:-1;edges.set(key,entry);}
  }
  assert.ok([...edges.values()].every(([count,winding])=>count===2&&winding===0),'闭合且绕序一致');
  assert.ok(volume>0,'外向绕序');
}
test('独立轮廓网格闭合、外向、非退化且确定',()=>{
  for(const kind of ['orbit','light','time','space','mind','connection','bridge'])for(const variant of [0,1]){
    const mesh=artRibbon(kind,variant);verify(mesh);assert.deepEqual(mesh,artRibbon(kind,variant));assert.ok(mesh.indices.length/3<3600);
  }
  for(const sides of [3,4,5,6,8])verify(cutCrystal(.5,.8,.6,sides));
});
test('六章部件成形节拍可逆、单调且终点完整',()=>{
  for(const kind of ['orbit','light','time','space','mind','connection'])for(let part=0;part<6;part++){
    let previous=0;assert.equal(partFormation(kind,part,0),0);
    for(let i=0;i<=1000;i++){const p=partFormation(kind,part,i/1000);assert.ok(p>=previous-1e-12&&p<=1);assert.equal(p,partFormation(kind,part,i/1000));previous=p;}
    assert.equal(previous,1);
  }
  assert.notEqual(partFormation('connection',0,.4),partFormation('connection',3,.4));
});

test('七类雕塑截面独立、有界且闭环周期一致，沿中心线连续变化',()=>{
  const kinds=['orbit','light','time','space','mind','connection','bridge'];
  assert.equal(new Set(kinds.map(k=>JSON.stringify(ribbonSection(k,0,.37)))).size,7);
  for(const kind of kinds)for(const variant of [0,1]){
    let prev=ribbonSection(kind,variant,0);
    assert.deepEqual(ribbonSection(kind,variant,NaN),prev);
    for(let i=1;i<=1000;i++){
      const s=ribbonSection(kind,variant,i/1000);
      assert.ok(s[0]>=.65&&s[0]<=1.25&&s[1]>=.65&&s[1]<=1.25&&s[2]>=.3&&s[2]<=1);
      assert.ok(s.every((n,j)=>Math.abs(n-prev[j])<.02));
      prev=s;
    }
    if(kind==='space'||kind==='mind')assert.ok(prev.every((n,j)=>Math.abs(n-ribbonSection(kind,variant,0)[j])<1e-10));
  }
});

test('品牌独立晶体切工保持闭合、确定性与正向体积',()=>{
  const cuts=['classic','orbit','light','time','mind','connection'];
  const meshes=cuts.map(cut=>cutCrystal(.5,.8,.6,6,cut));
  assert.equal(new Set(meshes.map(m=>JSON.stringify(m.positions))).size,cuts.length);
  for(let i=0;i<cuts.length;i++){verify(meshes[i]);assert.deepEqual(meshes[i],cutCrystal(.5,.8,.6,6,cuts[i]));}
  for(const cut of cuts)for(const sides of [3,4,5,8])verify(cutCrystal(.5,.8,.6,sides,cut));
});

test('实体凹槽和加工肩线连续有界，所有顶点携带可用材质区域',()=>{
  const kinds=['orbit','light','time','space','mind','connection','bridge'];
  for(const kind of kinds)for(const variant of [0,1]){
    const data=artRibbon(kind,variant);
    verify(data);
    assert.equal(data.finish.length,data.positions.length/3);
    assert.ok(data.finish.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
    assert.ok(Math.max(...data.finish)-Math.min(...data.finish)>.2);
    const first=machiningSection(kind,variant,0),last=machiningSection(kind,variant,1);
    assert.ok(first.every((v,i)=>Math.abs(v-last[i])<1e-12));
    for(let i=0;i<=1000;i++)assert.ok(machiningSection(kind,variant,i/1000).every(v=>v>=0&&v<=1));
  }
  for(const cut of ['orbit','light','time','mind','connection']){
    const data=cutCrystal(.5,.8,.6,6,cut);
    verify(data);assert.equal(data.finish.length,data.positions.length/3);assert.ok(data.finish.includes(.88));
  }
});
