import {test} from 'node:test';
import assert from 'node:assert/strict';
import {knowledgeNavigation,chapterTrail,orderOrbit} from '../src/content/knowledge-navigation.ts';
import {publishedChapters,publishedChapterHref,publishedDomainRoutes} from '../src/content/knowledge-publications.ts';
test('知识星图由真实发布记录生成，八领域各三章，空间位置唯一',()=>{
  const domains=knowledgeNavigation('appserver');
  assert.equal(domains.length,8);
  assert.equal(orderOrbit.length,domains.length);
  assert.equal(new Set(orderOrbit.map(p=>p.join('/'))).size,8);
  assert.ok(orderOrbit.every(([r,c])=>r>=1&&r<=3&&c>=1&&c<=3&&!(r===2&&c===2)));
  assert.deepEqual(domains.map(d=>d.href),publishedDomainRoutes().map(r=>r.href));
  assert.ok(domains.every(d=>d.chapters.length===3));
  const chapters=domains.flatMap(d=>d.chapters);
  assert.equal(chapters.length,24);
  assert.deepEqual(chapters.map(c=>c.id),publishedChapters('appserver').map(c=>c.id));
  for(const c of chapters){
    assert.equal(c.href,publishedChapterHref('appserver',c.id));
    assert.ok(c.question&&c.title);
  }
  assert.deepEqual(knowledgeNavigation('fabric'),[]);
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
  assert.throws(()=>chapterTrail('fabric','compute-run'),/未发布章节/);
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
