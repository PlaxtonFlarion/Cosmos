/** 轻量叙事契约；不引入镜头、材质或粒子数据。 */
export const brandKinds = ['orbit','light','time','space','mind','connection'] as const;
export type BrandKind = typeof brandKinds[number];
export const brandShotStops = [0,.27,.66,1] as const;
/** 四幕字幕只在镜头之间切换，不在每个输入帧重排正文。 */
export function brandAct(progress: number) {
  const p = Number.isFinite(progress) ? Math.max(0,Math.min(1,progress)) : 0;
  for(let i=0;i<brandShotStops.length-1;i++){
    if(p<(brandShotStops[i]+brandShotStops[i+1])/2) return i;
  }
  return brandShotStops.length-1;
}

