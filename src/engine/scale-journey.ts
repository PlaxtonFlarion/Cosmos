import {phaseToken,readPhase} from './brand-timeline.ts';
/** 原生链接保留目标路由、锚点和既有参数；不接管页面历史。 */
export function syncScaleLinks(root:ParentNode,progress:number){
  const value=phaseToken(progress);
  for(const link of root.querySelectorAll<HTMLAnchorElement>('[data-scale-phase]')){
    if(link.dataset.phaseReady===value)continue;
    const url=new URL(link.href);
    url.searchParams.set('phase',value);
    link.href=url.pathname+url.search+url.hash;
    link.dataset.phaseReady=value;
  }
}
export function incomingPhase(){return readPhase(new URLSearchParams(location.search).get('phase'));}
