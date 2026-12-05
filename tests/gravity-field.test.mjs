import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gravityField, gravityFieldPresets } from '../src/engine/gravity-field.ts';

test('五阶段画面确定性生成，所有粒子保持在固定画布内', () => {
  for (const stage of Object.keys(gravityFieldPresets)) {
    const field = gravityField(stage);
    assert.deepEqual(field, gravityField(stage));
    assert.equal(field.particles.length, 72);
    for (const { x, y, r, opacity } of field.particles) {
      assert.ok(x - r >= 0 && x + r <= 480, stage);
      assert.ok(y - r >= 0 && y + r <= 240, stage);
      assert.ok(opacity > 0 && opacity <= 1, stage);
    }
  }
});

test('轨道结构随叙事阶段变化，而非重复同一画面', () => {
  const fields = Object.keys(gravityFieldPresets).map(gravityField);
  assert.deepEqual(fields.map(field => field.orbits.length), [0, 2, 4, 1, 3]);
  assert.equal(new Set(fields.map(field => JSON.stringify(field.particles))).size, 5);
});
