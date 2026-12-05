import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lightField, lightFieldAt, lightFieldStages } from '../src/engine/light-field.ts';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8);

test('光场关键帧与静态画面一致，五个槽位恒定', () => {
  lightFieldStages.forEach((stage, i) => {
    const frame = lightFieldAt(i / 3);
    const still = lightField(stage);
    assert.equal(frame.stage, stage);
    assert.equal(frame.wavefronts.length, 5);
    for (const key of ['energy', 'beamEnd', 'detectorOpacity']) near(frame[key], still[key]);
    const visible = frame.wavefronts.filter(wave => wave.opacity > 0);
    assert.equal(visible.length, still.wavefronts.length);
    visible.forEach((wave, j) => {
      for (const key of ['x', 'radius', 'opacity']) near(wave[key], still.wavefronts[j][key]);
    });
  });
});

test('301 个进度采样确定、可逆，波前和透明度保持范围', () => {
  for (let i = 0; i <= 300; i++) {
    const frame = lightFieldAt(i / 300);
    assert.deepEqual(frame, lightFieldAt(i / 300));
    for (const wave of frame.wavefronts) {
      assert.ok(wave.x >= 48 && wave.x <= 422);
      assert.ok(wave.radius >= 12 && wave.radius <= 84);
      assert.ok(wave.opacity >= 0 && wave.opacity <= 1);
    }
  }
  assert.notDeepEqual(lightFieldAt(0), lightFieldAt(.15));
  assert.deepEqual(lightFieldAt(NaN), lightFieldAt(0));
  assert.deepEqual(lightFieldAt(-Infinity), lightFieldAt(0));
  assert.deepEqual(lightFieldAt(Infinity), lightFieldAt(1));
});
