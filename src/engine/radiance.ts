import type {BrandKind} from './brand-timeline.ts';

export type Radiance=[number,number,number,number];
const clamp=(v:number)=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
// 正入射反射率、色散、空间散射、曝光补偿。艺术参数而非实测折射率。
const profiles={
  orbit:[.14,.16,.48,1.02],light:[.07,.82,.64,.98],time:[.10,.42,.32,1.04],
  space:[.08,.12,.58,1.06],mind:[.09,.66,.44,.99],connection:[.12,.30,.54,1.03],
} as const satisfies Record<BrandKind,readonly [number,number,number,number]>;
function state(kind:BrandKind,raw:number):Radiance{
  const p=clamp(raw),s=p*p*(3-2*p),pulse=4*p*(1-p),[reflect,dispersion,scatter,exposure]=profiles[kind];
  return [reflect*(.72+.28*s),dispersion*(.45+.55*pulse),scatter*(.65+.35*pulse),exposure*(1-.10*pulse)];
}
/** 单帧共用的光学状态；跨世界以稳定相位混合，精确端点，无时间累积。 */
export function radianceState(kind:BrandKind,progress:number,target?:BrandKind,rawMix=0):Radiance{
  const a=state(kind,progress),t=target?clamp(rawMix):0;
  if(!target||t===0)return a;
  const b=state(target,1);
  return t===1?b:a.map((v,i)=>v+(b[i]-v)*t) as Radiance;
}
/** 与 GPU 同式的峰值肩部参考：保留色度比例，限制高亮能量；供确定性回归。 */
export function radianceShoulder(rgb:readonly number[],exposure:number,knee:number):number[]{
  const c=rgb.map(v=>Math.max(0,v)*exposure),peak=Math.max(...c);
  return c.map(v=>v/(knee+peak));
}
