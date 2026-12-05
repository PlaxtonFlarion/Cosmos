import {test} from 'node:test';
import assert from 'node:assert/strict';
import {brandKinds} from '../src/engine/brand-timeline.ts';
import {miniatureFrame,miniatureLayers,miniatureTitles} from '../src/engine/voyage-miniatures.ts';
test('六种独立微场景、完整相位、确定性往返、固定图层与有限路径',()=>{
  assert.equal(new Set(Object.values(miniatureTitles)).size,6);
  assert.equal(new Set(brandKinds.map(k=>miniatureFrame(k,.5).structure)).size,6);
  for(const kind of brandKinds){
    const first=miniatureFrame(kind,0),last=miniatureFrame(kind,1);
    assert.notDeepEqual(first,last);
    assert.ok(first.surface.length>0&&last.surface.length>0&&last.energy.length>0);
    assert.deepEqual(miniatureFrame(kind,NaN),first);
    assert.deepEqual(miniatureFrame(kind,2),last);
    for(let i=0;i<=240;i++){
      const p=i/240,frame=miniatureFrame(kind,p);
      assert.deepEqual(Object.keys(frame),miniatureLayers);
      for(const path of Object.values(frame)){
        assert.ok((path===''||path.startsWith('M'))&&!/NaN|Infinity|undefined/.test(path));
        assert.ok(path.length<18000);
      }
      assert.deepEqual(frame,miniatureFrame(kind,p));
    }
  }
});
