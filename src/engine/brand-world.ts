import type {BrandKind} from './brand-timeline.ts';
export {brandAct} from './brand-timeline.ts';

type World = Readonly<{ mode: number; accent: string; key: readonly [number,number,number]; roughness: number; brush: number; film: number; cinema: readonly [number,number,number,number] }>;
/** 每章的冷暖光谱、主光方向及表面反射特征独立；不依赖外部 HDR 贴图。 */
export const brandWorlds = {
  orbit: {mode:0,accent:'#8198f5',key:[-.8,.42,.9],roughness:.20,brush:.68,film:.12,cinema:[1.16,.28,.52,.64]},
  light: {mode:1,accent:'#f3a66c',key:[-.35,.8,.9],roughness:.08,brush:.08,film:1,cinema:[1.31,.22,.88,.72]},
  time: {mode:2,accent:'#7285ed',key:[.7,.55,1],roughness:.14,brush:.25,film:.62,cinema:[1.10,.16,.56,.92]},
  space: {mode:3,accent:'#53cfb0',key:[-.65,.72,.58],roughness:.36,brush:.93,film:.28,cinema:[1.08,.34,.38,.48]},
  mind: {mode:4,accent:'#ac83f6',key:[.05,.96,.7],roughness:.31,brush:.16,film:.75,cinema:[1.22,.31,.68,.78]},
  connection: {mode:5,accent:'#79bde9',key:[.85,.25,.9],roughness:.17,brush:.42,film:.35,cinema:[1.15,.40,.73,.58]},
} as const satisfies Record<BrandKind,World>;

/** 曝光、雾化、光晕与离焦幅度：同一进度完全可逆，不依赖时间累计。 */
export function cinemaLight(kind:BrandKind,raw:number):[number,number,number,number] {
  const p=Number.isFinite(raw)?Math.max(0,Math.min(1,raw)):0;
  const [exposure,haze,halo,defocus]=brandWorlds[kind].cinema;
  const gather=p*p*(3-2*p);
  const peak=4*p*(1-p);
  return [exposure*(.78+.22*gather),haze*(1-.42*gather),halo*(.55+.45*peak),defocus];
}

/** 三层空间的艺术深度（世界单位）及散射强度。不是天文距离或体积光线追踪。 */
const depthProfiles={
  orbit:[2.5,1.35,.76],light:[2.0,1.55,.92],time:[3.0,.95,.48],
  space:[3.4,1.65,.68],mind:[2.2,1.25,.83],connection:[3.2,1.45,.72],
} as const satisfies Record<BrandKind,readonly [number,number,number]>;
export function cinemaDepth(kind:BrandKind,progress:number,cameraDistance:number):[number,number,number,number]{
  const p=Number.isFinite(progress)?Math.max(0,Math.min(1,progress)):0;
  const d=Number.isFinite(cameraDistance)?Math.max(3,Math.min(120,cameraDistance)):5.8;
  const [far,near,scatter]=depthProfiles[kind];
  const pulse=4*p*(1-p);
  // 逆投影到各自深度平面：远层纹理在屏幕上更密，近层更疏。
  // 中景主光场不变；只在现有远近层上应用独立坐标和视差。
  return [1+far/d,1-near/d,scatter*(.55+.45*pulse),.65+.35*pulse];
}

/** 纹理尺度、方向、强度与结晶变化；无纹理采样的微表面艺术模型。 */
const surfaces={
  orbit:[18,.28,.64,.28],light:[11,-.52,.38,.88],time:[23,1.08,.70,.46],
  space:[17,-.76,.86,.36],mind:[13,.58,.55,.74],connection:[15,-.22,.67,.58],
} as const satisfies Record<BrandKind,readonly [number,number,number,number]>;
export function surfaceLight(kind:BrandKind,raw:number):[number,number,number,number]{
  const p=Number.isFinite(raw)?Math.max(0,Math.min(1,raw)):0;
  const [frequency,angle,amount,film]=surfaces[kind];
  const settle=p*p*(3-2*p);
  return [frequency,angle,amount*(.48+.52*settle),film*4*p*(1-p)];
}

export type LightRig=[number,number,number,number];
const rigMotion={
  orbit:[-.65,.20,.25],light:[.78,-.18,.42],time:[-.52,.33,.24],
  space:[.60,.24,.36],mind:[-.40,-.34,.44],connection:[.48,.18,.32],
} as const satisfies Record<BrandKind,readonly [number,number,number]>;
const unitRig=(x:number,y:number,z:number,fill:number):LightRig=>{
  const length=Math.hypot(x,y,z)||1;
  return [x/length,y/length,z/length,fill];
};
/** 主光在观察空间内连续偏转，补光随聚合过程收敛。端点保留既有品牌方向。 */
export function cinemaRig(kind:BrandKind,raw:number):LightRig{
  const p=Number.isFinite(raw)?Math.max(0,Math.min(1,raw)):0;
  const [x,y,z]=brandWorlds[kind].key,[yaw,pitch,fill]=rigMotion[kind];
  const envelope=4*p*(1-p),a=yaw*envelope,c=Math.cos(a),s=Math.sin(a);
  return unitRig(x*c+z*s,y+pitch*envelope,z*c-x*s,fill*(.68+.32*envelope));
}
/** 融合双方共用一个主光方向，归一化混合避免反射能量随插值长度波动。 */
export function blendRig(a:LightRig,b:LightRig,raw:number):LightRig{
  const p=Number.isFinite(raw)?Math.max(0,Math.min(1,raw)):0;
  if(p===0)return [...a];if(p===1)return [...b];
  return unitRig(a[0]+(b[0]-a[0])*p,a[1]+(b[1]-a[1])*p,a[2]+(b[2]-a[2])*p,a[3]+(b[3]-a[3])*p);
}
