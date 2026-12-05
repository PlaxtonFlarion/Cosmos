import {miniatureFrame,miniatureLayers,miniatureOptics,miniatureLightTransform,miniatureCamera,miniatureCameraTransform} from '../voyage-miniatures.ts';
import type {BrandKind} from '../brand-timeline.ts';

/** 复用九个路径及既有材质，不重建 DOM，不另开播放循环。 */
export function bindVoyageMiniature(root:HTMLElement,kind:BrandKind){
  const svg=root.querySelector<SVGSVGElement>('[data-miniature]');
  const paths=svg?.querySelectorAll<SVGPathElement>('[data-miniature-layer]');
  const lights=svg?.querySelectorAll<SVGLinearGradientElement>('[data-miniature-light]');
  const camera=svg?.querySelector('[data-miniature-camera]');
  if(!camera||!paths||paths.length!==miniatureLayers.length||lights?.length!==3)return;
  const update=(node:Element,key:string,value:string)=>{
    if(node.getAttribute(key)!==value)node.setAttribute(key,value);
  };
  return (progress:number)=>{
    const frame=miniatureFrame(kind,progress),optics=miniatureOptics(kind,progress);
    update(camera,'transform',miniatureCameraTransform(miniatureCamera(kind,progress)));
    lights.forEach((light,i)=>update(light,'gradientTransform',miniatureLightTransform(optics,i)));
    paths[6].style.opacity=String(optics.exposure);
    miniatureLayers.forEach((layer,i)=>update(paths[i],'d',frame[layer]));
  };
}
