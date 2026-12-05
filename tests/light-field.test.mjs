import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lightField, lightPresets } from '../src/engine/light-field.ts';

test('四个光学阶段确定性生成，波前全部处于画布内', () => {
  for (const stage of Object.keys(lightPresets)) {
    const field = lightField(stage);
    assert.deepEqual(field, lightField(stage));
    for (const wave of field.wavefronts) {
      assert.ok(wave.x >= 48 && wave.x <= 422);
      assert.ok(wave.radius > 0 && wave.radius < 120);
      assert.ok(wave.opacity > 0 && wave.opacity <= 1);
    }
  }
});

test('传播距离递增，衰减降低光强，观测激活接收端', () => {
  const fields = Object.keys(lightPresets).map(lightField);
  assert.deepEqual(fields.map(field => field.wavefronts.length), [1, 3, 5, 5]);
  assert.ok(fields[0].beamEnd < fields[1].beamEnd && fields[1].beamEnd < fields[2].beamEnd);
  assert.ok(fields[2].energy < fields[1].energy);
  assert.equal(fields[2].beamEnd, fields[3].beamEnd);
  assert.ok(fields[3].detectorOpacity > fields[2].detectorOpacity);
});
