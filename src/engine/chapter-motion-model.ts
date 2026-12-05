/** 直接映射可见位置和指针；没有时间积分、追赶插值或累积误差。 */
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,Number.isFinite(n)?n:0));
export function motionPose(top:number,height:number,viewport:number,x=0,y=0){
  const travel=clamp((viewport*.52-top-height*.5)/Math.max(1,viewport*.62),-1,1);
  const focus=1-Math.abs(travel);
  return {travel,phase:.28+.62*focus,x:clamp(x,-1,1),y:clamp(y,-1,1),scale:.91+.09*focus};
}
