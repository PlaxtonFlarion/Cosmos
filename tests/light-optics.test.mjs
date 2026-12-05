import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lightField, lightFieldAt, lightFieldStages, lightOptics } from '../src/engine/light-field.ts';

test('四阶段光学包络与静态参考一致，传播扩张、衰减变暗、观测增亮', () => {
  lightFieldStages.forEach((stage, i) => {
    assert.deepEqual(lightOptics(lightFieldAt(i / 3)), lightOptics(lightField(stage)));
  });
  const [emission, propagation, attenuation, observation] = lightFieldStages.map(stage => lightOptics(lightField(stage)));
  assert.ok(emission.width < propagation.width && propagation.width < attenuation.width);
  assert.ok(attenuation.envelopeOpacity < propagation.envelopeOpacity);
  assert.equal(observation.width, attenuation.width);
  assert.ok(observation.receiverRadius > attenuation.receiverRadius);
});

test('301 个进度采样确定且光束与接收光晕不越界', () => {
  for (let i = 0; i <= 300; i++) {
    const frame = lightFieldAt(i / 300);
    const optics = lightOptics(frame);
    assert.deepEqual(optics, lightOptics(lightFieldAt(i / 300)));
    assert.ok(optics.width >= 8 && optics.width <= 42);
    assert.ok(optics.envelopeOpacity >= 0 && optics.envelopeOpacity <= 1);
    assert.ok(optics.receiverRadius >= 18 && optics.receiverRadius <= 40);
    assert.ok(434 + optics.receiverRadius <= 480);
    assert.ok(optics.envelopePath.includes('L' + frame.beamEnd.toFixed(3) + ' '));
    assert.ok(!/NaN|Infinity/.test(optics.envelopePath));
  }
});
