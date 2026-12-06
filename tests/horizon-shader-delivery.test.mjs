import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compactHorizonShader,horizonShaderDelivery} from '../scripts/horizon-shader-delivery.mjs';

test('Horizon 构建期压缩保留全部 GLSL 非注释行与指令边界',()=>{
  const source=readFileSync(new URL('../src/engine/shaders/horizon.ts',import.meta.url),'utf8');
  const compact=compactHorizonShader(source);
  const body=s=>s.match(/\x60([^\x60]*)\x60;/)[1];
  const lines=s=>body(s).split(/\r?\n/).map(line=>line.trim()).filter(line=>line&&!line.startsWith('//'));
  assert.deepEqual(lines(compact),lines(source));
  assert.ok(!body(compact).split('\n').some(line=>line.startsWith('//')));
  assert.ok(Buffer.byteLength(compact)<Buffer.byteLength(source));
  assert.equal(compactHorizonShader(compact),compact);
  const plugin=horizonShaderDelivery();
  assert.equal(plugin.apply,'build');
  assert.equal(plugin.transform(source,'/project/src/engine/shaders/brand.ts'),null);
  assert.equal(plugin.transform(source,'/project/src/engine/shaders/horizon.ts').code,compact);
});

test('Horizon 模板结构发生变化时拒绝静默改写',()=>{
  for(const source of ['export const horizonFragmentShader = \x60x\x24{y}\x60;','export const horizonFragmentShader = \x60x\\ny\x60;','export const other = \x60x\x60;']){
    assert.throws(()=>compactHorizonShader(source),/模板边界变化/);
  }
});
