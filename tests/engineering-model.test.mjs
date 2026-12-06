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

test('Aether 等时 FIFO 压缩状态与显式任务队列逐事件等价',()=>{
  // 独立队列参考实现：覆盖最多一次设备失效的教学边界，验证真实任务身份。
  for(let capacity=1;capacity<=6;capacity++)for(let fault=0;fault<=11;fault++){
    const failure=fault?fault+1:0,pending=Array.from({length:12},(_,i)=>i+1),running=[];
    let done=0,retries=0;
    for(let step=0;step<=12;step++){
      let failed=0;
      if(step){
        for(const task of running.splice(0)){
          if(step===failure&&!failed){failed=task;pending.unshift(task);retries++;}
          else done++;
        }
        const available=capacity-(failure>0&&step>=failure&&step<=failure+1?1:0);
        while(running.length<available&&pending.length)running.push(pending.shift());
      }
      const frame=engineeringFrame('aether','compare',step,[capacity,fault]);
      assert.deepEqual(frame.nodes,[pending.length+' 等待',capacity+' 台配置设备',running.length+' 运行',done+' 完成']);
      assert.equal(frame.metrics[1].value,String(retries));
      if(step)assert.equal(frame.event,failed?'任务 '+failed+' 失去设备，回到队列':'完成 '+done+' / 12；运行 '+running.length+'，等待 '+pending.length);
      assert.equal(frame.trace.at(-1),done);
    }
  }
});
