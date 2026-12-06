import {sceneSlots,readSceneKeyframes,setSceneAttribute as set} from '../scene-bindings.ts';
import {interpolateConnection,connectionLightsFor,type ConnectionKeyframe} from '../connection-field.ts';

/** 只负责将原有纯模型映射到固定 SVG 节点。 */
export function bindConnectionScene(root:HTMLElement){
  const slots=sceneSlots(root,'connection-timeline-field',[["[data-connection-link]",7],["[data-connection-path]",14],["[data-connection-front]",7],["[data-connection-halo]",6]]);
  const track=readSceneKeyframes<ConnectionKeyframe>(root,'connection-timeline-field',4,f=>f?.stars?.length===6&&f.links?.length===7&&f.reaches?.length===7&&f.reaches.every(Number.isFinite)&&f.stars.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))&&f.links.every(l=>Number.isInteger(l.from)&&Number.isInteger(l.to)&&l.from>=0&&l.from<6&&l.to>=0&&l.to<6&&Number.isFinite(l.x)&&Number.isFinite(l.y)));
  if(!slots||!track)return;
  const [links,paths,fronts,halos]=slots;
  return (progress:number)=>{
    const f=interpolateConnection(track,progress);
    connectionLightsFor(track.frames[0],f).forEach((o,i)=>set(halos[i],'opacity',o));
    f.links.forEach((l,i)=>{set(links[i],'opacity',l.opacity);set(paths[2*i],'d',l.path);set(paths[2*i+1],'d',l.path);set(fronts[i],'cx',l.x);set(fronts[i],'cy',l.y)});
    return f.stage;
  };
}
