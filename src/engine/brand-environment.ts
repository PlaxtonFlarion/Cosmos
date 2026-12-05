import { Mesh, PlaneGeometry, ShaderMaterial, Color, Vector2 } from 'three';
import { brandWorlds } from './brand-world';
import { worldVertex, worldFragment } from './shaders/brand-world';
import type { BrandFrame } from './brand-stage';

/** 背景在实体之前绘制，不写深度；一张网格供六章复用。 */
export function createBrandEnvironment() {
  const geometry=new PlaneGeometry(2,2);
  const material=new ShaderMaterial({
    vertexShader:worldVertex,fragmentShader:worldFragment,
    depthTest:false,depthWrite:false,toneMapped:false,
    uniforms:{
      uMode:{value:0},uProgress:{value:0},uAspect:{value:1},
      uLook:{value:new Vector2()},uTint:{value:new Color()},uAccent:{value:new Color()},
    },
  });
  const root=new Mesh(geometry,material);
  root.frustumCulled=false;
  root.renderOrder=-100;
  let key='';
  return {
    root,
    pose(frame:BrandFrame,aspect:number){
      const u=material.uniforms;
      const next=frame.kind+':'+frame.color;
      if(next!==key){
        const profile=brandWorlds[frame.kind];
        u.uMode.value=profile.mode;
        u.uTint.value.set(frame.color);
        u.uAccent.value.set(profile.accent);
        key=next;
      }
      u.uAspect.value=aspect;
      u.uProgress.value=frame.progress;
      u.uLook.value.set(frame.x,frame.y);
    },
    dispose(){geometry.dispose();material.dispose();},
  };
}
