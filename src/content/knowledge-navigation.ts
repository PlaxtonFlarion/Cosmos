import {getDomains} from './knowledge-plan.ts';
import {publishedChapters,publishedChapterHref,publishedDomain} from './knowledge-publications.ts';
import type {ProductSlug} from './microcosm-schema.ts';

/** 导航只依据真实发布记录，顺序来自知识规划；几何位置仅供阅读导航。 */
export function knowledgeNavigation(world:ProductSlug){
  const entries=publishedChapters(world);
  return getDomains(world).flatMap(([id,title,planned])=>{
    const chapters=planned.flatMap(([chapter,title])=>{
      const published=entries.find(p=>p.id===chapter);
      const href=publishedChapterHref(world,chapter);
      return published&&href&&publishedDomain(world,chapter)===id?[{id:chapter,title,href,question:published.question}]:[];
    });
    return chapters.length?[{id,title,href:'/microcosm/'+world+'/knowledge/'+id+'/',chapters}]:[];
  });
}
export function chapterTrail(world:ProductSlug,id:string){
  const domains=knowledgeNavigation(world);
  const chapters=domains.flatMap(d=>d.chapters.map(c=>({...c,domain:d.id,domainTitle:d.title})));
  const index=chapters.findIndex(c=>c.id===id);
  if(index<0)throw new Error('未发布章节：'+world+'/'+id);
  return {current:chapters[index],previous:chapters[index-1],next:chapters[index+1],ordinal:index+1,total:chapters.length};
}
/** 八个焦域顺时针围绕中心，3×3 网格适配窄屏及键盘顺序。 */
export const orderOrbit=[
  [1,2],[1,3],[2,3],[3,3],[3,2],[3,1],[2,1],[1,1],
] as const;
