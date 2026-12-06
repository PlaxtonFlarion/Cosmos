import {sceneSlots,readSceneKeyframes,setSceneAttribute as set} from '../scene-bindings.ts';
import {spaceEdges, interpolateSpace, spaceSurface,type SpaceKeyframe} from '../narrative-keyframes.ts';

/** 只负责将原有纯模型映射到固定 SVG 节点。 */
export function bindSpaceScene(root:HTMLElement){
  const slots=sceneSlots(root,'space-timeline-field',[["[data-space-node]",20],["[data-space-edge]",spaceEdges.length],["[data-space-weave]",1],["[data-space-surface]",1],["[data-space-face]",2]]);
  const track=readSceneKeyframes<SpaceKeyframe>(root,'space-timeline-field',4,frame=>frame?.nodes?.length===20);
  if(!slots||!track)return;
  const [nodes,edges,[weave],[surface],faces]=slots;
  return (progress:number)=>{
    const f=interpolateSpace(track,progress),o=spaceSurface(f);
    set(surface,'opacity',o.opacity);o.paths.forEach((p,i)=>set(faces[i],'d',p));
    f.nodes.forEach((n,i)=>{set(nodes[i],'cx',n.x);set(nodes[i],'cy',n.y)});
    spaceEdges.forEach((e,i)=>{const a=f.nodes[e.from],b=f.nodes[e.to];set(edges[i],'x1',a.x);set(edges[i],'y1',a.y);set(edges[i],'x2',b.x);set(edges[i],'y2',b.y)});
    set(weave,'opacity',f.weave);
    return f.stage;
  };
}
