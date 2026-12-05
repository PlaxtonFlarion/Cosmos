import { test } from 'node:test';
import assert from 'node:assert/strict';
import { voyageProgress, horizontalScrub, dragProgress, pointerAxis, cutProgress } from '../src/engine/voyage.ts';

test('滚动直接映射进度，正反向同一位置结果一致且有界', () => {
  const positions = Array.from({length:2401}, (_,i) => 1200-i);
  let previous = 0;
  for (const top of positions) {
    const p = voyageProgress(top, 900, 800);
    assert.ok(p >= previous && p <= 1);
    previous = p;
  }
  assert.equal(voyageProgress(1200, 900, 800), 0);
  assert.equal(voyageProgress(-1200, 900, 800), 1);
  assert.equal(voyageProgress(NaN, 900, 800), 0);
  assert.equal(voyageProgress(0, 0, 800), 0);
});

test('横向接管与纵向滚动分离，位移直接映射且不积累漂移', () => {
  assert.equal(horizontalScrub(5, 0), false);
  assert.equal(horizontalScrub(40, 60), false);
  assert.equal(horizontalScrub(40, 10), true);
  assert.equal(horizontalScrub(-40, 10), true);
  assert.equal(dragProgress(.25, 50, 200), .5);
  assert.equal(dragProgress(.25, -100, 200), 0);
  assert.equal(dragProgress(.25, 300, 200), 1);
  assert.equal(dragProgress(.25, 0, 200), .25);
  assert.equal(dragProgress(.25, 12, 0), .25);
});

test('指针视差直接映射、可归零且限定幅度', () => {
  assert.equal(pointerAxis(60, 10, 100), 0);
  assert.equal(pointerAxis(10, 10, 100), -1);
  assert.equal(pointerAxis(110, 10, 100), 1);
  assert.equal(pointerAxis(200, 10, 100), 1);
  assert.equal(pointerAxis(20, 10, 0), 0);
});

test('五处剪辑的光场交叉淡入直接随滚动位置、反向可复现',()=>{
  for(const viewport of [360,768,1440]){
    const height=300;
    let prev=0;
    for(let top=viewport+100;top>=-height-viewport;top-=2){
      const phase=cutProgress(top,height,viewport);
      assert.ok(phase>=prev&&phase<=1);
      assert.equal(phase,cutProgress(top,height,viewport));
      prev=phase;
    }
    assert.equal(cutProgress(viewport+100,height,viewport),0);
    assert.equal(prev,1);
  }
  assert.equal(cutProgress(NaN,300,768),0);
});

test('宽幅主画面离开视口之前完成整个滚动演绎',()=>{
  for(const viewport of [390,768,1080]){
    const height=viewport*.6;
    assert.equal(voyageProgress(viewport,height,viewport),0);
    assert.ok(voyageProgress(0,height,viewport)>.5);
    assert.equal(voyageProgress(-height,height,viewport),1);
  }
});
