import {test} from 'node:test';
import assert from 'node:assert/strict';
import {knowledgeNavigation,chapterTrail,orderOrbit,knowledgeConnections} from '../src/content/knowledge-navigation.ts';
import {publishedChapters,publishedChapterHref,publishedDomainRoutes} from '../src/content/knowledge-publications.ts';
test('知识星图由真实发布记录生成，八领域各三章，空间位置唯一',()=>{
  const domains=knowledgeNavigation('appserver');
  assert.equal(domains.length,8);
  assert.equal(orderOrbit.length,domains.length);
  assert.equal(new Set(orderOrbit.map(p=>p.join('/'))).size,8);
  assert.ok(orderOrbit.every(([r,c])=>r>=1&&r<=3&&c>=1&&c<=3&&!(r===2&&c===2)));
  assert.deepEqual(domains.map(d=>d.href),publishedDomainRoutes().filter(r=>r.world==='appserver').map(r=>r.href));
  assert.ok(domains.every(d=>d.chapters.length===3));
  const chapters=domains.flatMap(d=>d.chapters);
  assert.equal(chapters.length,24);
  assert.deepEqual(chapters.map(c=>c.id),publishedChapters('appserver').map(c=>c.id));
  for(const c of chapters){
    assert.equal(c.href,publishedChapterHref('appserver',c.id));
    assert.ok(c.question&&c.title);
  }
  assert.deepEqual(knowledgeNavigation('fabric').map(d=>d.id),['gateway','geometry','cognition','intelligence','vision','isolation','compute']);
});
test('连续阅读覆盖 24 章，跨域前后互逆，首尾不环绕',()=>{
  const chapters=knowledgeNavigation('appserver').flatMap(d=>d.chapters);
  for(const [i,c] of chapters.entries()){
    const t=chapterTrail('appserver',c.id);
    assert.equal(t.current.href,c.href);
    assert.equal(t.ordinal,i+1);
    assert.equal(t.total,24);
    assert.equal(t.previous?.id,chapters[i-1]?.id);
    assert.equal(t.next?.id,chapters[i+1]?.id);
    if(t.next)assert.equal(chapterTrail('appserver',t.next.id).previous.id,c.id);
  }
  assert.throws(()=>chapterTrail('fabric','missing'),/未发布章节/);
});

test('24章各有独立观察任务，且与已发布章节一一对应',()=>{
  const chapters=publishedChapters('appserver');
  assert.equal(chapters.length,24);
  assert.equal(new Set(chapters.map(c=>c.observation)).size,24);
  for(const chapter of chapters){assert.ok(chapter.observation.length>=20);assert.ok(chapter.observation.endsWith('。'));}
});

test('24章证据读数规则独立且与实验观察任务分离',()=>{
  const chapters=publishedChapters('appserver');
  assert.equal(new Set(chapters.map(c=>c.readout)).size,24);
  for(const chapter of chapters){assert.ok(chapter.readout.length>=16);assert.ok(chapter.readout.endsWith('。'));assert.notEqual(chapter.readout,chapter.observation);}
});

test('知识关联覆盖24章48条已发布链接，方向明确、无自环及重复目标',()=>{
  const domains=knowledgeNavigation('appserver'),chapters=domains.flatMap(d=>d.chapters);
  const ids=new Set(chapters.map(c=>c.id)),domainById=new Map(domains.flatMap(d=>d.chapters.map(c=>[c.id,d.id])));
  const edges=[];
  for(const [i,c] of chapters.entries()){
    const related=knowledgeConnections('appserver',c.id);
    assert.equal(related.length,2);
    assert.equal(new Set(related.map(r=>r.id)).size,2);
    for(const link of related){
      assert.ok(ids.has(link.id)&&link.id!==c.id);
      assert.equal(link.href,publishedChapterHref('appserver',link.id));
      assert.ok(link.reason.trim());
      assert.equal(link.direction,chapters.findIndex(x=>x.id===link.id)<i?'回看':'延伸');
      edges.push([c.id,link.id]);
    }
  }
  assert.equal(edges.length,48);
  assert.ok(domains.every(d=>edges.some(([from,to])=>domainById.get(from)===d.id&&domainById.get(to)!==d.id)));
  const reached=new Set([chapters[0].id]);
  for(let i=0;i<chapters.length;i++)for(const [from,to] of edges){
    if(reached.has(from))reached.add(to);
    if(reached.has(to))reached.add(from);
  }
  assert.equal(reached.size,24);
  assert.deepEqual(knowledgeConnections('fabric','missing'),[]);
  assert.deepEqual(knowledgeConnections('appserver','missing'),[]);
});

test('Fabric 二十五章独立发布，导航与 AppServer 隔离',()=>{
 const domains=knowledgeNavigation('fabric'),chapters=domains.flatMap(d=>d.chapters),edges=[];
 assert.deepEqual(domains.map(d=>d.chapters.length),[3,3,3,3,3,5,5]);
 assert.deepEqual(domains.map(d=>d.href),publishedDomainRoutes().filter(r=>r.world==='fabric').map(r=>r.href));
 assert.deepEqual(chapters.map(c=>c.id),publishedChapters('fabric').map(c=>c.id));
 assert.deepEqual(chapters.map(c=>c.id),['service-topology','request-contract','request-admission','vector-representation','high-dimensions','similarity','embedding','retrieval','rerank','inference','batch-throughput','compute-resources','detection','classification','sequence-analysis','sandbox','workspace','workspace-materialization','dependency-boundary','execution-security','compute-run','sync-async-run','quota','result-retention','compute-recovery']);
 for(const [i,c] of chapters.entries()){
   assert.equal(chapterTrail('fabric',c.id).ordinal,i+1);
   assert.equal(chapterTrail('fabric',c.id).total,25);
   assert.equal(chapterTrail('fabric',c.id).previous?.id,chapters[i-1]?.id);
   assert.equal(chapterTrail('fabric',c.id).next?.id,chapters[i+1]?.id);
   assert.equal(publishedChapterHref('appserver',c.id),undefined);
   const links=knowledgeConnections('fabric',c.id);
   assert.equal(links.length,2);
   assert.equal(new Set(links.map(l=>l.id)).size,2);
   for(const link of links)assert.equal(link.direction,chapters.findIndex(x=>x.id===link.id)<i?'回看':'延伸');
   assert.ok(links.every(l=>l.id!==c.id&&l.href.startsWith('/microcosm/fabric/knowledge/')&&l.href===publishedChapterHref('fabric',l.id)));
   edges.push(...links.map(l=>[c.id,l.id]));
 }
 assert.equal(edges.length,50);
 const reached=new Set([chapters[0].id]);
 for(let i=0;i<chapters.length;i++)for(const [from,to] of edges){if(reached.has(from))reached.add(to);if(reached.has(to))reached.add(from);}
 assert.equal(reached.size,25);
 assert.equal(new Set(publishedChapters('fabric').map(c=>c.observation)).size,25);
 assert.equal(new Set(publishedChapters('fabric').map(c=>c.readout)).size,25);
});
