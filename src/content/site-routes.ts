import { publishedDomainRoutes } from './knowledge-publications.ts';
import { universes } from './universes.ts';

/** 公开站点的基础路由清单；构建检查、浏览器验收与证据收集共用。 */
export const siteRoutes = [
  '/', '/macrocosm/', '/microcosm/', '/atlas/', '/downloads/',
  ...universes.flatMap(({ slug }) => ['/macrocosm/' + slug + '/', '/microcosm/' + slug + '/']),
  ...publishedDomainRoutes().map(r=>r.href),
] as const;
