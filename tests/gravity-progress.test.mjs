import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gravityField, gravityFieldAt, gravityFieldStages } from '../src/engine/gravity-field.ts';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);

test('时间轴五个关键帧与静态视觉一致，槽位固定', () => {
  gravityFieldStages.forEach((stage, i) => {
    const staticField = gravityField(stage);
    const frame = gravityFieldAt(i / 4);
    assert.equal(frame.stage, stage);
    assert.equal(frame.orbits.length, 4);
    near(frame.core, staticField.core);
    near(frame.tiltDegrees, staticField.tiltDegrees);
    frame.particles.forEach((p, j) => {
      near(p.x, staticField.particles[j].x);
      near(p.y, staticField.particles[j].y);
    });
    const visible = frame.orbits.filter(orbit => orbit.opacity > 0);
    assert.equal(visible.length, staticField.orbits.length);
    visible.forEach((orbit, j) => {
      near(orbit.rx, staticField.orbits[j].rx);
      near(orbit.ry, staticField.orbits[j].ry);
      near(orbit.opacity, 1);
    });
  });
});

test('连续进度可逆且确定，粒子与轨道透明度保持有效范围', () => {
  for (let i = 0; i <= 400; i++) {
    const p = i / 400;
    const frame = gravityFieldAt(p);
    assert.equal(frame.particles.length, 72);
    for (const particle of frame.particles) {
      assert.ok(particle.x - particle.r >= 0 && particle.x + particle.r <= 480);
      assert.ok(particle.y - particle.r >= 0 && particle.y + particle.r <= 240);
    }
    for (const orbit of frame.orbits) assert.ok(orbit.opacity >= 0 && orbit.opacity <= 1);
    assert.deepEqual(gravityFieldAt(p), frame);
  }
  assert.notDeepEqual(gravityFieldAt(.125).particles, gravityFieldAt(0).particles);
  assert.ok(gravityFieldAt(.125).orbits[0].opacity > 0 && gravityFieldAt(.125).orbits[0].opacity < 1);
  for (const p of [.25, .5, .75]) {
    const left = gravityFieldAt(p - 1e-6);
    const right = gravityFieldAt(p + 1e-6);
    left.particles.forEach((particle, i) => {
      near(particle.x, right.particles[i].x);
      near(particle.y, right.particles[i].y);
    });
  }
});

test('异常进度安全钳制，端点可重复访问', () => {
  for (const p of [-1, -Infinity, NaN]) assert.deepEqual(gravityFieldAt(p), gravityFieldAt(0));
  for (const p of [2, Infinity]) assert.deepEqual(gravityFieldAt(p), gravityFieldAt(1));
});
