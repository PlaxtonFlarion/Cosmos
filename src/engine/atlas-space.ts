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
export function atlasFocus(point:SpacePoint):AtlasCamera {
  return {yaw:point[0]*-.11,pitch:point[1]*.13,x:point[0]*.16,y:point[1]*.16,zoom:1.08};
}
export function atlasFlight(from:AtlasCamera,to:AtlasCamera,progress:number):AtlasCamera {
  const t=clamp(Number.isFinite(progress)?progress:0,0,1);
  const u=t*t*(3-2*t);
  const mix=(a:number,b:number)=>a+(b-a)*u;
  return {yaw:mix(from.yaw,to.yaw),pitch:mix(from.pitch,to.pitch),x:mix(from.x,to.x),y:mix(from.y,to.y),zoom:mix(from.zoom,to.zoom)};
}
export function projectAtlas(point:SpacePoint,camera:AtlasCamera,width:number,height:number) {
  const [x,y,z]=point;
  const cy=Math.cos(camera.yaw),sy=Math.sin(camera.yaw),cp=Math.cos(camera.pitch),sp=Math.sin(camera.pitch);
  const rx=x*cy+z*sy,rz=-x*sy+z*cy;
  const ry=y*cp-rz*sp,depth=y*sp+rz*cp;
  const perspective=7/Math.max(2.8,7-depth);
  const scale=Math.min(width/5.8,height/3.6)*camera.zoom*perspective;
  return {x:width/2+(rx-camera.x)*scale,y:height/2-(ry-camera.y)*scale,depth,perspective};
}
