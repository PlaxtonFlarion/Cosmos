import type {BrandKind} from './brand-timeline.ts';
import {dimensionField} from './dimension-field.ts';

type LensVector=[number,number,number,number];
// 远域焦移、近域焦移、焦域宽度、场域空间伸展。保留各章独立镜头特征。
const profiles={
  orbit:[1.24,.58,.92,.13],light:[.94,.78,.76,.10],time:[1.36,.54,1.12,.08],
  space:[1.18,.66,1.04,.15],mind:[.88,.84,.82,.11],connection:[1.32,.62,1.18,.12],
} as const satisfies Record<BrandKind,readonly [number,number,number,number]>;
const clamp=(v:number,lo:number,hi:number,fallback=lo)=>Math.max(lo,Math.min(hi,Number.isFinite(v)?v:fallback));
/** 焦点使用相机空间距离，远中近共用同一可逆尺度模型。
 * 返回环境焦平面、逆焦域宽度、平面伸展和纵深平移；不移动主雕塑或改变叙事相位。
 */
export function dimensionLens(kind:BrandKind,progress:number,zoom:number,distance:number,focus:number,target?:BrandKind,rawMix=0):LensVector{
  const {weights:[far,mid,near,z]}=dimensionField(kind,progress,zoom,target,rawMix);
  const mix=target?clamp(rawMix,0,1):0,a=profiles[kind],b=target?profiles[target]:a;
  const [back,front,width,span]=a.map((v,i)=>mix===1?b[i]:v+(b[i]-v)*mix);
  const d=clamp(distance,.5,120,6),f=clamp(focus,.5,120,d);
  const scale=clamp(d/6,.65,2.0);
  const plane=clamp(f+(far*back-near*front)*scale,.5,123);
  const band=width*(1.22*far+1.0*mid+.76*near)*scale/Math.sqrt(z);
  return [plane,1/band,1+span*(far-.45*near),.28*near-.24*far];
}
