import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chapterLinks } from '../src/content/chapter-links.ts';

test('六个历史星域的双尺度地址及星图锚点保持稳定', () => {
  const slugs = ['appserver', 'memrix', 'framix', 'fabric', 'mind', 'aether'];
  const destinations = slugs.flatMap(slug => {
    const links = chapterLinks(slug);
    assert.equal(links.anchor, 'sector-' + slug);
    assert.equal(links.atlas, '/atlas/#sector-' + slug);
    assert.equal(links.macro, '/macrocosm/' + slug + '/');
    assert.equal(links.micro, '/microcosm/' + slug + '/');
    return [links.atlas, links.macro, links.micro];
  });
  assert.equal(new Set(destinations).size, 18);
});
