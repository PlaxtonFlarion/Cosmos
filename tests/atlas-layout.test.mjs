import { test } from 'node:test';
import assert from 'node:assert/strict';
import { universes } from '../src/content/universes.ts';
import { atlasPositions, atlasSectors, atlasJourney } from '../src/content/atlas-layout.ts';

test('星图完整覆盖注册表，唯一锚点和双尺度地址保持稳定', () => {
  assert.deepEqual(Object.keys(atlasPositions).sort(), universes.map(u => u.slug).sort());
  assert.equal(new Set(atlasSectors.map(s => s.anchor)).size, universes.length);
  atlasSectors.forEach((sector, i) => {
    const u = universes[i];
    assert.equal(sector.universe, u);
    assert.equal(sector.anchor, 'sector-' + u.slug);
    assert.equal(sector.macro, '/macrocosm/' + u.slug + '/');
    assert.equal(sector.micro, '/microcosm/' + u.slug + '/');
    assert.ok(sector.x >= 15 && sector.x <= 85 && sector.y >= 15 && sector.y <= 85);
  });
});

test('星域百分比坐标彼此分离，旅程严格沿注册表顺序', () => {
  for (let i = 0; i < atlasSectors.length; i++) {
    for (let j = i + 1; j < atlasSectors.length; j++) {
      const a = atlasSectors[i];
      const b = atlasSectors[j];
      assert.ok(Math.abs(a.x - b.x) >= 30 || Math.abs(a.y - b.y) >= 30);
    }
  }
  assert.equal(atlasJourney.length, universes.length - 1);
  atlasJourney.forEach((edge, i) => {
    assert.equal(edge.from, atlasSectors[i]);
    assert.equal(edge.to, atlasSectors[i + 1]);
  });
});
