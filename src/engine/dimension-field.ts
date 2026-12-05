import type {BrandKind} from './brand-timeline.ts';

type Vector4=[number,number,number,number];
const clamp=(v:number,lo=0,hi=1,fallback=lo)=>Math.max(lo,Math.min(hi,Number.isFinite(v)?v:fallback));
const ease=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
/** 深度伸展、远域频率、近域频率、视差。非天文尺度，不改变叙事相位。 */
const profiles={
  orbit:[1.18,.84,1.06,.90],light:[.94,1.14,.88,1.06],time:[1.24,.91,1.18,.82],
  space:[1.12,1.08,1.20,1.12],mind:[.98,.95,1.10,.92],connection:[1.20,1.16,.94,1.02],
} as const satisfies Record<BrandKind,readonly [number,number,number,number]>;
/** 远中近权重构成连续分割；自由观察以对数尺度迁移焦点，不修改播放进度。 */
export function dimensionField(kind:BrandKind,raw:number,rawZoom=1,target?:BrandKind,rawMix=0){
  const p=clamp(raw),s=ease(p),zoom=clamp(rawZoom,.7,1.8,1),mix=target?clamp(rawMix):0;
  const focus=clamp(.12+.76*s+.40*Math.log2(zoom));
  const far=1-ease(focus*2),near=ease(focus*2-1),middle=1-far-near;
  const weights:Vector4=[far,middle,near,zoom];
  const a=profiles[kind],b=target?profiles[target]:a;
  const space=a.map((v,i)=>mix===1?b[i]:v+(b[i]-v)*mix) as Vector4;
  // 两种三维环境几何共享同一深度伸展；屏幕空间远近层复用此套频率与视差。
  space[0]*=.82+.28*s;
  return {weights,space};
}
