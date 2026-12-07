import { test } from 'node:test';
import assert from 'node:assert/strict';
import { universes } from '../src/content/universes.ts';

// 这份独立基线用于保护已发布的 URL，不参与页面生成。
const baseline = ['appserver', 'memrix', 'framix', 'fabric', 'mind', 'aether'];

test('历史章节 URL 保持可访问且注册表无重复标识', () => {
  const slugs = universes.map(universe => universe.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const slug of baseline) assert.ok(slugs.includes(slug), '缺失历史章节：' + slug);
  for (const slug of slugs) assert.match(slug, /^[a-z][a-z0-9-]*$/);
});

test('章节序号连续，产品名、视觉符号和故事标题不重复', () => {
  for (const key of ['name', 'number', 'symbol', 'title']) {
    assert.equal(new Set(universes.map(u => u[key])).size, universes.length, key);
  }
  universes.forEach((u, index) => {
    assert.equal(u.number, String(index).padStart(2, '0'));
    assert.match(u.color, /^#[0-9a-f]{6}$/i);
  });
});

test('宏观叙事与微观技术导航具备完整非空内容', () => {
  for (const u of universes) {
    for (const key of ['name','title','en','theme','line','story','use']) {
      assert.equal(typeof u[key], 'string');
      assert.ok(u[key].trim(), u.slug + ': ' + key);
    }
    assert.ok(u.concepts.length >= 1);
    assert.ok(u.concepts.every(value => value.trim().length > 0));
  }
});

test('公开学习顺序由低到高且 Mind 使用统一名称',()=>{
  assert.deepEqual(universes.map(u=>u.slug),['memrix','framix','mind','aether','fabric','appserver']);
  assert.deepEqual(universes.map(u=>u.name),['Memrix','Framix','Mind','Aether','Fabric','AppServer']);
});
