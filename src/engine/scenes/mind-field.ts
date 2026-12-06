import {sceneSlots,setSceneAttribute as set} from '../scene-bindings.ts';
import {mindFieldAt, mindOptics} from '../mind-field.ts';

/** 只负责将原有纯模型映射到固定 SVG 节点。 */
export function bindMindScene(root:HTMLElement){
  const slots=sceneSlots(root,'mind-timeline-field',[["[data-mind-channel=\"signals\"]",1],["[data-mind-channel=\"branches\"]",1],["[data-mind-channel=\"selected\"]",1],["[data-mind-channel=\"action\"]",1],["[data-mind-halo]",1],["[data-mind-gate]",1],["[data-mind-receiver]",1]]);
  if(!slots)return;
  const [[signals],[branches],[selected],[action],[halo],[gate],[receiver]]=slots;
  return (progress:number)=>{
    const f=mindFieldAt(progress),o=mindOptics(f);
    set(halo,'r',o.coreRadius);set(gate,'opacity',o.gateOpacity);set(receiver,'r',o.receiverRadius);
    set(signals,'opacity',f.signals);set(branches,'opacity',f.branches);set(selected,'opacity',f.selected);set(action,'opacity',f.action);
    return f.stage;
  };
}
