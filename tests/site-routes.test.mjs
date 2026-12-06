import { test } from 'node:test';
import assert from 'node:assert/strict';
import { siteRoutes } from '../src/content/site-routes.ts';
import { publishedDomainRoutes } from '../src/content/knowledge-publications.ts';
import { universes } from '../src/content/universes.ts';

test('17 个历史基础地址全部进入共用验收清单且不重复', () => {
  const baseline = ['/', '/macrocosm/', '/microcosm/', '/atlas/', '/downloads/',
    ...['appserver','memrix','framix','fabric','mind','aether'].flatMap(slug => ['/macrocosm/' + slug + '/', '/microcosm/' + slug + '/'])];
  assert.equal(new Set(siteRoutes).size, siteRoutes.length);
  for (const route of baseline) assert.ok(siteRoutes.includes(route), route);
  for(const {href} of publishedDomainRoutes())assert.ok(siteRoutes.includes(href));
  assert.equal(siteRoutes.length, 5 + universes.length * 2 + publishedDomainRoutes().length);
});
