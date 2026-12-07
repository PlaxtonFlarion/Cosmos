import {test} from 'node:test';
import assert from 'node:assert/strict';
import {topology,identity,discovery,aetherConstellation} from '../src/engine/aether-constellation.ts';
import {publishedChapters,publishedChapterHref} from '../src/content/knowledge-publications.ts';
import {knowledgeConnections} from '../src/content/knowledge-navigation.ts';
test('Aether 连接、清单与控制候选独立',()=>{
 for(const c of [false,true])for(const i of [false,true])for(let r=0;r<=4;r++){
  const t=topology(c,i,r);assert.equal(t.online,c?2:0);assert.equal(t.inventory,c&&i?2:0);assert.equal(t.candidates,c&&i?r:0);
 }
 assert.throws(()=>topology(true,true,5),RangeError);
});
test('Aether 身份回执与发现上限',()=>{
 assert.equal(identity(true,true,'partial'),'reuse');assert.equal(identity(true,false,'complete'),'reject');
 assert.equal(identity(false,true,'complete'),'commit');assert.equal(identity(false,true,'partial'),'pending');assert.equal(identity(false,true,'mismatch'),'pending');
 assert.deepEqual(discovery(200,56,'complete'),{published:256,overflow:false,inflight:0});
 assert.deepEqual(discovery(200,57,'complete'),{published:0,overflow:true,inflight:0});
 for(const state of ['timeout','busy'])assert.deepEqual(discovery(3,2,state),{published:3,overflow:false,inflight:1});
});
test('Aether 首域三章十四条件与六条真实关联',()=>{
 const chapters=publishedChapters('aether').filter(c=>Object.hasOwn(aetherConstellation,c.id));assert.deepEqual(chapters.map(c=>c.id),Object.keys(aetherConstellation));
 assert.equal(Object.values(aetherConstellation).flat().length,14);
 for(const c of chapters){assert.equal(knowledgeConnections('aether',c.id).length,2);assert.ok(publishedChapterHref('aether',c.id));const trials=aetherConstellation[c.id];assert.equal(new Set(trials.map(t=>t.id)).size,trials.length);for(const t of trials){assert.equal(t.values.length,3);assert.deepEqual(t.nodes,t.labels);}}
 assert.equal(publishedChapterHref('aether','parallel-scheduling'),undefined);
});
