import {knowledgeChronologies,chronologyChange,chronologyFocus,type ChronologyKind} from './knowledge-continuum.ts';
import {spatialAnchors} from './knowledge-spatial.ts';

/** 导演轨道仅描述观察焦点与光学强调，不拥有执行时钟或历史状态。 */
export type CinematicPose=Readonly<{x:number;y:number;scale:number;light:number}>;
export type CinematicShot=Readonly<{frameId:string;pose:CinematicPose}>;

/** 复用空间锚点；多个证据同时出现时取其中心，并适当拉宽焦域。 */
export function cinematicTrack(kind:ChronologyKind):readonly CinematicShot[]{
  const frames=knowledgeChronologies[kind];
  const anchors=spatialAnchors(frames[0].projection.kind);
  return frames.map((frame,i)=>{
    const change=chronologyChange(frames[i-1],frame);
    const points=chronologyFocus(frame,change).map(key=>anchors[key]!);
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const x=(Math.min(...xs)+Math.max(...xs))/2;
    const y=(Math.min(...ys)+Math.max(...ys))/2;
    const span=Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));
    return {frameId:frame.id,pose:{x,y,scale:1+.08*(1-Math.min(1,span/192)),light:change.signals.length?.85:.55}};
  });
}

/** 相位采用原有事件单位：完成边界之前，只观察最近已完成的事实。
 * 连续镜头可以趋近下一焦域，但不得提前显示下一帧工程事实或信号。
 * 解析插值不依赖进入方向、时间积分、设备帧率或上次观察位置。
 */
export function cinematicSample(track:readonly CinematicShot[],raw:number){
  if(!track.length)throw new RangeError('电影轨道至少需要一个历史快照');
  const phase=Math.max(0,Math.min(track.length-1,Number.isFinite(raw)?raw:0));
  const index=Math.floor(phase),next=Math.min(index+1,track.length-1);
  const t=phase-index,w=t*t*(3-2*t);
  const a=track[index].pose,b=track[next].pose;
  const mix=(x:number,y:number)=>x+(y-x)*w;
  return {phase,index,frameId:track[index].frameId,pose:{
    x:mix(a.x,b.x),y:mix(a.y,b.y),scale:mix(a.scale,b.scale),light:mix(a.light,b.light),
  }};
}
