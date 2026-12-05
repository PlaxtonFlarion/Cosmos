import {test} from 'node:test';
import assert from 'node:assert/strict';
import {kineticPose,kineticPartCounts,hingeX,assemblyPose} from '../src/engine/brand-kinetics.ts';
const flat=p=>[...p.position,...p.rotation,...p.scale];
const near=(a,b,tolerance=1e-10)=>assert.ok(Math.abs(a-b)<tolerance,`${a} != ${b}`);
test('24 个实体部件连续、可逆、有界且不产生负缩放',()=>{
  let count=0;
  for(const [kind,parts] of Object.entries(kineticPartCounts))for(let i=0;i<parts;i++){
    count++;
    let previous=flat(kineticPose(kind,i,0));
    for(let j=1;j<=1000;j++){
      const p=kineticPose(kind,i,j/1000),current=flat(p);
      assert.ok(current.every(Number.isFinite));
      assert.ok(p.scale.every(v=>v>.2&&v<1.3));
      assert.ok(p.position.every(v=>Math.abs(v)<1.6));
      assert.ok(current.every((v,k)=>Math.abs(v-previous[k])<.06));
      assert.deepEqual(p,kineticPose(kind,i,j/1000));
      previous=current;
    }
    assert.deepEqual(kineticPose(kind,i,NaN),kineticPose(kind,i,0));
    assert.deepEqual(kineticPose(kind,i,2),kineticPose(kind,i,1));
    assert.notDeepEqual(kineticPose(kind,i,.5),kineticPose(kind,i,1));
  }
  assert.equal(count,24);
});
test('铰链固定支点，六章最终回到既有轮廓与部件位置',()=>{
  const center=[.57,-.28,.33],arm=.48;
  for(let i=0;i<1000;i++){
    const d=-1.3+2.6*i/999,c=hingeX(center,arm,d);
    near(c[1]+arm*Math.cos(d),center[1]+arm);
    near(c[2]+arm*Math.sin(d),center[2]);
  }
  const ends={orbit:[[0,0,0],[0,0,0],[0,0,0]],light:[[0,0,0],[0,0,0],...Array.from({length:4},(_,i)=>[Math.cos(-.65+i*.43)*1.16,Math.sin(-.65+i*.43)*1.16,-.08+i*.13])],time:[[-.57,.28,-.33],[0,0,0],[.57,-.28,.33],[.81,-.38,.46]],space:[[0,0,0],[0,0,-.12]],mind:[[0,0,0],...Array.from({length:3},(_,i)=>[Math.cos(Math.PI/2+i*2*Math.PI/3+.55)*.76,Math.sin(Math.PI/2+i*2*Math.PI/3+.55)*.76,-.13+i*.09]),[0,0,0]],connection:[[-.54,.18,-.06],[.54,-.18,.13],[0,0,0],[.54,-.18,.36]]};
  for(const [kind,positions] of Object.entries(ends))positions.forEach((position,i)=>kineticPose(kind,i,1).position.forEach((v,k)=>near(v,position[k])));
  const bridge=kineticPose('connection',2,1);near(bridge.scale[0],.92);near(bridge.scale[1],.85);
  assert.ok(kineticPose('space',1,.65).position[2]>kineticPose('space',1,0).position[2]);
  assert.ok(kineticPose('connection',2,.8).scale[0]>kineticPose('connection',2,.5).scale[0]);
});

test('双星桥的完整轴线两端始终对齐当前双星中心',()=>{
  for(let i=0;i<=1000;i++){
    const p=i/1000,bridge=assemblyPose('connection',2,p);
    const [x,y,z]=bridge.rotation,L=.75*bridge.scale[0];
    const delta=[L*Math.cos(y)*Math.cos(z),L*Math.sin(z),-L*Math.sin(y)*Math.cos(z)];
    for(const [index,sign] of [[0,-1],[1,1]]){
      const center=kineticPose('connection',index,p).position;
      center.forEach((v,j)=>near(v,bridge.position[j]+sign*delta[j]));
    }
    assert.deepEqual(bridge,assemblyPose('connection',2,p));assert.equal(x,0);
  }
});
