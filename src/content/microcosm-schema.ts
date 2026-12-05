import type { Universe } from './universes.ts';

export type ProductSlug = Universe['slug'];
export type PublicSource = Readonly<{ path: string; revision: string }>;
export type Guide = Readonly<{
  id: string; title: string; summary: string; paragraphs: readonly string[];
  steps: readonly string[]; commands?: readonly string[];
  source?: PublicSource;
}>;
export type ProductGuide = Readonly<{
  status: 'public-summary' | 'concept-only';
  architecture: readonly string[];
  guides: readonly Guide[];
}>;

/** 固定公开发布仓库的文档修订，不将提交号冒充软件版本。 */
export const publicRevision = 'fe9f094e43de3687d59b90300686095119140753';
export function publicSource(path: string): PublicSource {
  if (!/^(?:Assets\/(?:Memrix|Framix|Mind)\/|site\/mind\/src\/content\/docs\/)[A-Za-z0-9_./-]+\.md$/.test(path) || path.split('/').includes('..')) {
    throw new Error('未经允许的公开来源路径：' + path);
  }
  return { path, revision: publicRevision };
}
export function sourceUrl(source: PublicSource) {
  if (source.revision !== publicRevision) throw new Error('未登记的文档修订');
  publicSource(source.path);
  return 'https://github.com/PlaxtonFlarion/SoftwareCenter/blob/' + source.revision + '/' + source.path;
}
