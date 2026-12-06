import {bindSceneTrack,setScenePoint,setSceneAttribute as set} from '../scene-bindings.ts';
import {spaceEdges, interpolateSpace, spaceSurface,type SpaceKeyframe} from '../narrative-keyframes.ts';

/** 只负责将原有纯模型映射到固定 SVG 节点。 */
export function bindSpaceScene(root:HTMLElement){
  const binding=bindSceneTrack<SpaceKeyframe>(root,'space-timeline-field',[["[data-space-node]",20],["[data-space-edge]",spaceEdges.length],["[data-space-weave]",1],["[data-space-surface]",1],["[data-space-face]",2]],4,frame=>frame?.nodes?.length===20);
  if(!binding)return;
  const {slots,track}=binding;
  const [nodes,edges,[weave],[surface],faces]=slots;
  return (progress:number)=>{
    const f=interpolateSpace(track,progress),o=spaceSurface(f);
    set(surface,'opacity',o.opacity);o.paths.forEach((p,i)=>set(faces[i],'d',p));
    f.nodes.forEach((n,i)=>{setScenePoint(nodes[i],n)});
    spaceEdges.forEach((e,i)=>{const a=f.nodes[e.from],b=f.nodes[e.to];setScenePoint(edges[i],a,'x1','y1');setScenePoint(edges[i],b,'x2','y2')});
    set(weave,'opacity',f.weave);
    return f.stage;
  };
}
