import {test} from 'node:test';
import assert from 'node:assert/strict';
import {brandKinds} from '../src/engine/brand-timeline.ts';
import {miniatureFrame,miniatureLayers,miniatureTitles,miniatureOptics,miniatureLightTransform,miniatureCamera,miniatureCameraTransform} from '../src/engine/voyage-miniatures.ts';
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

test('首屏低细分保留全部材质层，动态细分独立恢复',()=>{
  for(const kind of brandKinds)for(const p of [0,.33,.66,1]){
    const compact=miniatureFrame(kind,p,true),full=miniatureFrame(kind,p);
    assert.deepEqual(Object.keys(compact),miniatureLayers);
    assert.ok(Object.values(compact).every(d=>!(/NaN|Infinity|undefined/.test(d))));
    assert.ok(JSON.stringify(compact).length<JSON.stringify(full).length);
    assert.deepEqual(miniatureFrame(kind,p),full);
  }
});

test('六章光学相位独立、连续有界且往返确定',()=>{
  assert.equal(new Set(brandKinds.map(k=>JSON.stringify(miniatureOptics(k,.53)))).size,6);
  for(const kind of brandKinds){
    let previous=miniatureOptics(kind,0);
    assert.notEqual(miniatureLightTransform(previous,0),miniatureLightTransform(miniatureOptics(kind,1),0));
    for(let i=0;i<=1000;i++){
      const p=i/1000,f=miniatureOptics(kind,p);
      assert.ok(Number.isFinite(f.angle)&&Math.abs(f.angle)<=45);
      assert.ok(Number.isFinite(f.travel)&&Math.abs(f.travel)<=40);
      assert.ok(f.exposure>=.6&&f.exposure<=1);
      assert.ok(Math.abs(f.angle-previous.angle)<1&&Math.abs(f.travel-previous.travel)<1&&Math.abs(f.exposure-previous.exposure)<.01);
      assert.deepEqual(f,miniatureOptics(kind,p));
      for(const index of [0,1,2])assert.ok(!/NaN|Infinity|undefined/.test(miniatureLightTransform(f,index)));
      previous=f;
    }
    assert.deepEqual(miniatureOptics(kind,NaN),miniatureOptics(kind,0));
  }
});

test('六种摄影取景连续有界、静态与交互同契约',()=>{
  assert.equal(new Set(brandKinds.map(k=>miniatureCameraTransform(miniatureCamera(k,.42)))).size,6);
  for(const kind of brandKinds){
    let last=miniatureCamera(kind,0);
    for(let i=0;i<=1000;i++){
      const p=i/1000,f=miniatureCamera(kind,p);
      assert.ok(f.every(Number.isFinite));
      assert.ok(Math.abs(f[0])<=6&&Math.abs(f[1])<=4&&Math.abs(f[2])<=2&&f[3]>=.94&&f[3]<=1);
      assert.ok(f.every((v,j)=>Math.abs(v-last[j])<.1));
      assert.deepEqual(f,miniatureCamera(kind,p));last=f;
    }
    assert.notEqual(miniatureCameraTransform(miniatureCamera(kind,0)),miniatureCameraTransform(miniatureCamera(kind,.5)));
  }
});

test('精密时窗使用斜切晶面与有界读取线，往返不累积误差',()=>{
  for(let i=0;i<=1000;i++){
    const p=i/1000,f=miniatureFrame('time',p);
    // 五个独立切片、五条实体读取线；不再使用月相圆弧。
    for(const layer of ['inlay','foreground']){
      assert.equal((f[layer].match(/M/g)||[]).length,5);
      assert.equal((f[layer].match(/Z/g)||[]).length,5);
      assert.doesNotMatch(f[layer],/a|NaN|Infinity/);
    }
    assert.deepEqual(f,miniatureFrame('time',p));
  }
  assert.notEqual(miniatureFrame('time',0).foreground,miniatureFrame('time',1).foreground);
});

test('Fabric 二十五处交点的上下穿插保留固定材质层与连续条带',()=>{
  for(let i=0;i<=1000;i++){
    const p=i/1000,f=miniatureFrame('space',p),compact=miniatureFrame('space',p,true);
    for(const layer of ['surface','inlay','accent']){
      // 五条经带与五条纬带的内侧下穿点各七/八处，因此每组十二/十三个连续实体片段。
      const count=layer==='accent'?25:layer==='surface'?13:12;
      for(const frame of [f,compact]){
        assert.equal((frame[layer].match(/M/g)||[]).length,count);
        assert.equal((frame[layer].match(/Z/g)||[]).length,count);
      }
    }
    assert.deepEqual(f,miniatureFrame('space',p));
  }
});
