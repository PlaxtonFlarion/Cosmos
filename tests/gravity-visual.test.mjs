import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gravityBackdrop, gravityField, gravityFieldAt, gravityFieldStages } from '../src/engine/gravity-field.ts';

test('固定远景双层星野确定性生成且不超出画布', () => {
  const layers = gravityBackdrop();
  assert.deepEqual(layers.map(layer => layer.length), [96, 28]);
  assert.deepEqual(layers, gravityBackdrop());
  for (const layer of layers) {
    assert.equal(new Set(layer.map(p => `${p.x},${p.y}`)).size, layer.length);
    for (const { x, y } of layer) assert.ok(x >= 4 && x <= 476 && y >= 4 && y <= 236);
  }
});

test('核心光晕在静态与连续关键帧一致，401 个采样点保持安全范围', () => {
  gravityFieldStages.forEach((stage, index) => {
    const field = gravityField(stage);
    const frame = gravityFieldAt(index / 4);
    assert.ok(Math.abs(frame.aura - field.aura) < 1e-10);
    assert.equal(frame.haloRadius, field.haloRadius);
  });
  for (let i = 0; i <= 400; i++) {
    const frame = gravityFieldAt(i / 400);
    assert.ok(frame.aura >= 0 && frame.aura <= 1);
    assert.ok(frame.haloRadius >= frame.core && frame.haloRadius <= 120);
  }
  assert.ok(gravityFieldAt(.5).aura > gravityFieldAt(.75).aura);
});
