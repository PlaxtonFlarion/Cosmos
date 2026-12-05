import { Mesh, PlaneGeometry, ShaderMaterial, Color, Vector2, Vector4, Group, Points, BufferGeometry, Float32BufferAttribute, AdditiveBlending } from 'three';
import { brandWorlds, cinemaLight, cinemaDepth } from './brand-world';
import { worldVertex, worldFragment, cinemaDustVertex, cinemaDustFragment } from './shaders/brand-world';
import type { BrandFrame } from './brand-stage';

/** 背景在实体之前绘制，不写深度；一张网格供六章复用。 */
export function createBrandEnvironment() {
  const geometry=new PlaneGeometry(2,2);
  const material=new ShaderMaterial({
    vertexShader:worldVertex,fragmentShader:worldFragment,
    depthTest:false,depthWrite:false,toneMapped:false,
    uniforms:{
      uMode:{value:0},uProgress:{value:0},uAspect:{value:1},
      uLook:{value:new Vector2()},uDepth:{value:new Vector4()},uTint:{value:new Color()},uAccent:{value:new Color()},uCinema:{value:new Vector4()},
    },
  });
  const root=new Group();
  const sky=new Mesh(geometry,material);
  sky.frustumCulled=false;
  sky.renderOrder=-100;
  root.add(sky);
  // 固定三维槽位：深浅交错，避开中心主体，真实深度测试；无纹理或额外帧循环。
  const positions:number[]=[],lights:number[]=[];
  for(let i=0;i<56;i++){
    const a=i*2.399963229728653,r=1.15+((i*17)%31)/30*1.65;
    positions.push(Math.cos(a)*r,Math.sin(a)*r*.68,((i*13)%29)/28*3.4-1.7);
    lights.push(.25+.75*((i*19)%37)/36);
  }
  const dustGeometry=new BufferGeometry();
  dustGeometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  dustGeometry.setAttribute('aLight',new Float32BufferAttribute(lights,1));
  const dustMaterial=new ShaderMaterial({vertexShader:cinemaDustVertex,fragmentShader:cinemaDustFragment,transparent:true,depthTest:true,depthWrite:false,blending:AdditiveBlending,
    uniforms:{uRatio:{value:1},uFocus:{value:5.8},uDistance:{value:5.8},uCinema:material.uniforms.uCinema,uTint:material.uniforms.uTint}});
  const dust=new Points(dustGeometry,dustMaterial);dust.frustumCulled=false;root.add(dust);
  let key='';
  return {
    root,
    pose(frame:BrandFrame,aspect:number,distance:number,focus:number,ratio:number){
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
      u.uCinema.value.set(...cinemaLight(frame.kind,frame.progress));
      u.uDepth.value.set(...cinemaDepth(frame.kind,frame.progress,distance));
      dustMaterial.uniforms.uFocus.value=focus;
      dustMaterial.uniforms.uDistance.value=distance;
      dustMaterial.uniforms.uRatio.value=ratio;
      dust.rotation.set(frame.y*.08,frame.x*.12,brandWorlds[frame.kind].mode*.16);
      dust.position.x=frame.x*.12;dust.position.y=-frame.y*.08;
      u.uLook.value.set(frame.x,frame.y);
    },
    dispose(){geometry.dispose();material.dispose();dustGeometry.dispose();dustMaterial.dispose();},
  };
}
