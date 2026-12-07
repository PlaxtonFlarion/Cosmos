import {test} from 'node:test';
import assert from 'node:assert/strict';
import {principalRole,leaseAuthorized,upgradeSwitch,upgradeConfirmation,deploymentGate,deploymentRecovery,aetherGovernance} from '../src/engine/aether-governance.ts';
import {aetherExperiments} from '../src/engine/aether-experiments.ts';
import {publishedChapters,publishedChapterHref,publishedDomainRoutes} from '../src/content/knowledge-publications.ts';
import {knowledgeConnections} from '../src/content/knowledge-navigation.ts';
import {getDomains} from '../src/content/knowledge-plan.ts';
test('主体角色与凭证降级 216 组合',()=>{
 for(const account of ['admin','operator','viewer'])for(const original of ['admin','operator','viewer'])for(const keyRole of ['admin','operator','viewer'])for(let m=0;m<8;m++){
  const [disabled,key,valid]=Array.from({length:3},(_,i)=>Boolean(m&(1<<i)));
  assert.equal(principalRole(account,disabled,key,valid,original,keyRole),disabled||key&&!valid?'denied':!key?account:[account,original,keyRole].includes('viewer')?'viewer':'operator');
 }
 for(let m=0;m<64;m++){const [enabled,id,owner,admin,key,match]=Array.from({length:6},(_,i)=>Boolean(m&(1<<i)));assert.equal(leaseAuthorized(enabled,id,owner,admin,key,match),enabled&&id&&(owner||admin)&&(!key||match));}
});
test('升级校验、排空、确认边界',()=>{
 for(let m=0;m<128;m++){const [c,s,a,l,j,p,r]=Array.from({length:7},(_,i)=>Boolean(m&(1<<i)));const verified=c&&s&&a;assert.deepEqual(upgradeSwitch(c,s,a,Number(l),Number(j),p,r),{verified,canSwitch:verified&&!l&&!j&&!p&&r});}
 for(let m=0;m<32;m++){const [l,o,f,b,p]=Array.from({length:5},(_,i)=>Boolean(m&(1<<i)));assert.deepEqual(upgradeConfirmation(l,o,f,b,p),{confirmed:l&&o&&f&&b,succeeded:l&&o&&f&&b&&p});}
});
test('部署日志和有限对账不重放',()=>{
 for(const phase of ['absent','deployed','rollback_verified','install_failed','rollback_failed','committing_release','switching','unknown'])for(let m=0;m<16;m++){
  const [v,r,b,l]=Array.from({length:4},(_,i)=>Boolean(m&(1<<i))),clear=v&&['absent','deployed','rollback_verified','install_failed'].includes(phase);
  assert.equal(deploymentGate(phase,v),clear);assert.equal(deploymentRecovery(phase,v,r,b,l),clear?'clear':!v?'blocked':phase!=='committing_release'?'manual':!r||!b?'blocked':l?'confirm-candidate':'inspect-candidate');
 }
});
test('冻结八域二十四章，165 条件，48 关联，完整路由',()=>{
 const chapters=publishedChapters('aether');
 assert.equal(chapters.length,24);assert.deepEqual(chapters.map(c=>c.id),Object.keys(aetherExperiments));assert.deepEqual(chapters.map(c=>c.id),getDomains('aether').flatMap(d=>d[2].map(c=>c[0])));
 assert.equal(publishedDomainRoutes().filter(r=>r.world==='aether').length,8);
 assert.equal(Object.values(aetherGovernance).flat().length,26);assert.equal(Object.values(aetherExperiments).flat().length,165);
 for(const c of chapters){const links=knowledgeConnections('aether',c.id);assert.equal(links.length,2);for(const l of links)assert.equal(l.href,publishedChapterHref('aether',l.id));const trials=aetherExperiments[c.id];assert.equal(new Set(trials.map(t=>t.id)).size,trials.length);for(const t of trials){assert.deepEqual(t.nodes,t.labels);assert.equal(t.values.length,3);}}
});
