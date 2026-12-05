import type {BrandKind} from './brand-timeline.ts';

/** 屏幕保护区与真实摄影投影共享中心、焦距和缩放。是艺术留白，不是雕塑精确包围盒。 */
export type WorldComposition=[number,number,number,number];
const clamp=(v:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,Number.isFinite(v)?v:lo));
export function worldProtection(center:readonly number[],distance:number,projectionX:number,projectionY:number,raw:number):WorldComposition{
  const p=clamp(raw),s=p*p*(3-2*p),radius=1.02+.42*s;
  const d=clamp(distance,.1,120);
  return [clamp(center[0],-.5,.5),clamp(center[1],-.5,.5),
    clamp(Math.abs(projectionX)*radius/d,.06,1.5),clamp(Math.abs(projectionY)*radius/d,.06,1.5)];
}

/** 频率、加工纹理强度、反射锐度、场域密度。六章保持独立材质，融合不切换着色分支。 */
const profiles={
  orbit:[15,.56,.38,.90],light:[8,.22,.92,.82],time:[24,.55,.68,.76],
  space:[18,.73,.30,.80],mind:[12,.35,.76,.85],connection:[20,.48,.52,.83],
} as const satisfies Record<BrandKind,readonly [number,number,number,number]>;
export function architectureMaterial(kind:BrandKind,target?:BrandKind,raw=0):WorldComposition{
  const a=profiles[kind],b=target?profiles[target]:a,p=clamp(raw);
  return a.map((v,i)=>p===1?b[i]:v+(b[i]-v)*p) as WorldComposition;
}
