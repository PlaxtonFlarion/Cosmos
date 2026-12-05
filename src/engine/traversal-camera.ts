import type {BrandKind} from './brand-timeline.ts';
type Vector3=[number,number,number];
type Flight=[number,number,number,number];
type Optics={fov:number;distance:number;focus:number;filmOffset:number};
const clamp=(v:number)=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
// 横向航行、垂直航行、镜头侧倾、匹配推拉。全部为非物理艺术空间单位。
const routes={
  orbit:[-.34,.14,.065,.10],light:[.26,-.18,-.08,.14],time:[-.29,-.10,.05,.09],
  space:[.31,.20,-.065,.15],mind:[-.22,.18,.085,.12],connection:[.20,-.12,-.045,.11],
} as const satisfies Record<BrandKind,readonly [number,number,number,number]>;
const cuts={
  orbit:[.40,.19,-.075,.20],light:[-.32,.23,.08,.17],time:[.37,-.17,-.085,.19],
  space:[-.41,-.21,.07,.21],mind:[.28,.18,-.055,.18],connection:[.22,.10,.05,.16],
} as const satisfies Record<BrandKind,readonly [number,number,number,number]>;
/** 绝对相位求值，无历史累积；端点及速度归零。自由观察优先于导演。 */
export function traversalFlight(kind:BrandKind,raw:number,target?:BrandKind,inspection=false):Flight{
  const p=clamp(raw);
  if(inspection||p===0||p===1)return [0,0,0,0];
  const [x,y,bank,travel]=(target?cuts:routes)[kind];
  const envelope=Math.sin(Math.PI*p)**2;
  const bend=Math.sin(Math.PI*2*p);
  return [x*envelope*(1+.24*bend),y*envelope*(1-.32*bend),bank*envelope*(.72+.28*bend),travel*envelope];
}
/** 在真实球面空间移动相机、建立正交上方向，并保持中心平面投影倍率。
 * 与既有自由观察旋转互斥，中心焦平面比例连续，端点严格沿用原镜头。
 */
export function traversalCamera(base:Optics,flight:Flight){
  const [yaw,pitch,roll,travel]=flight;
  if(yaw===0&&pitch===0&&roll===0&&travel===0)return {eye:[0,0,base.distance] as Vector3,up:[0,1,0] as Vector3,optics:{...base},flight};
  const factor=1-travel;
  const distance=base.distance*factor;
  const fov=travel===0?base.fov:Math.atan(Math.tan(base.fov*Math.PI/360)/factor)*360/Math.PI;
  const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch),sr=Math.sin(roll),cr=Math.cos(roll);
  const eye:Vector3=[distance*sy*cp,distance*sp,distance*cy*cp];
  const up:Vector3=[-sy*sp*cr+cy*sr,cp*cr,-cy*sp*cr-sy*sr];
  return {eye,up,optics:{...base,distance,fov,focus:base.focus*factor},flight};
}
