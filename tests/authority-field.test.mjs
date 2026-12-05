import {test} from 'node:test';
import assert from 'node:assert/strict';
import {acquire,writeResource,emptyAuthority,emptyReceiver,authorityFrames} from '../src/engine/authority-field.ts';

test('CAS 与租约各自限制权威获取，拒绝不修改版本或令牌',()=>{
  const a=acquire(emptyAuthority,'A',0,0);
  assert.deepEqual(a.grant,{worker:'A',token:1});
  for(const [expected,reason] of [[0,'version'],[1,'leased']]){
    const blocked=acquire(a.authority,'B',expected,2);
    assert.equal(blocked.reason,reason);
    assert.equal(blocked.authority,a.authority);
    assert.equal(blocked.grant,null);
  }
  const b=acquire(a.authority,'B',1,3);
  assert.deepEqual(b.grant,{worker:'B',token:2});
  assert.equal(b.authority.version,2);
  assert.equal(b.authority.expires,6);
});
test('接收端在看到新令牌前不凭空拒绝旧令牌，看到后拒绝旧写入',()=>{
  const a={worker:'A',token:1},b={worker:'B',token:2};
  assert.equal(writeResource(emptyReceiver,a,true).value,'A');
  const published=writeResource(emptyReceiver,b,true);
  assert.deepEqual(writeResource(published,a,true),{highest:2,value:'B',accepted:1,rejected:1});
  assert.deepEqual(writeResource(published,a,false),{highest:2,value:'A',accepted:2,rejected:0});
  assert.equal(writeResource(published,b,true).accepted,2);
});
test('七个事件可确定性回溯，校验与无校验分支仅在旧令牌写入时分叉',()=>{
  const frames=authorityFrames();
  assert.deepEqual(frames,authorityFrames());
  assert.equal(frames.length,7);
  assert.equal(frames[2].outcome,'version');
  assert.equal(frames[3].active,null);
  assert.equal(frames[4].active,'B');
  assert.equal(frames[4].protectedResource.highest,0);
  for(const f of frames.slice(0,-1))assert.deepEqual(f.protectedResource,f.unprotectedResource);
  const last=frames.at(-1);
  assert.equal(last.protectedResource.value,'B');
  assert.equal(last.unprotectedResource.value,'A');
  assert.equal(last.protectedResource.rejected,1);
  assert.equal(last.tokens.A,1);
  assert.equal(last.tokens.B,2);
});
