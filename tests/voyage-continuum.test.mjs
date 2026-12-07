import {test} from 'node:test';
import assert from 'node:assert/strict';
import {continuumFrame,continuumProgress,isContinuumId} from '../src/engine/voyage-continuum.ts';
import {continuumBetween,readContinuumShape} from '../src/engine/voyage-continuum-model.ts';
import {universes} from '../src/content/universes.ts';
import {voyageCuts} from '../src/content/voyage-cuts.ts';
const ids=['memrix-framix','framix-mind','mind-aether','aether-fabric','fabric-appserver'];
test('五段过场与注册表相邻世界严格对应',()=>{
 assert.deepEqual(voyageCuts.map(c=>c.from+'-'+c.to),ids);
 assert.deepEqual(universes.slice(1).map((u,i)=>universes[i].slug+'-'+u.slug),ids);
});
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

test('构建端静态路径经解析后与实时曲线在所有相位完全一致',()=>{
  for(const id of ids){
    const from=readContinuumShape(continuumFrame(id,0).paths.join(' '));
    const to=readContinuumShape(continuumFrame(id,1).paths.join(' '));
    assert.ok(from&&to);
    for(let i=0;i<=1000;i++)assert.deepEqual(continuumBetween(from,to,i/1000),continuumFrame(id,i/1000));
  }
  for(const path of [null,undefined,'','M1 2 C3 4 5 6 7 8','9'.repeat(400)+' '+Array(31).fill(0).join(' ')])assert.equal(readContinuumShape(path),undefined);
});
