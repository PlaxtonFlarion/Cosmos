import {sceneSlots,readSceneKeyframes,setSceneAttribute as set} from '../scene-bindings.ts';
import {interpolateGravity,gravityDiskTransform,type GravityKeyframe} from '../narrative-keyframes.ts';

/** 只负责将原有纯模型映射到固定 SVG 节点。 */
export function bindGravityScene(root:HTMLElement){
  const slots=sceneSlots(root,'timeline-field',[["[data-orbits]",1],["[data-orbits] ellipse",4],["[data-particles] circle",72],["[data-halo]",1],["[data-disk]",1],["[data-core]",1]]);
  const track=readSceneKeyframes<GravityKeyframe>(root,'timeline-field',5,frame=>Array.isArray(frame?.particles)&&frame.particles.length===72&&Array.isArray(frame.orbits)&&frame.orbits.length<=4);
  if(!slots||!track)return;
  const [[orbitGroup],orbits,particles,[halo],[disk],[core]]=slots;
  return (progress:number)=>{
    const f=interpolateGravity(track,progress);
    set(orbitGroup,'transform',`rotate(${f.tiltDegrees.toFixed(3)} 240 120)`);
    f.orbits.forEach((o,i)=>{set(orbits[i],'rx',o.rx);set(orbits[i],'ry',o.ry);set(orbits[i],'opacity',o.opacity)});
    f.particles.forEach((p,i)=>{set(particles[i],'cx',p.x);set(particles[i],'cy',p.y)});
    set(disk,'transform',gravityDiskTransform(f));set(disk,'opacity',f.diskOpacity);
    set(halo,'r',f.haloRadius);set(halo,'opacity',f.aura);set(core,'r',f.core);
    return f.stage;
  };
}
