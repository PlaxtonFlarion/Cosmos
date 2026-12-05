import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGpuTiming} from '../src/engine/gpu-timing.ts';
function fake(supported=true){
  let count=0,deleted=0,active=0,ready=false,disjoint=false,lost=false,reads=0;
  const ext={TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2};
  const gl={
    QUERY_RESULT_AVAILABLE:3,QUERY_RESULT:4,
    getExtension:()=>supported?ext:null,
    isContextLost:()=>lost,
    getParameter:()=>disjoint,
    createQuery:()=>({id:++count}),
    beginQuery(){assert.equal(active,0);active++;},
    endQuery(){assert.equal(active,1);active--;},
    deleteQuery(){deleted++;},
    getQueryParameter(_q,kind){if(kind===3)return ready;assert.ok(ready,'不可阻塞读取未完成查询');reads++;return 12e6;},
  };
  return {gl,ready(v){ready=v;},disjoint(v){disjoint=v;},lose(){lost=true;active=0;},restore(){lost=false;},stats:()=>({count,deleted,active,reads})};
}
test('GPU 计时只保留一个查询、可用后读取、丢弃无效计时并释放',()=>{
  const f=fake(),timer=createGpuTiming(f.gl);
  assert.equal(timer.source,'gpu');
  assert.equal(timer.begin(0),null);assert.equal(timer.end(2),null);
  assert.equal(timer.begin(16),null);assert.equal(timer.end(18),null);
  assert.deepEqual(f.stats(),{count:1,deleted:0,active:0,reads:0});
  f.ready(true);
  assert.equal(timer.begin(32),12);assert.equal(timer.end(34),null);
  assert.deepEqual(f.stats(),{count:2,deleted:1,active:0,reads:1});
  f.disjoint(true);
  assert.equal(timer.begin(48),null);assert.equal(timer.end(50),null);
  assert.equal(f.stats().deleted,2);
  f.disjoint(false);f.ready(false);
  timer.begin(64);timer.end(66);
  f.lose();timer.reset();assert.equal(timer.source,'cpu-submit');
  f.restore();timer.reset();assert.equal(timer.source,'gpu');
  timer.begin(80);timer.end(82);timer.dispose();
  assert.equal(f.stats().deleted,3);
});
test('不支持计时扩展时使用 CPU 提交耗时，长时间不可用查询自动退出',()=>{
  const f=fake(false),t=createGpuTiming(f.gl);
  assert.equal(t.source,'cpu-submit');assert.equal(t.begin(0),null);assert.equal(t.end(7),7);
  const slow=fake(),q=createGpuTiming(slow.gl);
  q.begin(0);q.end(1);
  for(let i=0;i<4;i++){q.begin(2100+i*16);q.end(2104+i*16);}
  assert.equal(q.source,'cpu-submit');assert.equal(slow.stats().count,1);assert.equal(slow.stats().deleted,1);
  q.begin(3000);assert.equal(q.end(3009),9);
});

test('活动查询在销毁或重置时先结束再删除，上下文丢失不产生 CPU 假样本',()=>{
  const f=fake(),t=createGpuTiming(f.gl);
  t.begin(0);t.reset();assert.deepEqual(f.stats(),{count:1,deleted:1,active:0,reads:0});
  t.begin(10);t.dispose();t.dispose();assert.deepEqual(f.stats(),{count:2,deleted:2,active:0,reads:0});
  const lost=fake(false),fallback=createGpuTiming(lost.gl);
  fallback.begin(0);lost.lose();assert.equal(fallback.end(30),null);fallback.dispose();
});
