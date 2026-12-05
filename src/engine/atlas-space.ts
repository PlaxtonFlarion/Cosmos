/** 艺术星图坐标：阅读旅程，不代表天文尺度或产品依赖。 */
export type SpacePoint=readonly [number,number,number];
export type AtlasCamera={yaw:number;pitch:number;x:number;y:number;zoom:number};
export const sectorDepth=[-.45,.65,-.2,.48,-.63,.25] as const;
export const atlasHome=():AtlasCamera=>({yaw:0,pitch:0,x:0,y:0,zoom:1});
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
export function atlasPoint(x:number,y:number,index:number):SpacePoint {
  return [(x-50)*.0625,(50-y)*.043,sectorDepth[index]??0];
}
export function atlasTurn(camera:AtlasCamera,dx:number,dy:number,size:number):AtlasCamera {
  if(![dx,dy,size].every(Number.isFinite)||size<=0)return camera;
  return {...camera,yaw:clamp(camera.yaw+dx/size*1.3,-.48,.48),pitch:clamp(camera.pitch+dy/size*1.1,-.34,.34)};
}
/** 观察范围适配星图，保留航线及星域坐标，不修改叙事相位。 */
export function atlasZoom(camera:AtlasCamera,factor:number):AtlasCamera{
  if(!Number.isFinite(factor)||factor<=0)return camera;
  return {...camera,zoom:clamp(camera.zoom*factor,.8,1.25)};
}
export function atlasFocus(point:SpacePoint):AtlasCamera {
  return {yaw:point[0]*-.11,pitch:point[1]*.13,x:point[0]*.16,y:point[1]*.16,zoom:1.08};
}
export function atlasFlight(from:AtlasCamera,to:AtlasCamera,progress:number):AtlasCamera {
  const t=clamp(Number.isFinite(progress)?progress:0,0,1);
  const u=t*t*(3-2*t);
  const mix=(a:number,b:number)=>a+(b-a)*u;
  return {yaw:mix(from.yaw,to.yaw),pitch:mix(from.pitch,to.pitch),x:mix(from.x,to.x),y:mix(from.y,to.y),zoom:mix(from.zoom,to.zoom)};
}
/** 同一帧的相机三角函数与画幅缩放只求值一次。 */
export function atlasProjector(camera:AtlasCamera,width:number,height:number){
  const cy=Math.cos(camera.yaw),sy=Math.sin(camera.yaw),cp=Math.cos(camera.pitch),sp=Math.sin(camera.pitch);
  const base=Math.min(width/5.8,height/3.6)*camera.zoom,cx=width/2,cy0=height/2,ox=camera.x,oy=camera.y;
  return ([x,y,z]:SpacePoint)=>{
    const rx=x*cy+z*sy,rz=-x*sy+z*cy;
    const ry=y*cp-rz*sp,depth=y*sp+rz*cp;
    const perspective=7/Math.max(2.8,7-depth);
    const scale=base*perspective;
    return {x:cx+(rx-ox)*scale,y:cy0-(ry-oy)*scale,depth,perspective};
  };
}
export function projectAtlas(point:SpacePoint,camera:AtlasCamera,width:number,height:number){return atlasProjector(camera,width,height)(point);}

/** 五条三维航线共享端点和切向；首尾使用单边切线，路径不闭合。 */
export function atlasRoutePoint(points:readonly SpacePoint[],leg:number,raw:number):SpacePoint{
  const i=Math.max(0,Math.min(points.length-2,Number.isFinite(leg)?Math.floor(leg):0));
  const a=points[i],b=points[i+1],prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+2)];
  const t=clamp(Number.isFinite(raw)?raw:0,0,1);
  if(t===0)return a;if(t===1)return b;
  const t2=t*t,t3=t2*t;
  const coordinate=(k:number)=>(2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*(b[k]-prev[k])*.5+(-2*t3+3*t2)*b[k]+(t3-t2)*(next[k]-a[k])*.5;
  return [coordinate(0),coordinate(1),coordinate(2)];
}
export function routeProgress(raw:number){
  const t=clamp(Number.isFinite(raw)?raw:0,0,1);
  return t*t*(3-2*t);
}
/** 直接从当前相机接管，航线曲率叠加到基础镜头插值；两端精确衔接。 */
export function atlasRouteFlight(points:readonly SpacePoint[],leg:number,from:AtlasCamera,raw:number):AtlasCamera{
  const p=routeProgress(raw),target=atlasFocus(points[leg+1]);
  if(p===0)return from;if(p===1)return target;
  const base=atlasFlight(from,target,raw),a=atlasFocus(points[leg]),curve=atlasFocus(atlasRoutePoint(points,leg,p));
  const delta=(key:'yaw'|'pitch'|'x'|'y')=>curve[key]-(a[key]+(target[key]-a[key])*p);
  return {yaw:clamp(base.yaw+delta('yaw'),-.48,.48),pitch:clamp(base.pitch+delta('pitch'),-.34,.34),
    x:base.x+delta('x'),y:base.y+delta('y'),zoom:base.zoom-.12*Math.sin(Math.PI*p)**2};
}
