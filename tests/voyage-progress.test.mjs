import { test } from 'node:test';
import assert from 'node:assert/strict';
import { voyageProgress, approachVoyage } from '../src/engine/voyage.ts';

test('滚动进度单调、有界、可逆，异常输入安全降级', () => {
  let previous = 0;
  for (let top = 1200; top >= -1200; top--) {
    const p = voyageProgress(top, 900, 800);
    assert.ok(p >= previous && p <= 1);
    previous = p;
  }
  assert.equal(voyageProgress(1200, 900, 800), 0);
  assert.equal(voyageProgress(-1200, 900, 800), 1);
  assert.equal(voyageProgress(NaN, 900, 800), 0);
  assert.equal(voyageProgress(0, 0, 800), 0);
});

test('镜头跟随不超调，收敛后停止，长帧限制步长', () => {
  let p = 0;
  for (let i = 0; i < 100; i++) {
    const next = approachVoyage(p, 1, 16);
    assert.ok(next >= p && next <= 1);
    p = next;
  }
  assert.equal(p, 1);
  assert.equal(approachVoyage(1, 1, 16), 1);
  assert.equal(approachVoyage(0, 1, 5000), approachVoyage(0, 1, 50));
  assert.ok(approachVoyage(.8, 0, 16) < .8);
  assert.equal(approachVoyage(.5, .5005, 16), .5005);
});
