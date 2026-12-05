import {motionGlide,motionFrame,pointerDistance,type MotionGlide} from './gesture-motion.ts';
export {glideDuration} from './gesture-motion.ts';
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
export const inspectDistance=pointerDistance;
/** 保留纯观察模型契约，复用共享解析惯性。 */
export type InspectionGlide=MotionGlide&Readonly<{view:InspectionView}>;
export function inspectionGlide(view:InspectionView,dx:number,dy:number,dt:number,age:number,size:number,start:number):InspectionGlide|null{
  const glide=motionGlide(dx,dy,dt,age,size,start);return glide?{view,...glide}:null;
}
export function glideFrame(glide:InspectionGlide,now:number){
  const f=motionFrame(glide,now);
  return {view:inspectRotate(glide.view,f.dx,f.dy,glide.size),active:f.active};
}
