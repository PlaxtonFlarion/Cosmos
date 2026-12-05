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


/** URL 只接受有界整数千分相位；不保存自由观察、设备或实验运行状态。 */
export function readPhase(raw:string|null):number|undefined{
  if(raw===null||!/^\d{1,4}$/.test(raw))return;
  const value=Number(raw);
  if(value<=1000)return value/1000;
}
export function phaseToken(progress:number){
  return String(Math.round(Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0))*1000));
}
