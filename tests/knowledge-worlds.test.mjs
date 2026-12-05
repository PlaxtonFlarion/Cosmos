import { test } from 'node:test';
import assert from 'node:assert/strict';
import { universes } from '../src/content/universes.ts';
import { knowledgeWorlds, knowledgeHref, getKnowledgeWorld } from '../src/content/knowledge-worlds.ts';

test('六个知识世界完整覆盖产品注册表，视觉媒介独立', () => {
  assert.deepEqual(Object.keys(knowledgeWorlds).sort(), universes.map(u=>u.slug).sort());
  for (const key of ['name','signature','medium','question']) {
    assert.equal(new Set(Object.values(knowledgeWorlds).map(w=>w[key])).size,6);
  }
});
test('每个世界五个独立知识章节，正文非空且仅指向已有实验', () => {
  for (const {slug} of universes) {
    const world=getKnowledgeWorld(slug);
    assert.equal(world.chapters.length,5);
    assert.equal(new Set(world.chapters.map(c=>c[0])).size,5);
    for (const [id,title,question,insight,target] of world.chapters) {
      assert.match(id,/^[a-z][a-z0-9-]*$/);
      for (const value of [title,question,insight]) assert.ok(value.trim());
      assert.ok(target===undefined || ['mechanisms','experiment'].includes(target));
      assert.equal(knowledgeHref(slug,id),'/microcosm/'+slug+'/#knowledge-'+id);
    }
    assert.equal(world.chapters.filter(c=>c[4]==='mechanisms').length,1);
    assert.equal(knowledgeHref(slug),'/microcosm/'+slug+'/#knowledge');
    assert.throws(()=>knowledgeHref(slug,'unknown-chapter'),/未知知识章节/);
  }
});
