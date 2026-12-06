import {sceneSlots,setSceneAttribute as set} from '../scene-bindings.ts';
import {connectionFieldAt, connectionLinks, connectionStars, connectionLights} from '../connection-field.ts';

/** 只负责将原有纯模型映射到固定 SVG 节点。 */
export function bindConnectionScene(root:HTMLElement){
  const slots=sceneSlots(root,'connection-timeline-field',[["[data-connection-link]",connectionLinks.length],["[data-connection-path]",connectionLinks.length*2],["[data-connection-front]",connectionLinks.length],["[data-connection-halo]",connectionStars.length]]);
  if(!slots)return;
  const [links,paths,fronts,halos]=slots;
  return (progress:number)=>{
    const f=connectionFieldAt(progress);
    connectionLights(f).forEach((o,i)=>set(halos[i],'opacity',o));
    f.links.forEach((l,i)=>{set(links[i],'opacity',l.opacity);set(paths[2*i],'d',l.path);set(paths[2*i+1],'d',l.path);set(fronts[i],'cx',l.x);set(fronts[i],'cy',l.y)});
    return f.stage;
  };
}
