import {test} from 'node:test';
import assert from 'node:assert/strict';
import {artRibbon,ribbonBirth,partBirthPhase,partFormation} from '../src/engine/brand-art.ts';

test('扫掠曲面出生相位与顶点一一对应，端盖与闭环连续',()=>{
  for(const [kind,variants] of Object.entries({orbit:2,light:1,time:3,space:2,mind:1,connection:2,bridge:1})){
    for(let variant=0;variant<variants;variant++){
      const g=artRibbon(kind,variant);
      assert.equal(g.pathPhase.length,g.positions.length/3);
      const phases=g.pathPhase.map(t=>ribbonBirth(kind,variant,t));
      assert.ok(phases.every(p=>Number.isFinite(p)&&p>=.14-1e-12&&p<=.82+1e-12));
      const closed=kind==='space'||kind==='mind',ringLength=phases.length-(closed?0:2);
      for(let i=0;i<ringLength;i+=12)assert.ok(phases.slice(i,i+12).every(v=>v===phases[i]));
      if(kind==='space'||kind==='mind'){
        assert.ok(Math.abs(ribbonBirth(kind,variant,0)-ribbonBirth(kind,variant,1))<1e-10);
        assert.ok(Math.abs(phases[0]-phases.at(-1))<.02);
      }else{
        assert.ok(g.pathPhase.slice(-26,-14).every(v=>v===0));
        assert.ok(g.pathPhase.slice(-14,-2).every(v=>v===1));
        assert.deepEqual(g.pathPhase.slice(-2),[0,1]);
        // 两个新增端盖中心必须和其真实端盖的全部面共享出生相位。
        const caps=g.indices.slice(-72);
        for(let i=0;i<caps.length;i+=3){const phase=g.pathPhase[caps[i]];assert.ok(caps.slice(i,i+3).every(v=>g.pathPhase[v]===phase));}
      }
    }
  }
});

test('反向轨道、双向连接及部件时间窗可逆并在终点完全显露',()=>{
  for(let i=0;i<=1000;i++){
    const t=i/1000;
    assert.ok(Math.abs(ribbonBirth('orbit',0,t)-ribbonBirth('orbit',1,1-t))<1e-10);
    assert.ok(Math.abs(ribbonBirth('connection',0,t)-ribbonBirth('connection',1,1-t))<1e-10);
    for(const [kind,n] of Object.entries({orbit:3,light:6,time:4,space:2,mind:5,connection:4})){
      for(let part=0;part<n;part++){
        const b=partBirthPhase(kind,part,.14+.68*t);
        assert.ok(b>=.14-1e-12&&b<.91);
        assert.ok(partFormation(kind,part,b)>.001);
        assert.equal(b,partBirthPhase(kind,part,.14+.68*t));
        assert.equal(partFormation(kind,part,1),1);
        if(i>0)assert.ok(b>partBirthPhase(kind,part,.14+.68*(i-1)/1000));
      }
    }
  }
  assert.ok(ribbonBirth('bridge',0,.5)<ribbonBirth('bridge',0,0));
  assert.equal(ribbonBirth('bridge',0,0),ribbonBirth('bridge',0,1));
});
