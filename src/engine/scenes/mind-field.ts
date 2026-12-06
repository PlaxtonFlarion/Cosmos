import {sceneSlots,readSceneKeyframes,setSceneAttribute as set} from '../scene-bindings.ts';
import {interpolateMind,mindOptics,type MindKeyframe} from '../mind-field.ts';

/** 只负责将原有纯模型映射到固定 SVG 节点。 */
export function bindMindScene(root:HTMLElement){
  const slots=sceneSlots(root,'mind-timeline-field',[["[data-mind-channel=\"signals\"]",1],["[data-mind-channel=\"branches\"]",1],["[data-mind-channel=\"selected\"]",1],["[data-mind-channel=\"action\"]",1],["[data-mind-halo]",1],["[data-mind-gate]",1],["[data-mind-receiver]",1]]);
  const track=readSceneKeyframes<MindKeyframe>(root,'mind-timeline-field',4,f=>!!f&&[f.signals,f.branches,f.selected,f.action].every(Number.isFinite));
  if(!slots||!track)return;
  const [[signals],[branches],[selected],[action],[halo],[gate],[receiver]]=slots;
  return (progress:number)=>{
    const f=interpolateMind(track,progress),o=mindOptics(f);
    set(halo,'r',o.coreRadius);set(gate,'opacity',o.gateOpacity);set(receiver,'r',o.receiverRadius);
    set(signals,'opacity',f.signals);set(branches,'opacity',f.branches);set(selected,'opacity',f.selected);set(action,'opacity',f.action);
    return f.stage;
  };
}
