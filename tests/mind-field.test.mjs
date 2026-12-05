import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mindField, mindFieldAt, mindFieldStages } from '../src/engine/mind-field.ts';

const channels = ['signals', 'branches', 'selected', 'action'];
test('四阶段静态与连续光路一致', () => {
  mindFieldStages.forEach((stage, i) => {
    const frame = mindFieldAt(i / 3);
    const still = mindField(stage);
    assert.equal(frame.stage, stage);
    for (const channel of channels) assert.ok(Math.abs(frame[channel] - still[channel]) < 1e-9);
  });
  assert.ok(mindField('inference').branches > mindField('decision').branches);
  assert.equal(mindField('decision').selected, 1);
  assert.equal(mindField('action').action, 1);
});

test('301 个采样点的光路强度有限且确定，异常输入安全', () => {
  for (let i = 0; i <= 300; i++) {
    const frame = mindFieldAt(i / 300);
    assert.deepEqual(frame, mindFieldAt(i / 300));
    for (const channel of channels) assert.ok(frame[channel] >= 0 && frame[channel] <= 1);
  }
  for (const p of [NaN, -Infinity, -1]) assert.deepEqual(mindFieldAt(p), mindFieldAt(0));
  for (const p of [Infinity, 2]) assert.deepEqual(mindFieldAt(p), mindFieldAt(1));
});
