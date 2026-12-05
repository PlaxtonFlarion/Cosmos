import { test } from 'node:test';
import assert from 'node:assert/strict';
import { timeField, timeFieldAt, timeFieldStages, timeSlices } from '../src/engine/time-field.ts';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9);

test('四个关键帧与静态画面一致，六个切片身份稳定', () => {
  timeFieldStages.forEach((stage, i) => {
    const still = timeField(stage);
    const frame = timeFieldAt(i / 3);
    assert.equal(frame.stage, stage);
    assert.equal(frame.slices.length, 6);
    near(frame.trace, still.trace);
    near(frame.cursor.x, still.cursor.x);
    near(frame.cursor.y, still.cursor.y);
    frame.slices.forEach((slice, j) => near(slice.opacity, still.slices[j].opacity));
  });
});

test('301 个采样点确定性生成，光点始终沿固定切片轨迹', () => {
  for (let i = 0; i <= 300; i++) {
    const frame = timeFieldAt(i / 300);
    assert.deepEqual(frame, timeFieldAt(i / 300));
    assert.ok(frame.trace >= 0 && frame.trace <= 1);
    for (const slice of frame.slices) assert.ok(slice.opacity >= 0 && slice.opacity <= 1);
    const position = (frame.cursor.x - 55) / 74;
    const left = Math.max(0, Math.min(4, Math.floor(position)));
    const expected = timeSlices[left].y + (timeSlices[left + 1].y - timeSlices[left].y) * (position - left);
    near(frame.cursor.y, expected);
  }
  assert.ok(timeFieldAt(1).cursor.x < timeFieldAt(2 / 3).cursor.x);
  assert.deepEqual(timeFieldAt(NaN), timeFieldAt(0));
  assert.deepEqual(timeFieldAt(-Infinity), timeFieldAt(0));
  assert.deepEqual(timeFieldAt(Infinity), timeFieldAt(1));
});
