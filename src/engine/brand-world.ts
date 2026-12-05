import { brandShotStops, type BrandKind } from './brand-choreography.ts';

type World = Readonly<{ mode: number; accent: string; key: readonly [number,number,number]; roughness: number; brush: number; film: number }>;
/** 每章的冷暖光谱、主光方向及表面反射特征独立；不依赖外部 HDR 贴图。 */
export const brandWorlds = {
  orbit: {mode:0,accent:'#8198f5',key:[-.8,.42,.9],roughness:.20,brush:.68,film:.12},
  light: {mode:1,accent:'#f3a66c',key:[-.35,.8,.9],roughness:.08,brush:.08,film:1},
  time: {mode:2,accent:'#7285ed',key:[.7,.55,1],roughness:.14,brush:.25,film:.62},
  space: {mode:3,accent:'#53cfb0',key:[-.65,.72,.58],roughness:.36,brush:.93,film:.28},
  mind: {mode:4,accent:'#ac83f6',key:[.05,.96,.7],roughness:.31,brush:.16,film:.75},
  connection: {mode:5,accent:'#79bde9',key:[.85,.25,.9],roughness:.17,brush:.42,film:.35},
} as const satisfies Record<BrandKind,World>;

/** 四幕字幕只在镜头之间切换，不在每个输入帧重排正文。 */
export function brandAct(progress: number) {
  const p = Number.isFinite(progress) ? Math.max(0,Math.min(1,progress)) : 0;
  for(let i=0;i<brandShotStops.length-1;i++){
    if(p<(brandShotStops[i]+brandShotStops[i+1])/2) return i;
  }
  return brandShotStops.length-1;
}
