import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectDevice,dispatchDecision,recoveryDecision,aetherScheduling} from '../src/engine/aether-scheduling.ts';
import {aetherExperiments} from '../src/engine/aether-experiments.ts';
import {publishedChapters,publishedChapterHref} from '../src/content/knowledge-publications.ts';
import {knowledgeConnections} from '../src/content/knowledge-navigation.ts';
const d={id:'D1',platform:'android',ready:true,control:true,archived:false,upgrading:false,draining:false,demo:false,supports:true,permission:'operator'};
test('设备候选过滤及权限读取边界',()=>{
 for(let m=0;m<128;m++){
  const [ready,control,archived,upgrading,draining,supports,demo]=Array.from({length:7},(_,i)=>Boolean(m&(1<<i)));
  const out=selectDevice([{...d,ready,control,archived,upgrading,draining,supports,demo}],'android','',[],true);
  const ok=ready&&control&&!archived&&!upgrading&&!draining&&supports&&!demo;
  assert.deepEqual(out,{eligible:Number(ok),chosen:ok?'D1':'',unavailable:false});
 }
 const second={...d,id:'D2'};
 assert.equal(selectDevice([{...d,permission:'viewer'},second],'android','',[],false).chosen,'D2');
 assert.deepEqual(selectDevice([{...d,permission:'unknown'},second],'android','',[],false),{eligible:2,chosen:'',unavailable:true});
 assert.equal(selectDevice([d,second],'android','D2',['D2'],false).chosen,'');
});
test('容量、预留、租约和领取独立',()=>{
 for(const active of [0,1,2])for(let m=0;m<32;m++){
  const [closing,already,candidate,acquired,claim]=Array.from({length:5},(_,i)=>Boolean(m&(1<<i)));
  const reserved=!closing&&active<2&&!already&&candidate;
  assert.deepEqual(dispatchDecision(active,2,closing,already,candidate,acquired,claim),{reserved,leased:reserved&&acquired,running:reserved&&acquired&&claim,slots:active+Number(reserved)});
 }
});
test('排队条件和运行后重启禁止盲目重试',()=>{
 for(const state of ['queued','running','cancelled'])for(const principal of ['valid','denied','unavailable'])for(let m=0;m<8;m++){
  const [expired,acquired,restart]=Array.from({length:3},(_,i)=>Boolean(m&(1<<i)));
  assert.equal(recoveryDecision(state,principal,expired,acquired,restart),state==='cancelled'?'cancelled':state==='running'?restart?'interrupted':'running':principal==='denied'?'authorization':expired?'queue-timeout':principal==='unavailable'||!acquired?'queued':'claim-candidate');
 }
});
test('十五章 94 条件及 30 关联',()=>{
 const chapters=publishedChapters('aether').slice(0,15);
 assert.deepEqual(chapters.map(c=>c.id),Object.keys(aetherExperiments).slice(0,15));
 assert.equal(Object.values(aetherScheduling).flat().length,22);
 assert.equal(chapters.flatMap(c=>aetherExperiments[c.id]).length,94);
 for(const c of chapters){const links=knowledgeConnections('aether',c.id);assert.equal(links.length,2);for(const l of links)assert.equal(l.href,publishedChapterHref('aether',l.id));for(const t of aetherExperiments[c.id])assert.deepEqual(t.nodes,t.labels);}
});
