import {brandShotStops,type BrandKind} from './brand-timeline.ts';
/** 三段电影时长（毫秒），以原四个镜头关键帧为界；不改变手动进度映射。 */
export const shotDurations={
  orbit:[1800,3300,2100],light:[1200,3100,2700],time:[2100,2600,2500],
  space:[2100,3500,2200],mind:[1900,3200,2600],connection:[1500,3500,2700],
} as const satisfies Record<BrandKind,readonly [number,number,number]>;
const clamp=(p:number)=>Math.max(0,Math.min(1,Number.isFinite(p)?p:0));
/** 关键帧前后减速，解析曲线仍严格单调；无全局时间积分依赖。 */
const ease=(t:number)=>t*t*(3-2*t);
export function directorPhase(kind:BrandKind,elapsed:number){
  const d=shotDurations[kind],ms=Math.max(0,Number.isFinite(elapsed)?elapsed:0);
  let start=0;
  for(let i=0;i<3;i++){
    if(ms<start+d[i])return brandShotStops[i]+(brandShotStops[i+1]-brandShotStops[i])*ease(clamp((ms-start)/d[i]));
    start+=d[i];
  }
  return 1;
}
/** 仅在开始/恢复时反解，避免从线性手动进度切到分镜时发生跳跃。 */
export function directorTime(kind:BrandKind,raw:number){
  const p=clamp(raw),d=shotDurations[kind];
  let start=0;
  for(let i=0;i<3;i++){
    if(p===brandShotStops[i])return start;
    if(p<brandShotStops[i+1]){
      const u=(p-brandShotStops[i])/(brandShotStops[i+1]-brandShotStops[i]);
      let lo=0,hi=1;
      for(let j=0;j<28;j++){const mid=(lo+hi)*.5;if(ease(mid)<u)lo=mid;else hi=mid;}
      return start+(lo+hi)*.5*d[i];
    }
    start+=d[i];
  }
  return start;
}
/** 单一所有者：只有当前导演场景可推进时钟，暂停不保留旧时间戳。 */
export function createVoyageDirector(){
  let owner:string|null=null,kind:BrandKind='orbit',elapsed=0,last:number|null=null;
  return {
    owns(id:string){return owner===id;},
    start(id:string,next:BrandKind,raw:number){
      const p=clamp(raw);owner=id;kind=next;elapsed=directorTime(kind,p===1?0:p);last=null;
      return p===1?0:p;
    },
    pause(id:string){if(owner!==id)return false;owner=null;last=null;return true;},
    tick(id:string,now:number){
      if(owner!==id||!Number.isFinite(now))return null;
      if(last!==null)elapsed+=Math.min(50,Math.max(0,now-last));
      last=now;
      const progress=directorPhase(kind,elapsed);
      if(progress===1){owner=null;last=null;}
      return progress;
    },
  };
}
