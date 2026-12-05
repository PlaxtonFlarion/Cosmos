import { Mesh, PlaneGeometry, ShaderMaterial, Color, Vector2, Vector4, Group, Points, BufferGeometry, Float32BufferAttribute, DynamicDrawUsage, AdditiveBlending } from 'three';
import {worldForm,worldLandmarkCount,writeWorldLandmarks} from './genesis-world';
import { brandWorlds, cinemaLight, cinemaDepth, type LightRig } from './brand-world';
import { worldVertex, worldFragment, cinemaDustVertex, cinemaDustFragment } from './shaders/brand-world';
import type {CinemaFraming} from './brand-choreography';
import type { BrandFrame } from './brand-stage';

/** 背景在实体之前绘制，不写深度；一张网格供六章复用。 */
export function createBrandEnvironment() {
  const geometry=new PlaneGeometry(2,2);
  const material=new ShaderMaterial({
    vertexShader:worldVertex,fragmentShader:worldFragment,
    depthTest:false,depthWrite:false,toneMapped:false,
    uniforms:{
      uMode:{value:0},uNextMode:{value:0},uTransition:{value:0},uNextAccent:{value:new Color()},uNextTint:{value:new Color()},uRig:{value:new Vector4()},uProgress:{value:0},uAspect:{value:1},
      uForm:{value:new Vector4()},uNextForm:{value:new Vector4()},uFraming:{value:new Vector4()},uLook:{value:new Vector2()},uDepth:{value:new Vector4()},uTint:{value:new Color()},uAccent:{value:new Color()},uCinema:{value:new Vector4()},
    },
  });
  const root=new Group();
  const sky=new Mesh(geometry,material);
  sky.frustumCulled=false;
  sky.renderOrder=-100;
  root.add(sky);
  // 六个世界共享 56 个真实三维场域标志，复用 GPU 缓冲区及原有深度测试。
  const positions=new Float32Array(worldLandmarkCount*3),lights:number[]=[];
  for(let i=0;i<worldLandmarkCount;i++)lights.push(.25+.75*((i*19)%37)/36);
  const dustGeometry=new BufferGeometry();
  const landmarks=new Float32BufferAttribute(positions,3).setUsage(DynamicDrawUsage);
  dustGeometry.setAttribute('position',landmarks);
  dustGeometry.setAttribute('aLight',new Float32BufferAttribute(lights,1));
  let landmarkKey='';
  const dustMaterial=new ShaderMaterial({vertexShader:cinemaDustVertex,fragmentShader:cinemaDustFragment,transparent:true,depthTest:true,depthWrite:false,blending:AdditiveBlending,
    uniforms:{uRatio:{value:1},uFocus:{value:5.8},uDistance:{value:5.8},uCinema:material.uniforms.uCinema,uFraming:material.uniforms.uFraming,uTint:{value:new Color()}}});
  const dust=new Points(dustGeometry,dustMaterial);dust.frustumCulled=false;root.add(dust);
  let key='';
  const nextTint=new Color();
  return {
    root,
    pose(frame:BrandFrame,aspect:number,distance:number,focus:number,ratio:number,rig:LightRig,transition:number,framing:CinemaFraming){
      const u=material.uniforms;
      const next=frame.kind+':'+frame.color+'>'+String(frame.fusion?.kind)+':'+String(frame.fusion?.color);
      if(next!==key){
        const profile=brandWorlds[frame.kind];
        u.uMode.value=profile.mode;
        u.uTint.value.set(frame.color);
        u.uAccent.value.set(profile.accent);
        const target=frame.fusion;
        u.uNextMode.value=target?brandWorlds[target.kind].mode:profile.mode;
        u.uNextTint.value.set(target?.color??frame.color);
        u.uNextAccent.value.set(target?brandWorlds[target.kind].accent:profile.accent);
        key=next;
      }
      u.uAspect.value=aspect;
      const progress=frame.fusion?1:frame.progress;
      u.uProgress.value=progress;
      const targetKind=frame.fusion?.kind;
      u.uForm.value.set(...worldForm(frame.kind,progress));
      u.uNextForm.value.set(...worldForm(targetKind??frame.kind,targetKind?1:progress));
      const geometryKey=frame.kind+':'+progress+'>'+targetKind+':'+transition;
      if(landmarkKey!==geometryKey){
        writeWorldLandmarks(landmarks.array as Float32Array,frame.kind,progress,targetKind,transition);
        landmarks.needsUpdate=true;landmarkKey=geometryKey;
      }
      u.uTransition.value=transition;
      u.uRig.value.set(...rig);
      u.uFraming.value.set(...framing);
      const lighting=cinemaLight(frame.kind,progress),depth=cinemaDepth(frame.kind,progress,distance);
      if(frame.fusion){
        const nextLight=cinemaLight(frame.fusion.kind,1),nextDepth=cinemaDepth(frame.fusion.kind,1,distance);
        for(let i=0;i<4;i++){lighting[i]+=(nextLight[i]-lighting[i])*transition;depth[i]+=(nextDepth[i]-depth[i])*transition;}
      }
      u.uCinema.value.set(...lighting);
      u.uDepth.value.set(...depth);
      nextTint.copy(u.uTint.value).lerp(u.uNextTint.value,transition);
      dustMaterial.uniforms.uTint.value.copy(nextTint);
      dustMaterial.uniforms.uFocus.value=focus;
      dustMaterial.uniforms.uDistance.value=distance;
      dustMaterial.uniforms.uRatio.value=ratio;
      dust.rotation.set(frame.y*.08,frame.x*.12,0);
      dust.position.x=frame.x*.12;dust.position.y=-frame.y*.08;
      u.uLook.value.set(frame.x,frame.y);
    },
    dispose(){geometry.dispose();material.dispose();dustGeometry.dispose();dustMaterial.dispose();},
  };
}
