import {miniatureFrame,miniatureLayers,miniatureOptics} from '../voyage-miniatures.ts';
import type {BrandKind} from '../brand-timeline.ts';

/** 复用九个路径及既有材质，不重建 DOM，不另开播放循环。 */
export function bindVoyageMiniature(root:HTMLElement,kind:BrandKind){
  const svg=root.querySelector<SVGSVGElement>('[data-miniature]');
  const paths=svg?.querySelectorAll<SVGPathElement>('[data-miniature-layer]');
  const lights=svg?.querySelectorAll<SVGLinearGradientElement>('[data-miniature-light]');
  if(!svg||!paths||paths.length!==miniatureLayers.length||lights?.length!==3)return;
  return (progress:number)=>{
    const frame=miniatureFrame(kind,progress),{angle,travel,exposure}=miniatureOptics(kind,progress);
    lights.forEach((light,i)=>light.setAttribute('gradientTransform',`translate(${travel*(i===1?-.5:1)} 0) rotate(${i===1?-angle:angle} 160 100)`));
    paths[6].style.opacity=String(exposure);
    miniatureLayers.forEach((layer,i)=>{const path=paths[i],d=frame[layer];if(path.getAttribute('d')!==d)path.setAttribute('d',d);});
  };
}
