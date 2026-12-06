import {test} from 'node:test';
import assert from 'node:assert/strict';
import {engineeringFrame,sandboxControls,normalizeSandbox} from '../src/engine/engineering-model.ts';
import {createEngineeringReplay,topologies,edgeKey} from '../src/engine/engineering-topology.ts';
test('沙箱范围校验、边界参数及所有事件路径保持一致',()=>{
  for(const [id,knobs] of Object.entries(sandboxControls)){
    const [a,b]=knobs;
    assert.deepEqual(normalizeSandbox(id,[NaN,Infinity]),[a.initial,b.initial]);
    assert.deepEqual(normalizeSandbox(id,[-100,999]),[a.min,b.max]);
    assert.deepEqual(createEngineeringReplay(id,[NaN,Infinity]).at(12),createEngineeringReplay(id,[a.initial,b.initial]).at(12));
    for(const x of [a.min,a.initial,a.max])for(const y of [b.min,b.initial,b.max]){
      const custom=[x,y], replay=createEngineeringReplay(id,custom);
      const base=createEngineeringReplay(id);
      const allowed=new Set(topologies[id].edges.map(([a,b])=>edgeKey(a,b)));
      for(let step=0;step<=12;step++){
        const states=replay.at(step),f=states[2].frame;
        assert.deepEqual(states.slice(0,2),base.at(step).slice(0,2));
        assert.deepEqual(f,engineeringFrame(id,'compare',step,custom));
        assert.ok(f.trace.every(n=>Number.isFinite(n)&&n>=replay.lo&&n<=replay.hi));
        assert.ok(states[2].flow.edges.every(e=>allowed.has(e)));
        if(step)assert.deepEqual(f.trace.slice(0,-1),replay.at(step-1)[2].frame.trace);
        if(id==='aether')assert.equal(Number.parseInt(f.nodes[0])+Number.parseInt(f.nodes[2])+Number.parseInt(f.nodes[3]),12);
        if(id==='mind')assert.equal(f.metrics[2].value,'0');
      }
    }
  }
});
test('六章自定义参数实际影响计算、故障分支与恢复',()=>{
  const get=(id,params,step=12)=>engineeringFrame(id,'compare',step,params);
  assert.equal(get('appserver',[1,0]).metrics[0].value,'1');
  assert.equal(get('appserver',[1,1]).metrics[0].value,'4');
  assert.equal(createEngineeringReplay('appserver',[0,0]).at(3)[2].flow.attention,false);
  assert.deepEqual(createEngineeringReplay('appserver',[1,0]).at(5)[2].flow.edges,['0-1','1-3']);
  assert.equal(get('memrix',[36,0]).metrics[0].value,'100 MiB');
  assert.equal(get('memrix',[0,24]).metrics[0].value,'340 MiB');
  assert.equal(get('framix',[60,3]).nodes[3],'4 帧缺失');
  assert.equal(get('framix',[60,0]).metrics[0].value,'200.0 ms');
  assert.equal(get('fabric',[0,0]).metrics[2].value,'0');
  assert.equal(get('fabric',[24,100]).metrics[2].value,'0');
  assert.equal(get('mind',[1,0]).metrics[0].value,'0');
  assert.ok(Number(get('mind',[1,12]).metrics[0].value)>Number(get('mind',[0,12]).metrics[0].value));
  assert.equal(get('aether',[6,0]).metrics[0].value,'12 / 12');
  assert.equal(get('aether',[1,1]).metrics[1].value,'1');
  assert.ok(createEngineeringReplay('aether',[1,1]).at(2)[2].flow.edges.includes('2-0'));
});

test('所有合法参数及预设路径无重复因果边，计数模型保持任务守恒',()=>{
  for(const [id,[a,b]] of Object.entries(sandboxControls)){
    for(let x=a.min;x<=a.max;x+=a.step)for(let y=b.min;y<=b.max;y+=b.step){
      const replay=createEngineeringReplay(id,[x,y]);
      for(let step=0;step<=12;step++)for(const {frame,flow} of replay.at(step)){
        assert.equal(new Set(flow.edges).size,flow.edges.length);
        if(id==='aether')assert.equal([0,2,3].reduce((sum,i)=>sum+parseInt(frame.nodes[i]),0),12);
        if(id==='mind')assert.equal(+frame.metrics[0].value+ +frame.metrics[1].value,step);
      }
    }
  }
});
