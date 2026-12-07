import {test} from 'node:test';
import assert from 'node:assert/strict';
import {installVerified,projectProgress,toolAdmission,aetherExecution} from '../src/engine/aether-execution.ts';
import {aetherExperiments} from '../src/engine/aether-experiments.ts';
import {publishedChapters,publishedChapterHref} from '../src/content/knowledge-publications.ts';
import {knowledgeConnections} from '../src/content/knowledge-navigation.ts';
test('安装核验：平台、终态、字段、版本独立组合',()=>{
 for(const platform of ['android','ios'])for(const state of ['matched','mismatch','not_installed','unavailable'])for(let m=0;m<64;m++){
  const [success,pkg,build,pField,bField,vField]=Array.from({length:6},(_,i)=>Boolean(m&(1<<i)));
  const fields=[...(pField?['package']:[]),...(bField?['build']:[]),...(vField?['version']:[])];
  for(const actual of ['','1.0','2.0']){
   const expected=success&&state==='matched'&&pkg&&build&&pField&&bField&&actual!=='2.0'&&(platform==='android'||actual==='1.0'&&vField);
   assert.equal(installVerified(platform,success,state,pkg,build,'1.0',actual,fields),expected);
  }
 }
});
test('持久进度拒绝空计划、越界、不连续、失败后报告和虚假成功',()=>{
 const types=['screenshot','app_state','ui_tree'],r=(index,state='passed')=>({index,type:types[index],state});
 assert.deepEqual(projectProgress(types,[],'queued'),{total:3,reported:0,passed:0,failed:0});
 assert.deepEqual(projectProgress(types,[r(0),r(1,'failed')],'failed'),{total:3,reported:2,passed:1,failed:1});
 assert.deepEqual(projectProgress(types,[r(0),r(1),r(2)],'succeeded'),{total:3,reported:3,passed:3,failed:0});
 for(const [reports,state] of [[[r(0)],'queued'],[[r(1)],'running'],[[r(0,'failed'),r(1)],'failed'],[[r(0)],'succeeded'],[[{...r(0),type:'wrong'}],'running'],[[r(0),r(1),r(2),r(3)],'running']])assert.equal(projectProgress(types,reports,state),null);
 assert.equal(projectProgress([],[],'queued'),null);
 assert.equal(projectProgress(Array(21).fill('screenshot'),[],'queued'),null);
});
test('注册、参数、调用主体全部 16 组合',()=>{
 for(let m=0;m<16;m++){const [r,a,v,u]=Array.from({length:4},(_,i)=>Boolean(m&(1<<i)));assert.equal(toolAdmission(r,a,v,u),!r||!a?'forbidden':!v?'invalid':!u?'no-actor':'handler');}
});
test('十八章 115 条件及 36 关联',()=>{
 const chapters=publishedChapters('aether').slice(0,18);
 assert.deepEqual(chapters.map(c=>c.id),Object.keys(aetherExperiments).slice(0,18));
 assert.equal(Object.values(aetherExecution).flat().length,21);
 assert.equal(chapters.flatMap(c=>aetherExperiments[c.id]).length,115);
 for(const c of chapters){const links=knowledgeConnections('aether',c.id);assert.equal(links.length,2);for(const l of links)assert.equal(l.href,publishedChapterHref('aether',l.id));for(const t of aetherExperiments[c.id])assert.deepEqual(t.nodes,t.labels);}
});
