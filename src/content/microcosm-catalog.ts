import { universes } from './universes.ts';
import { productGuides, mindReferences } from './microcosm-guides.ts';
import { sourceUrl, type ProductSlug, type Guide } from './microcosm-schema.ts';

/** 目录、搜索索引、详情锚点共享同一数据，不重复维护正文摘要。 */
export function getProductGuide(slug: ProductSlug) {
  const entry = productGuides[slug];
  return { ...entry, guides: entry.guides as readonly Guide[] };
}
export const guideIndex = universes.flatMap(universe => {
  const guides = getProductGuide(universe.slug).guides;
  return guides.map(guide => ({
    slug: universe.slug, name: universe.name, id: guide.id, title: guide.title,
    summary: guide.summary, text: [universe.name, universe.slug, ...(universe.slug==='mind'?['ProxyMind']:[]), guide.title, guide.summary, ...guide.paragraphs, ...guide.steps, ...(guide.commands ?? []), ...universe.concepts].join(' '),
    href: '/microcosm/' + universe.slug + '/#' + guide.id,
    revision: guide.source?.revision ?? '',
  }));
});
export const referenceIndex = mindReferences.map(ref => ({
  slug: 'mind', name: 'Mind', id: ref.id, title: ref.title, summary: ref.summary,
  text: ['Mind', 'ProxyMind', ref.title, ref.summary, ref.id].join(' '),
  href: ref.legacyUrl, revision: ref.source.revision,
  sourceUrl: sourceUrl(ref.source),
}));
