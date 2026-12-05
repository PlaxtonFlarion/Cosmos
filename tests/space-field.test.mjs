import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spaceField, spaceFieldAt, spaceStages, spaceEdges } from '../src/engine/space-field.ts';
import { narrativeProgress } from '../src/engine/narrative-progress.ts';

test('共享关键帧定位钳制异常输入，并保持端点与插值', () => {
  for (const n of [4, 5]) {
    for (let i = 0; i < n; i++) {
      const frame = narrativeProgress(i / (n - 1), n);
      assert.equal(frame.stageIndex, i);
      assert.equal(frame.mix(0, 1), i === n - 1 ? 1 : 0);
    }
    assert.equal(narrativeProgress(NaN, n).stageIndex, 0);
    assert.equal(narrativeProgress(-Infinity, n).stageIndex, 0);
    assert.equal(narrativeProgress(Infinity, n).stageIndex, n - 1);
    assert.equal(narrativeProgress(.5 / (n - 1), n).mix(0, 10), 5);
  }
  assert.throws(() => narrativeProgress(0, 1), RangeError);
});

test('空间关键帧与静态图一致，20 个节点与 31 条边身份稳定', () => {
  assert.equal(spaceEdges.length, 31);
  assert.equal(new Set(spaceEdges.map(e => `${e.from}:${e.to}`)).size, 31);
  for (const e of spaceEdges) assert.ok(e.from >= 0 && e.to < 20 && e.from < e.to);
  spaceStages.forEach((stage, i) => {
    const frame = spaceFieldAt(i / 3);
    const still = spaceField(stage);
    assert.equal(frame.stage, stage);
    assert.equal(frame.nodes.length, 20);
    assert.ok(Math.abs(frame.weave - still.weave) < 1e-9);
    frame.nodes.forEach((node, j) => {
      assert.ok(Math.abs(node.x - still.nodes[j].x) < 1e-9);
      assert.ok(Math.abs(node.y - still.nodes[j].y) < 1e-9);
    });
  });
});

test('301 个进度采样确定、边界安全，织物聚合后展开', () => {
  for (let i = 0; i <= 300; i++) {
    const frame = spaceFieldAt(i / 300);
    assert.deepEqual(frame, spaceFieldAt(i / 300));
    assert.ok(frame.weave >= 0 && frame.weave <= 1);
    for (const { x, y } of frame.nodes) assert.ok(x >= 8 && x <= 472 && y >= 8 && y <= 232);
  }
  const width = frame => Math.max(...frame.nodes.map(n => n.x)) - Math.min(...frame.nodes.map(n => n.x));
  assert.ok(width(spaceFieldAt(1 / 3)) < width(spaceFieldAt(0)));
  assert.ok(width(spaceFieldAt(1)) > width(spaceFieldAt(1 / 3)));
});
