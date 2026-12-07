import {test} from 'node:test';
import assert from 'node:assert/strict';
import {timelineEvent,evidenceText,projectReference,effectDecision,retirementAllowed,aetherEvidence} from '../src/engine/aether-evidence.ts';
import {aetherExperiments} from '../src/engine/aether-experiments.ts';
import {publishedChapters,publishedChapterHref} from '../src/content/knowledge-publications.ts';
import {knowledgeConnections} from '../src/content/knowledge-navigation.ts';
test('事件总数、最近摘要、偏移与封存独立',()=>{
 for(const recording of [true,false])for(const count of [0,29,30,9999,10000])for(const at of [990,1000,1010]){
  const d=timelineEvent(recording,count,1000,at),accepted=recording&&count<10000,total=count+Number(accepted);
  assert.deepEqual(d,{accepted,total,recent:Math.min(total,30),offset:accepted?at-1000:null});
 }
});
test('UTF-8 边界与引用仅格式验证',()=>{
 for(const char of ['a','光','😀'])for(const prefix of [4092,4093,4094,4095,4096,4097]){
  const value='a'.repeat(prefix)+char,d=evidenceText(value);
  assert.equal(Buffer.byteLength(d.text),d.bytes);assert.ok(d.bytes<=4096);assert.equal(d.truncated,Buffer.byteLength(value)>4096);assert.ok(value.startsWith(d.text));assert.ok(!d.text.includes('�'));
 }
 assert.deepEqual(evidenceText('\uFEFF光'),{text:'\uFEFF光',bytes:6,truncated:false});
 for(const id of ['','a'.repeat(32),'A'.repeat(32),'a'.repeat(31),'a'.repeat(32)+'\n','bad']){const valid=id===''||id.length===32&&/^[a-f0-9]+$/.test(id);assert.deepEqual(projectReference(id),{id:valid?id:'',invalid:!valid});}
});
test('仅明确预留允许派发，模糊终态写入不改写',()=>{
 for(let m=0;m<64;m++){
  const [r,c,o,v,u,w]=Array.from({length:6},(_,i)=>Boolean(m&(1<<i)));
  assert.deepEqual(effectDecision(r,c,o,v,u,w),{dispatched:r&&c,state:!r?'reservation-unconfirmed':!c||!o||!v?u?'uncertain':'record-unconfirmed':w?'confirmed':'confirmation-unconfirmed'});
 }
});
test('历史隔离完整凭证和严格代次组合',()=>{
 for(const operation of ['acquire','renew','release'])for(const state of ['pending','uncertain','confirmed'])for(let m=0;m<32;m++)for(const epoch of [1,2,3]){
  const [released,manual,noKey,owner,proof]=Array.from({length:5},(_,i)=>Boolean(m&(1<<i)));
  assert.equal(retirementAllowed(operation,state,released,manual,noKey,owner,2,epoch,proof),operation!=='acquire'&&state==='uncertain'&&released&&manual&&noKey&&owner&&epoch>2&&proof);
 }
});
test('二十一章 139 条件及 42 关联',()=>{
 const chapters=publishedChapters('aether').slice(0,21);
 assert.deepEqual(chapters.map(c=>c.id),Object.keys(aetherExperiments).slice(0,21));
 assert.equal(Object.values(aetherEvidence).flat().length,24);
 assert.equal(chapters.flatMap(c=>aetherExperiments[c.id]).length,139);
 for(const c of chapters){const links=knowledgeConnections('aether',c.id);assert.equal(links.length,2);for(const l of links)assert.equal(l.href,publishedChapterHref('aether',l.id));for(const t of aetherExperiments[c.id])assert.deepEqual(t.nodes,t.labels);}
});
