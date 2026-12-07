import {test} from 'node:test';
import assert from 'node:assert/strict';
import {actionAdmission,sessionDecision,leaseGrant,renewLease,aetherControl} from '../src/engine/aether-control.ts';
import {aetherExperiments} from '../src/engine/aether-experiments.ts';
import {publishedChapters,publishedChapterHref} from '../src/content/knowledge-publications.ts';
import {knowledgeConnections} from '../src/content/knowledge-navigation.ts';
test('动作门禁全部 32 种组合：等待后失权不派发',()=>{
 for(let mask=0;mask<32;mask++){
  const [b,g,a,c,s]=Array.from({length:5},(_,i)=>Boolean(mask&(1<<i)));
  assert.equal(actionAdmission(b,g,a,c,s),!b?'denied':!c?'cancelled':!g?'waiting':!a?'stale':!s?'unsupported':'dispatch');
 }
});
test('WebDriver 失败锁：只读错误与未知写操作分离',()=>{
 assert.deepEqual(sessionDecision(false,false,true,true,true),{called:true,failed:false,result:'read-error'});
 assert.deepEqual(sessionDecision(false,false,true,false,true),{called:true,failed:true,result:'unknown'});
 for(const state of [[true,false,true],[false,true,true],[false,false,false]])assert.equal(sessionDecision(...state,false,false).called,false);
 assert.equal(sessionDecision(false,false,true,false,false).result,'response');
});
test('授权、节点确认与中心激活 128 种组合',()=>{
 for(let mask=0;mask<128;mask++){
  const [r,n,v,c,i,g,a]=Array.from({length:7},(_,j)=>Boolean(mask&(1<<j)));
  const d=leaseGrant(r,n,v,c,i,g,a);
  assert.equal(d.admitted,r&&n&&v);assert.equal(d.nodeGranted,r&&n&&v&&c&&!i&&g);assert.equal(d.active,r&&n&&v&&c&&!i&&g&&a);
 }
});
test('续约严格有效期与单调期限',()=>{
 for(const id of [true,false])for(const epoch of [true,false])for(const live of [true,false])for(const old of [9,10,11,30])for(const next of [9,10,11,30]){
  const d=renewLease(id,epoch,10,old,next,live);const ok=id&&epoch&&live&&old>10&&next>10;
  assert.deepEqual(d,{accepted:ok,expires:ok?Math.max(old,next):old});
 }
 assert.throws(()=>renewLease(true,true,NaN,20,30,true),RangeError);
});
test('十二章 72 条件、24 关联均注册',()=>{
 const chapters=publishedChapters('aether').filter(c=>['hybrid-topology','node-identity','device-discovery','android','ios','connection-lifecycle','encoding','streaming','congestion','remote-control','ui-automation','device-lease'].includes(c.id));
 assert.deepEqual(chapters.map(c=>c.id),Object.keys(aetherExperiments).filter(id=>chapters.some(c=>c.id===id)));
 assert.equal(Object.values(aetherControl).flat().length,21);
 assert.equal(chapters.flatMap(c=>aetherExperiments[c.id]).length,72);
 for(const c of chapters){const links=knowledgeConnections('aether',c.id);assert.equal(links.length,2);for(const l of links)assert.equal(l.href,publishedChapterHref('aether',l.id));for(const t of aetherExperiments[c.id])assert.deepEqual(t.nodes,t.labels);}
});
