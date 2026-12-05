/** 观察姿态独立于叙事进度；以实际位移映射，不使用追赶插值。 */
export type InspectionView = { yaw:number; pitch:number; zoom:number };
export const initialInspection = ():InspectionView => ({yaw:0,pitch:0,zoom:1});
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
export function inspectRotate(view:InspectionView,dx:number,dy:number,size:number):InspectionView {
  if(![dx,dy,size].every(Number.isFinite)||size<=0) return view;
  const yaw=view.yaw+dx/size*Math.PI*2;
  return {...view,yaw:((yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI,
    pitch:clamp(view.pitch+dy/size*Math.PI,-1.15,1.15)};
}
export function inspectZoom(view:InspectionView,factor:number):InspectionView {
  if(!Number.isFinite(factor)||factor<=0)return view;
  return {...view,zoom:clamp(view.zoom*factor,.7,1.8)};
}
export function inspectDistance(a:{x:number;y:number},b:{x:number;y:number}) {
  return Math.hypot(a.x-b.x,a.y-b.y);
}
