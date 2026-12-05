import { brandShotStops, type BrandKind } from './brand-choreography.ts';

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

/** 四幕字幕只在镜头之间切换，不在每个输入帧重排正文。 */
export function brandAct(progress: number) {
  const p = Number.isFinite(progress) ? Math.max(0,Math.min(1,progress)) : 0;
  for(let i=0;i<brandShotStops.length-1;i++){
    if(p<(brandShotStops[i]+brandShotStops[i+1])/2) return i;
  }
  return brandShotStops.length-1;
}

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
