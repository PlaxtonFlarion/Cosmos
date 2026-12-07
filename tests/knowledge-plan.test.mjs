import {test} from 'node:test';
import assert from 'node:assert/strict';
import {universes} from '../src/content/universes.ts';
import {getKnowledgeWorld,knowledgeHref} from '../src/content/knowledge-worlds.ts';
import {knowledgePlan,knowledgeConcepts,getDomains,getPlanChapter,plannedSeedHref,planSummary,conceptsFor} from '../src/content/knowledge-plan.ts';

test('六世界规划共 43 领域 133 章，旧导读覆盖而非伪造独立发布状态',()=>{
  const counts={appserver:24,fabric:25,aether:24,mind:27,memrix:15,framix:18};
  assert.deepEqual(Object.keys(knowledgePlan).sort(),universes.map(u=>u.slug).sort());
  let domains=0,chapters=0,readable=0;
  for(const {slug} of universes){
    const summary=planSummary(slug);
    assert.equal(summary.chapters,counts[slug]);
    const list=getDomains(slug);
    assert.equal(new Set(list.map(d=>d[0])).size,list.length);
    const entries=list.flatMap(d=>d[2]);
    assert.equal(new Set(entries.map(c=>c[0])).size,entries.length);
    const seeds=new Set(entries.map(c=>c[2]).filter(Boolean));
    assert.deepEqual([...seeds].sort(),getKnowledgeWorld(slug).chapters.map(c=>c[0]).sort());
    for(const [id,title,seed] of entries){
      assert.match(id,/^[a-z][a-z0-9-]*$/);
      assert.ok(title.trim());
      assert.equal(plannedSeedHref([slug,id]),seed?knowledgeHref(slug,seed):undefined);
      assert.equal(getPlanChapter([slug,id]).title,title);
    }
    domains+=summary.domains;chapters+=summary.chapters;readable+=summary.readable;
  }
  assert.deepEqual([domains,chapters,readable],[43,133,30]);
  assert.throws(()=>getPlanChapter(['appserver','missing']),/未知规划章节/);
});
test('每个通用原理唯一主讲、应用节点真实存在且跨世界不重复',()=>{
  assert.equal(new Set(knowledgeConcepts.map(c=>c.id)).size,knowledgeConcepts.length);
  for(const concept of knowledgeConcepts){
    getPlanChapter(concept.owner);
    assert.ok(concept.boundary.trim());
    assert.ok(concept.applications.length);
    assert.equal(new Set(concept.applications.map(a=>a.join('/'))).size,concept.applications.length);
    for(const address of concept.applications){
      assert.notEqual(address[0],concept.owner[0]);
      getPlanChapter(address);
      assert.ok(conceptsFor(address[0]).includes(concept));
    }
    assert.ok(conceptsFor(concept.owner[0]).includes(concept));
  }
});

test('独立发布优先于联合导读，规划节点与发布章节一一对应',async()=>{
  const {publishedChapters,publishedChapterHref}=await import('../src/content/knowledge-publications.ts');
  const {plannedChapterHref}=await import('../src/content/knowledge-plan.ts');
  const entries=publishedChapters('appserver');
  assert.equal(entries.length,24);
  assert.equal(new Set(entries.map(c=>c.id)).size,24);
  for(const c of entries){
    getPlanChapter(['appserver',c.id]);
    assert.equal(plannedChapterHref(['appserver',c.id]),publishedChapterHref('appserver',c.id));
    assert.ok(c.insight&&c.boundary&&c.question);
  }
  assert.equal(planSummary('appserver').published,24);
  assert.equal(planSummary('aether').published,18);
  assert.equal(plannedChapterHref(['appserver','effect-ledger']),'/microcosm/appserver/knowledge/causality/#chapter-effect-ledger');
  assert.equal(plannedChapterHref(['appserver','lease']),'/microcosm/appserver/knowledge/authority/#chapter-lease');
  assert.equal(plannedChapterHref(['appserver','observability']),'/microcosm/appserver/knowledge/eternity/#chapter-observability');
  assert.equal(plannedChapterHref(['fabric','service-topology']),'/microcosm/fabric/knowledge/gateway/#chapter-service-topology');
});

test('Fabric 七领域二十五章全部注册发布且历史导读保留',()=>{
  const domains=getDomains('fabric');
  assert.deepEqual(domains.map(d=>[d[0],d[2].length]),[['gateway',3],['geometry',3],['cognition',3],['intelligence',3],['vision',3],['isolation',5],['compute',5]]);
  assert.deepEqual([planSummary('fabric').chapters,planSummary('fabric').readable,planSummary('fabric').published],[25,5,25]);
  assert.equal(getPlanChapter(['fabric','retrieval']).title,'候选评分与 Top-K');
  assert.equal(getPlanChapter(['fabric','quota']).title,'请求与执行资源限制');
  for(const id of ['service-topology','request-contract','request-admission','workspace-materialization','dependency-boundary','sync-async-run','result-retention'])assert.equal(plannedSeedHref(['fabric',id]),undefined);
});
