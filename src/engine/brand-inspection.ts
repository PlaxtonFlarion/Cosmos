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

/** 松手惯性只属于观察视角，不影响叙事进度；使用解析衰减而非逐帧积累。 */
export const glideDuration=180;
export type InspectionGlide=Readonly<{view:InspectionView;start:number;dx:number;dy:number;size:number}>;
export function inspectionGlide(view:InspectionView,dx:number,dy:number,dt:number,age:number,size:number,start:number):InspectionGlide|null{
  if(![dx,dy,dt,age,size,start].every(Number.isFinite)||dt<4||dt>80||age<0||age>80||size<=0)return null;
  const vx=dx/dt,vy=dy/dt,speed=Math.hypot(vx,vy);
  if(speed<.08)return null;
  const limit=Math.min(1,1.4/speed);
  return {view,start,dx:vx*limit*glideDuration/3,dy:vy*limit*glideDuration/3,size};
}
export function glideFrame(glide:InspectionGlide,now:number){
  const p=clamp(Number.isFinite(now)?(now-glide.start)/glideDuration:0,0,1);
  const t=1-(1-p)**3;
  return {view:inspectRotate(glide.view,glide.dx*t,glide.dy*t,glide.size),active:p<1};
}
