import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gravityBackdrop, gravityDiskDust, gravityDiskTransform, gravityField, gravityFieldAt, gravityFieldStages } from '../src/engine/gravity-field.ts';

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


test('星尘纹理稳定且限定在单位盘内，连续盘面不超出画布', () => {
  const dust = gravityDiskDust();
  assert.equal(dust.length, 96);
  assert.deepEqual(dust, gravityDiskDust());
  assert.equal(new Set(dust.map(p => `${p.x.toFixed(4)},${p.y.toFixed(4)}`)).size, 96);
  for (const { x, y } of dust) assert.ok(Math.hypot(x, y) >= 0.34 && Math.hypot(x, y) <= 0.94);
  gravityFieldStages.forEach((stage, i) => {
    const still = gravityField(stage);
    const frame = gravityFieldAt(i / 4);
    for (const key of ['diskRx', 'diskRy', 'diskOpacity']) assert.ok(Math.abs(frame[key] - still[key]) < 1e-9);
    assert.equal(gravityDiskTransform(frame), gravityDiskTransform(still));
  });
  for (let i = 0; i <= 400; i++) {
    const frame = gravityFieldAt(i / 400);
    const angle = frame.tiltDegrees * Math.PI / 180;
    const halfWidth = Math.hypot(frame.diskRx * Math.cos(angle), frame.diskRy * Math.sin(angle));
    const halfHeight = Math.hypot(frame.diskRx * Math.sin(angle), frame.diskRy * Math.cos(angle));
    assert.ok(halfWidth <= 240 && halfHeight <= 120);
    assert.ok(frame.diskOpacity >= 0 && frame.diskOpacity <= 1);
  }
  assert.ok(gravityFieldAt(.5).diskOpacity > gravityFieldAt(.75).diskOpacity);
});
