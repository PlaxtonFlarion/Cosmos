import {miniatureFrame,miniatureLayers} from '../voyage-miniatures.ts';
import type {BrandKind} from '../brand-timeline.ts';

/** 只更新六个图层，不重建 DOM，不另开播放循环。 */
export function bindVoyageMiniature(root:HTMLElement,kind:BrandKind){
  const svg=root.querySelector<SVGSVGElement>('[data-miniature]');
  const paths=svg?.querySelectorAll<SVGPathElement>('[data-miniature-layer]');
  if(!paths||paths.length!==miniatureLayers.length)return;
  return (progress:number)=>{
    const frame=miniatureFrame(kind,progress);
    miniatureLayers.forEach((layer,i)=>{const path=paths[i],d=frame[layer];if(path.getAttribute('d')!==d)path.setAttribute('d',d);});
  };
}
