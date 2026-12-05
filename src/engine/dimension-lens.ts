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
  return dimensionLensFromField(kind,dimensionField(kind,progress,zoom,target,rawMix).weights,distance,focus,target,rawMix);
}
/** 渲染入口复用已经计算的尺度权重，不重复执行焦域求值。 */
export function dimensionLensFromField(kind:BrandKind,[far,mid,near,z]:readonly number[],distance:number,focus:number,target?:BrandKind,rawMix=0):LensVector{
  const mix=target?clamp(rawMix,0,1):0,a=profiles[kind],b=target?profiles[target]:a;
  const [back,front,width,span]=a.map((v,i)=>mix===1?b[i]:v+(b[i]-v)*mix);
  const d=clamp(distance,.5,120,6),f=clamp(focus,.5,120,d);
  const scale=clamp(d/6,.65,2.0);
  const plane=clamp(f+(far*back-near*front)*scale,.5,123);
  const band=width*(1.22*far+1.0*mid+.76*near)*scale/Math.sqrt(z);
  return [plane,1/band,1+span*(far-.45*near),.28*near-.24*far];
}

type Optics={fov:number;distance:number;focus:number;filmOffset:number};
/** 在投影尺度空间混合镜头：tan(FOV/2) 与距离的对数插值，
 * 使中心平面的投影倍率在两端之间单调连续，避免焦距与距离线性混合造成额外呼吸。
 * 输入为 brandOptics 的正值；不修改实际世界坐标。
 */
export function blendDimensionOptics(a:Optics,b:Optics,raw:number):Optics{
  const t=clamp(raw,0,1);
  if(t===0)return {...a};if(t===1)return {...b};
  const geometric=(x:number,y:number)=>x*Math.exp(Math.log(y/x)*t);
  const distance=geometric(a.distance,b.distance);
  const tangent=geometric(Math.tan(a.fov*Math.PI/360),Math.tan(b.fov*Math.PI/360));
  // 相对中心平面的焦移按比例混合，避免切换长短焦时独立焦点脱离主体。
  const focus=distance*((1-t)*a.focus/a.distance+t*b.focus/b.distance);
  return {fov:Math.atan(tangent)*360/Math.PI,distance,focus,filmOffset:a.filmOffset+(b.filmOffset-a.filmOffset)*t};
}
