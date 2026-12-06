import {sceneSlots,readSceneKeyframes,setSceneAttribute as set} from '../scene-bindings.ts';
import {interpolateTime,timeTrailFor,type TimeKeyframe} from '../time-field.ts';

/** 只负责将原有纯模型映射到固定 SVG 节点。 */
export function bindTimeScene(root:HTMLElement){
  const slots=sceneSlots(root,'time-timeline-field',[["[data-time-slice]",6],["[data-time-trace]",1],["[data-time-cursor]",1],["[data-time-trail]",1]]);
  const track=readSceneKeyframes<TimeKeyframe>(root,'time-timeline-field',4,f=>f?.points?.length===6&&f.slices?.length===6&&Number.isFinite(f.cursor)&&f.cursor>=0&&f.cursor<=5&&Number.isFinite(f.trace)&&f.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))&&f.slices.every(Number.isFinite));
  if(!slots||!track)return;
  const [slices,[trace],[cursor],[trail]]=slots;
  return (progress:number)=>{
    const f=interpolateTime(track,progress),o=timeTrailFor(track.frames[0].points,f);
    set(trail,'d',o.path);set(trail,'opacity',o.opacity);
    f.slices.forEach((s,i)=>set(slices[i],'opacity',s.opacity));
    set(trace,'opacity',f.trace);set(cursor,'transform',`translate(${f.cursor.x.toFixed(3)} ${f.cursor.y.toFixed(3)})`);
    return f.stage;
  };
}
