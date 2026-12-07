import {test} from 'node:test';
import assert from 'node:assert/strict';
import {aetherOptics,aetherGlyphs,aetherReadingLines,aetherReadingWidth} from '../src/engine/aether-visual.ts';
import {aetherExperiments} from '../src/engine/aether-experiments.ts';
import {publishedChapters,publishedDomain} from '../src/content/knowledge-publications.ts';
test('八域独立光学与二十四章局部几何',()=>{
 const chapters=publishedChapters('aether');
 assert.equal(Object.keys(aetherOptics).length,8);
 assert.equal(new Set(Object.values(aetherOptics).map(o=>o.field)).size,8);
 assert.deepEqual(Object.keys(aetherGlyphs),chapters.map(c=>c.id));
 assert.equal(new Set(Object.values(aetherGlyphs)).size,24);
 for(const c of chapters)assert.ok(Object.hasOwn(aetherOptics,publishedDomain('aether',c.id)));
});
test('165 切面 990 个图面读数与标签完整保留，限制双行',()=>{
 let count=0;
 for(const trials of Object.values(aetherExperiments))for(const trial of trials)for(const value of [...trial.labels,...trial.values]){
  const lines=aetherReadingLines(value);
  assert.equal(lines.join(''),value);
  assert.ok(lines.length<=2,value);
  for(const line of lines)assert.ok(aetherReadingWidth(line)<=6.15+1e-9,line);
  count++;
 }
 assert.equal(count,990);
});
