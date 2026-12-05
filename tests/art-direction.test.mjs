import {test} from 'node:test';
import assert from 'node:assert/strict';
import {universes} from '../src/content/universes.ts';
import {artDirections} from '../src/content/art-direction.ts';
test('六章艺术指导覆盖注册表，独立视觉母题与双尺度阅读完整',()=>{
  assert.deepEqual(Object.keys(artDirections),universes.map(u=>u.slug));
  assert.equal(new Set(Object.values(artDirections).map(a=>a.name)).size,6);
  assert.equal(new Set(Object.values(artDirections).map(a=>a.motif.join(' '))).size,6);
  for(const a of Object.values(artDirections)){
    assert.ok(a.principle&&a.macro&&a.micro&&a.macro!==a.micro);
    assert.ok(Number.isFinite(a.angle)&&Math.abs(a.angle)<=90);
    for(const path of a.motif){assert.match(path,/^M/);assert.match(path,/^[MLHVQCTSAZ0-9. -]+$/);}
  }
});
