import type { Universe } from './universes.ts';

/** 同一星域的双尺度地址与星图锚点；保留历史路由。 */
export function chapterLinks(slug: Universe['slug']) {
  const anchor = 'sector-' + slug;
  return { anchor, atlas: '/atlas/#' + anchor, macro: '/macrocosm/' + slug + '/', micro: '/microcosm/' + slug + '/' };
}
