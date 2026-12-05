import {phaseToken,readPhase} from './brand-timeline.ts';
/** 仅在明确拥有叙事相位时附加参数；目标路由和锚点由既有注册表提供。 */
export function phaseHref(href:string,progress:number|undefined){
  if(progress===undefined)return href;
  const url=new URL(href,'https://cosmos.invalid');
  url.searchParams.set('phase',phaseToken(progress));
  if(url.pathname==='/atlas/'&&url.hash.startsWith('#sector-'))url.searchParams.set('sector',url.hash.slice(8));
  return url.pathname+url.search+url.hash;
}
/** 仅接受注册表中真实星域锚点，不把一个星域的相位传给另一星域。 */
export function atlasHandoff(slugs:readonly string[],hash:string,raw:string|null,owner:string|null){
  const index=slugs.findIndex(slug=>hash==='#sector-'+slug);
  return index<0?undefined:{index,phase:owner===slugs[index]?readPhase(raw):undefined};
}
/** 原生链接保留目标路由、锚点和既有参数；不接管页面历史。 */
export function syncScaleLinks(root:ParentNode,progress:number){
  const value=phaseToken(progress);
  for(const link of root.querySelectorAll<HTMLAnchorElement>('[data-scale-phase]')){
    if(link.dataset.phaseReady===value)continue;
    link.href=phaseHref(link.href,progress);
    link.dataset.phaseReady=value;
  }
}
export function incomingPhase(){return readPhase(new URLSearchParams(location.search).get('phase'));}
