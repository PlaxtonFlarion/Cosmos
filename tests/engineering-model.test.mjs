import {test} from 'node:test';
import assert from 'node:assert/strict';
import {engineeringFrame,engineeringSteps,engineeringSeries,sandboxControls} from '../src/engine/engineering-model.ts';
const ids=['appserver','memrix','framix','fabric','mind','aether'];
const modes=['normal','fault','compare'];
test('六章三个独立场景的全部步骤确定、可回放，指标与轨迹有限',()=>{
  for(const id of ids)for(const mode of modes)for(let step=0;step<=engineeringSteps;step++){
    const f=engineeringFrame(id,mode,step);
    assert.deepEqual(f,engineeringFrame(id,mode,step));
    assert.equal(f.nodes.length,4);assert.equal(f.metrics.length,3);
    assert.ok(f.active>=0&&f.active<4);
    assert.equal(f.trace.length,step+1);assert.ok(f.trace.every(Number.isFinite));
    assert.ok(f.event&&f.trend&&!JSON.stringify(f).includes('NaN'));
    if(step)assert.deepEqual(f.trace.slice(0,-1),engineeringFrame(id,mode,step-1).trace);
  }
  for(const id of ids)assert.deepEqual(engineeringFrame(id,'normal',NaN),engineeringFrame(id,'normal',0));
});
test('效果去重、内存释放、帧缺失、预算与授权隔离、设备重试均有可观察差异',()=>{
  const get=(id,mode)=>engineeringFrame(id,mode,12);
  assert.equal(get('appserver','fault').metrics[0].value,'1');
  assert.ok(Number(get('appserver','compare').metrics[0].value)>1);
  assert.equal(get('memrix','normal').metrics[0].value,'100 MiB');
  assert.equal(get('memrix','fault').metrics[0].value,'148 MiB');
  assert.equal(get('framix','fault').nodes[3],'3 帧缺失');
  assert.notEqual(get('framix','fault').metrics[2].value,'0.0 ms');
  assert.ok(Number(get('fabric','fault').metrics[2].value)<=Number(get('fabric','normal').metrics[2].value));
  assert.ok(Number(get('mind','fault').metrics[0].value)<Number(get('mind','normal').metrics[0].value));
  for(const mode of modes)assert.equal(get('mind',mode).metrics[2].value,'0');
  assert.equal(get('aether','fault').metrics[0].value,'12 / 12');
  assert.equal(get('aether','fault').metrics[1].value,'1');
  assert.equal(get('aether','compare').metrics[0].value,'11 / 12');
  for(const mode of modes)for(let step=0;step<=12;step++){
    const f=engineeringFrame('aether',mode,step);
    assert.equal(Number.parseInt(f.nodes[0])+Number.parseInt(f.nodes[2])+Number.parseInt(f.nodes[3]),12);
  }
});

test('全域沙箱单次序列覆盖所有整数事件且历史快照独立',()=>{
  for(const [id,[a,b]] of Object.entries(sandboxControls)){
    for(let x=a.min;x<=a.max;x+=a.step)for(let y=b.min;y<=b.max;y+=b.step){
      const frames=Array.from(engineeringSeries(id,'compare',12,[x,y]));
      assert.equal(frames.length,13);
      for(let i=0;i<frames.length;i++){
        const f=frames[i];
        assert.equal(f.trace.length,i+1);
        assert.ok(f.trace.every(Number.isFinite));
        assert.deepEqual(f,engineeringFrame(id,'compare',i,[x,y]));
        if(i){
          assert.notEqual(f.trace,frames[i-1].trace);
          assert.deepEqual(f.trace.slice(0,-1),frames[i-1].trace);
          assert.notEqual(f.metrics,frames[i-1].metrics);
        }
      }
    }
  }
});
