import { Mesh, PlaneGeometry, ShaderMaterial, Color, Vector2, Vector4, Group, Points, BufferGeometry, Float32BufferAttribute, DynamicDrawUsage, AdditiveBlending, DoubleSide } from 'three';
import {worldForm,worldLandmarkCount,writeWorldLandmarks} from './genesis-world';
import {structureVertices,structureTopology,writeWorldStructure} from './genesis-structure';
import {refineSurface,surfaceSteps,surfaceVertices} from './eternity-surface';
import {worldProtection,architectureMaterial} from './genesis-composition';
import {dimensionField} from './dimension-field';
import {dimensionLensFromField} from './dimension-lens';
import {applyDimensionLayers} from './dimension-energy';
import type {Radiance} from './radiance';
import {releaseAll} from './render-resources';
import { brandWorlds, cinemaLight, cinemaDepth, type LightRig } from './brand-world';
import { worldVertex, worldFragment, cinemaDustVertex, cinemaDustFragment, structureVertex, structureFragment } from './shaders/brand-world';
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
      uForm:{value:new Vector4()},uNextForm:{value:new Vector4()},uDimension:{value:new Vector4()},uLayerSpace:{value:new Vector4()},uDimensionLens:{value:new Vector4()},uTraversal:{value:new Vector4()},uRadiance:{value:new Vector4()},uDetail:{value:1},uFraming:{value:new Vector4()},uLook:{value:new Vector2()},uDepth:{value:new Vector4()},uTint:{value:new Color()},uAccent:{value:new Color()},uCinema:{value:new Vector4()},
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
  const pointEnergy=new Float32BufferAttribute(new Float32Array(worldLandmarkCount),1).setUsage(DynamicDrawUsage);
  dustGeometry.setAttribute('aEnergy',pointEnergy);
  let landmarkKey='';
  const dustMaterial=new ShaderMaterial({vertexShader:cinemaDustVertex,fragmentShader:cinemaDustFragment,transparent:true,depthTest:true,depthWrite:false,blending:AdditiveBlending,
    uniforms:{uRatio:{value:1},uDimensionLens:material.uniforms.uDimensionLens,uDistance:{value:5.8},uCinema:material.uniforms.uCinema,uFraming:material.uniforms.uFraming,uTint:{value:new Color()},uDimension:material.uniforms.uDimension}});
  const dust=new Points(dustGeometry,dustMaterial);dust.frustumCulled=false;
  // 四角截面的真实空间建筑：六章共享一个索引网格、一个材质及固定缓冲区。
  const field=new Group();root.add(field);field.add(dust);
  const shellGeometry=new BufferGeometry(),topology=structureTopology(surfaceSteps);
  const coarsePositions=new Float32Array(structureVertices*3),coarseStrength=new Float32Array(structureVertices),coarseEnergy=new Float32Array(structureVertices);
  const shellPositions=new Float32BufferAttribute(new Float32Array(surfaceVertices*3),3).setUsage(DynamicDrawUsage);
  const shellStrength=new Float32BufferAttribute(new Float32Array(surfaceVertices),1).setUsage(DynamicDrawUsage);
  const meshEnergy=new Float32BufferAttribute(new Float32Array(surfaceVertices),1).setUsage(DynamicDrawUsage);
  shellGeometry.setAttribute('aEnergy',meshEnergy);
  shellGeometry.setAttribute('position',shellPositions);shellGeometry.setAttribute('aStrength',shellStrength);
  shellGeometry.setAttribute('aAcross',new Float32BufferAttribute(topology.across,1));shellGeometry.setIndex(Array.from(topology.index));
  const shellMaterial=new ShaderMaterial({vertexShader:structureVertex,fragmentShader:structureFragment,side:DoubleSide,transparent:true,depthWrite:false,depthTest:true,
    uniforms:{uTint:dustMaterial.uniforms.uTint,uRig:material.uniforms.uRig,uCinema:material.uniforms.uCinema,uProgress:material.uniforms.uProgress,
      uRadiance:material.uniforms.uRadiance,uDetail:material.uniforms.uDetail,uProtection:{value:new Vector4()},uArchitecture:{value:new Vector4()},uDimension:material.uniforms.uDimension,uDimensionLens:material.uniforms.uDimensionLens}});
  shellMaterial.forceSinglePass=true;
  const shell=new Mesh(shellGeometry,shellMaterial);shell.frustumCulled=false;shell.renderOrder=-5;field.add(shell);
  let key='';
  const nextTint=new Color();
  return {
    root,
    pose(frame:BrandFrame,aspect:number,distance:number,focus:number,ratio:number,rig:LightRig,transition:number,framing:CinemaFraming,projectionX:number,projectionY:number,flight:[number,number,number,number],radiance:Radiance,detail:number){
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
      u.uTraversal.value.set(...flight);u.uRadiance.value.set(...radiance);u.uDetail.value=detail;
      const progress=frame.fusion?1:frame.progress;
      u.uProgress.value=progress;
      const targetKind=frame.fusion?.kind;
      const layers=dimensionField(frame.kind,progress,frame.inspection?.zoom??1,targetKind,transition);
      u.uDimension.value.set(...layers.weights);u.uLayerSpace.value.set(...layers.space);
      const lens=dimensionLensFromField(frame.kind,layers.weights,distance,focus,targetKind,transition);
      u.uDimensionLens.value.set(...lens);
      shellMaterial.uniforms.uProtection.value.set(...worldProtection(framing,distance,projectionX,projectionY,progress));
      shellMaterial.uniforms.uArchitecture.value.set(...architectureMaterial(frame.kind,targetKind,transition));
      u.uForm.value.set(...worldForm(frame.kind,progress));
      u.uNextForm.value.set(...worldForm(targetKind??frame.kind,targetKind?1:progress));
      const geometryKey=frame.kind+':'+progress+'>'+targetKind+':'+transition;
      if(landmarkKey!==geometryKey){
        writeWorldLandmarks(landmarks.array as Float32Array,frame.kind,progress,targetKind,transition);
        writeWorldStructure(coarsePositions,coarseStrength,frame.kind,progress,targetKind,transition);
        applyDimensionLayers(landmarks.array as Float32Array,coarsePositions,pointEnergy.array as Float32Array,coarseEnergy,frame.kind,progress,targetKind,transition);
        refineSurface(coarsePositions,coarseStrength,coarseEnergy,shellPositions.array as Float32Array,shellStrength.array as Float32Array,meshEnergy.array as Float32Array,frame.kind,targetKind,transition);
        landmarks.needsUpdate=true;shellPositions.needsUpdate=true;shellStrength.needsUpdate=true;
        pointEnergy.needsUpdate=true;meshEnergy.needsUpdate=true;landmarkKey=geometryKey;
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
      dustMaterial.uniforms.uDistance.value=distance;
      dustMaterial.uniforms.uRatio.value=ratio;
      // 同组信标和建筑共享空间变换，观察缩放不触发几何缓冲重写。
      field.scale.set(lens[2],lens[2],layers.space[0]);
      field.position.z=lens[3];
      field.rotation.set(frame.y*.08,frame.x*.12,0);
      field.position.x=frame.x*.12*layers.space[3];field.position.y=-frame.y*.08*layers.space[3];
      u.uLook.value.set(frame.x,frame.y);
    },
    dispose(){releaseAll([geometry,material,dustGeometry,dustMaterial,shellGeometry,shellMaterial].map(item=>()=>item.dispose()));},
  };
}
