import {test} from 'node:test';
import assert from 'node:assert/strict';
import {continuumFrame,continuumProgress,isContinuumId} from '../src/engine/voyage-continuum.ts';
const ids=['appserver-memrix','memrix-framix','framix-fabric','fabric-mind','mind-aether'];
test('五组连续剪辑共享相邻端点、同拓扑且正逆向确定',()=>{
  const values=path=>path.match(/-?\d+(?:\.\d+)?/g).map(Number);
  for(const [index,id] of ids.entries()){
    assert.ok(isContinuumId(id));
    const start=continuumFrame(id,0),end=continuumFrame(id,1);
    if(index>0)assert.deepEqual(start.paths,continuumFrame(ids[index-1],1).paths);
    assert.equal(start.mix,0);assert.equal(end.mix,1);
    assert.equal(start.pulse,0);assert.equal(end.pulse,0);
    let prev=start;
    for(let i=1;i<=1000;i++){
      const f=continuumFrame(id,i/1000);
      assert.deepEqual(f,continuumFrame(id,i/1000));
      assert.ok(f.mix>=prev.mix&&f.pulse>=0&&f.pulse<=1);
      assert.equal(f.paths.length,4);
      f.paths.forEach((path,j)=>{
        const n=values(path),old=values(prev.paths[j]);
        assert.equal(n.length,8);
        assert.ok(n.every((v,k)=>Number.isFinite(v)&&Math.abs(v-old[k])<3));
      });
      prev=f;
    }
    assert.deepEqual(continuumFrame(id,NaN),start);
    assert.deepEqual(continuumFrame(id,2),end);
  }
  assert.equal(isContinuumId('toString'),false);
});
test('可见区从进入到离开完整映射，尺寸异常安全回退',()=>{
  for(const h of [200,390,600])for(const v of [400,800,1200]){
    assert.equal(continuumProgress(v,h,v),0);
    assert.equal(continuumProgress((v-h)/2,h,v),.5);
    assert.equal(continuumProgress(-h,h,v),1);
    assert.equal(continuumProgress(NaN,h,v),0);
  }
});
