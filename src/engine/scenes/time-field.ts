import {sceneSlots,setSceneAttribute as set} from '../scene-bindings.ts';
import {timeFieldAt, timeTrail} from '../time-field.ts';

/** 只负责将原有纯模型映射到固定 SVG 节点。 */
export function bindTimeScene(root:HTMLElement){
  const slots=sceneSlots(root,'time-timeline-field',[["[data-time-slice]",6],["[data-time-trace]",1],["[data-time-cursor]",1],["[data-time-trail]",1]]);
  if(!slots)return;
  const [slices,[trace],[cursor],[trail]]=slots;
  return (progress:number)=>{
    const f=timeFieldAt(progress),o=timeTrail(f);
    set(trail,'d',o.path);set(trail,'opacity',o.opacity);
    f.slices.forEach((s,i)=>set(slices[i],'opacity',s.opacity));
    set(trace,'opacity',f.trace);set(cursor,'transform',`translate(${f.cursor.x.toFixed(3)} ${f.cursor.y.toFixed(3)})`);
    return f.stage;
  };
}
