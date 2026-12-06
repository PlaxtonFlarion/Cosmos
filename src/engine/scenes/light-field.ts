import {sceneSlots,readSceneKeyframes,setSceneAttribute as set} from '../scene-bindings.ts';
import {interpolateLight, lightOptics,type LightKeyframe} from '../narrative-keyframes.ts';

/** 只负责将原有纯模型映射到固定 SVG 节点。 */
export function bindLightScene(root:HTMLElement){
  const slots=sceneSlots(root,'light-timeline-field',[["[data-beam]",1],["[data-wavefront]",5],["[data-detector]",1],["[data-envelope]",1],["[data-receiver-glow]",1]]);
  const track=readSceneKeyframes<LightKeyframe>(root,'light-timeline-field',4,frame=>Array.isArray(frame?.wavefronts)&&frame.wavefronts.length<=5);
  if(!slots||!track)return;
  const [[beam],waves,[detector],[envelope],[glow]]=slots;
  return (progress:number)=>{
    const f=interpolateLight(track,progress),o=lightOptics(f);
    set(envelope,'d',o.envelopePath);set(envelope,'opacity',o.envelopeOpacity);set(glow,'r',o.receiverRadius);
    set(beam,'d',`M48 120 L${f.beamEnd.toFixed(3)} 120`);set(beam,'opacity',f.energy);
    f.wavefronts.forEach((w,i)=>{set(waves[i],'cx',w.x);set(waves[i],'ry',w.radius);set(waves[i],'opacity',w.opacity)});
    set(detector,'opacity',f.detectorOpacity);
    return f.stage;
  };
}
