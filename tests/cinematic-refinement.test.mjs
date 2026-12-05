import { test } from 'node:test';
import assert from 'node:assert/strict';
import { timeField, timeFieldAt, timeFieldStages, timeTrail } from '../src/engine/time-field.ts';
import { spaceField, spaceFieldAt, spaceStages, spaceSurface } from '../src/engine/space-field.ts';
import { mindField, mindFieldAt, mindFieldStages, mindOptics } from '../src/engine/mind-field.ts';
import { connectionField, connectionFieldAt, connectionStages, connectionLights } from '../src/engine/connection-field.ts';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9);
const samples = Array.from({ length: 301 }, (_, i) => i / 300);

test('Framix 残影沿折线且随回溯收缩，关键帧与静态一致', () => {
  timeFieldStages.forEach((stage, i) => assert.deepEqual(timeTrail(timeFieldAt(i / 3)), timeTrail(timeField(stage))));
  for (const p of samples) {
    const frame = timeFieldAt(p);
    const trail = timeTrail(frame);
    assert.ok(trail.path.endsWith(`${frame.cursor.x.toFixed(3)} ${frame.cursor.y.toFixed(3)}`));
    assert.ok(trail.opacity >= 0 && trail.opacity <= 1);
    assert.deepEqual(trail, timeTrail(timeFieldAt(p)));
  }
  assert.ok(timeTrail(timeFieldAt(1)).path.length < timeTrail(timeFieldAt(2 / 3)).path.length);
});

test('Fabric 12 个织物面共享稳定节点，连续变形不越界', () => {
  spaceStages.forEach((stage, i) => assert.deepEqual(spaceSurface(spaceFieldAt(i / 3)), spaceSurface(spaceField(stage))));
  for (const p of samples) {
    const frame = spaceFieldAt(p);
    const surface = spaceSurface(frame);
    assert.equal(surface.paths.length, 2);
    for (const path of surface.paths) {
      assert.equal((path.match(/Z/g) ?? []).length, 6);
      const numbers = path.match(/-?\d+\.\d+/g).map(Number);
      for (let i = 0; i < numbers.length; i += 2) {
        assert.ok(numbers[i] >= 0 && numbers[i] <= 480);
        assert.ok(numbers[i + 1] >= 0 && numbers[i + 1] <= 240);
        assert.ok(frame.nodes.some(n => Math.abs(n.x - numbers[i]) <= .00051 && Math.abs(n.y - numbers[i + 1]) <= .00051));
      }
    }
    assert.ok(surface.opacity >= 0 && surface.opacity <= 1);
  }
});

test('ProxyMind 星核与边界光学响应保持连续且有界', () => {
  mindFieldStages.forEach((stage, i) => assert.deepEqual(mindOptics(mindFieldAt(i / 3)), mindOptics(mindField(stage))));
  for (const p of samples) {
    const optics = mindOptics(mindFieldAt(p));
    assert.ok(optics.coreRadius >= 32 && optics.coreRadius <= 66);
    assert.ok(optics.gateOpacity >= 0 && optics.gateOpacity <= 1);
    assert.ok(optics.receiverRadius >= 12 && optics.receiverRadius <= 36);
  }
  assert.ok(mindOptics(mindField('decision')).gateOpacity > mindOptics(mindField('inference')).gateOpacity);
  assert.ok(mindOptics(mindField('action')).receiverRadius > mindOptics(mindField('decision')).receiverRadius);
});

test('Aether 六星响应连接进度，孤立微亮、协同全部激活', () => {
  connectionStages.forEach((stage, i) => assert.deepEqual(connectionLights(connectionFieldAt(i / 3)), connectionLights(connectionField(stage))));
  let previous = connectionLights(connectionFieldAt(0));
  assert.deepEqual(previous, Array(6).fill(.24));
  for (const p of samples) {
    const lights = connectionLights(connectionFieldAt(p));
    lights.forEach((value, i) => {
      assert.ok(value >= previous[i] - 1e-12 && value <= 1);
    });
    previous = lights;
  }
  previous.forEach(value => near(value, 1));
});
