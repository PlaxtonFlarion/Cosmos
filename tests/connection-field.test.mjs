import { test } from 'node:test';
import assert from 'node:assert/strict';
import { connectionField, connectionFieldAt, connectionStars, connectionLinks, connectionStages } from '../src/engine/connection-field.ts';

test('六颗星与七条固定通路在四个关键帧保持一致', () => {
  assert.equal(connectionStars.length, 6);
  assert.equal(connectionLinks.length, 7);
  assert.equal(new Set(connectionLinks.map(link => `${link.from}:${link.to}`)).size, 7);
  connectionStages.forEach((stage, i) => {
    assert.deepEqual(connectionFieldAt(i / 3), connectionField(stage));
  });
  const start = connectionField('isolation');
  const end = connectionField('collaboration');
  connectionLinks.forEach((link, i) => {
    assert.equal(start.links[i].reach, 0);
    assert.equal(start.links[i].opacity, 0);
    assert.equal(end.links[i].reach, 1);
    assert.deepEqual({ x: end.links[i].x, y: end.links[i].y }, connectionStars[link.to]);
  });
});

test('301 个采样点的信号前沿连续、确定且连接进度单调', () => {
  let previous = connectionFieldAt(0);
  for (let i = 0; i <= 300; i++) {
    const frame = connectionFieldAt(i / 300);
    assert.deepEqual(frame, connectionFieldAt(i / 300));
    frame.links.forEach((link, j) => {
      assert.ok(link.reach >= previous.links[j].reach - 1e-12 && link.reach <= 1);
      assert.ok(link.opacity >= 0 && link.opacity <= 1);
      assert.ok(link.x >= 8 && link.x <= 472 && link.y >= 8 && link.y <= 232);
      assert.ok(link.path.endsWith(`${link.x.toFixed(3)} ${link.y.toFixed(3)}`));
    });
    previous = frame;
  }
  assert.deepEqual(connectionFieldAt(NaN), connectionFieldAt(0));
  assert.deepEqual(connectionFieldAt(-Infinity), connectionFieldAt(0));
  assert.deepEqual(connectionFieldAt(Infinity), connectionFieldAt(1));
});
