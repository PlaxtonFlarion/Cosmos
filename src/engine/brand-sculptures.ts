import {packSigned,unpackSigned,offsetRange} from './vertex-packing';
import {resourceScope} from './render-resources';
import {fusionCount,fusionFace} from './brand-fusion-model';
import type { InspectionView } from './brand-inspection';
import { Group, Mesh, BufferGeometry, BufferAttribute, Float32BufferAttribute, ShaderMaterial, DoubleSide, Color, Points, AdditiveBlending, DynamicDrawUsage, Vector3, Vector4, LineSegments } from 'three';
import type { MeshData } from './brand-geometry';
import { artRibbon,cutCrystal,partFormation,partBirthPhase,ribbonBirth,type ArtRibbon,type CrystalCut } from './brand-art';
import type { BrandKind } from './brand-stage';
import { brandWorlds, cinemaLight, surfaceLight, type LightRig } from './brand-world';
import {radianceState,type Radiance} from './radiance';
import {formationScale} from './eternity-surface';
import { brandShot, brandOrigin } from './brand-choreography.ts';
import { deformationOffsets } from './brand-deform';
import {generatedOffsets,shapeWeights} from './brand-generative';
import { kineticPartCounts } from './brand-kinetics';
import {lifeState,livingPose} from './brand-life';
import { surfaceSampler, surfaceBirth, writeMorphParticle } from './brand-morph';
import { trailCount,trailVertices,trailWeights,trailOpacity,writeMorphTrail } from './brand-trails';
import { brandVertex, brandFragment, dustVertex, dustFragment, trailVertex, trailFragment } from './shaders/brand';

export type Sculpture = { root: Group; pose: (progress: number, x: number, y: number, ratio: number, inspection?: InspectionView) => ReturnType<typeof brandShot>; focus: (distance:number,aperture?:number)=>void; light:(rig:LightRig,radiance:Radiance,detail:number)=>void; reveal:(value:number)=>void; triangles:(out:Float32Array)=>void; dispose: () => void };

/** 六种独立雕塑；按共享渲染器的有限缓存生成与释放。 */
export function createSculpture(kind: BrandKind, color: string): Sculpture {
  const resources=resourceScope();
  try{
  const root = new Group();
  const parts: Mesh<BufferGeometry, ShaderMaterial>[] = [];
  const samplers: ReturnType<typeof surfaceSampler>[]=[];
  const warps:Float32Array[]=[],generatedWarps:Float32Array[]=[];
  const tint = new Color(color);
  const profile = brandWorlds[kind];
  const optical={value:new Vector4(...radianceState(kind,0))},detail={value:1};
  const material = (glass: number, strength: number) => resources.own(new ShaderMaterial({
    vertexShader: brandVertex, fragmentShader: brandFragment, side: DoubleSide,
    uniforms: {
      uTint:{value:tint.clone().multiplyScalar(strength)},uGlass:{value:glass},uFormation:{value:1},
      uAccent:{value:new Color(profile.accent)},uKey:{value:new Vector3(profile.key[0],profile.key[1],profile.key[2])},
      uRadiance:optical,uDetail:detail,uCinema:{value:new Vector4(...cinemaLight(kind,0))},uFocus:{value:5.8},uAperture:{value:.5},uDeformation:{value:0},uGeneration:{value:0},
      uLife:{value:new Vector4(...lifeState(kind,0))},uFill:{value:.25},uSurface:{value:new Vector4(...surfaceLight(kind,0))},
      uRoughness:{value:Math.max(.04,profile.roughness*(1-glass*.5))},uBrush:{value:profile.brush*(1-glass*.8)},uFilm:{value:profile.film},
    },
  }));
  const metal = material(0, 1);
  const dark = material(.15, .43);
  const crystal = material(1, .83);
  function mesh(data: MeshData & {pathPhase?:number[];finish?:number[]}, surface = metal, ribbon?:ArtRibbon, variant=0) {
    const g = resources.own(new BufferGeometry());
    g.setAttribute('position', new Float32BufferAttribute(data.positions, 3));
    g.setIndex(data.indices);
    const birth=new Float32Array(data.positions.length/3);
    for(let i=0;i<birth.length;i++){
      const local=ribbon&&data.pathPhase?ribbonBirth(ribbon,variant,data.pathPhase[i]):surfaceBirth(kind,data.positions[i*3],data.positions[i*3+1],data.positions[i*3+2],parts.length);
      birth[i]=partBirthPhase(kind,parts.length,local);
    }
    g.setAttribute('aBirth',new Float32BufferAttribute(birth,1));
    g.setAttribute('aFinish',new Float32BufferAttribute(data.finish??new Float32Array(birth.length),1));
    samplers.push(surfaceSampler(g.getAttribute('position').array,data.indices));
    g.computeVertexNormals();
    // 两个真实目标共享原拓扑，缓存时预计算法线，运行期只更新混合权重。
    const rest=g.getAttribute('position'),normal=g.getAttribute('normal').clone();
    const warp=packSigned(deformationOffsets(kind,parts.length,rest.array),offsetRange);
    const generated=packSigned(generatedOffsets(kind,parts.length,rest.array),offsetRange);
    let maxOffset=0;
    for(const [attribute,packed] of [['Warp',warp],['Generated',generated]] as const){
      const delta=unpackSigned(packed,offsetRange);
      (attribute==='Warp'?warps:generatedWarps).push(delta);
      const displaced=new Float32Array(rest.count*3);
      for(let i=0;i<displaced.length;i+=3){
        displaced[i]=rest.array[i]+delta[i];displaced[i+1]=rest.array[i+1]+delta[i+1];displaced[i+2]=rest.array[i+2]+delta[i+2];
        maxOffset=Math.max(maxOffset,Math.hypot(delta[i],delta[i+1],delta[i+2]));
      }
      g.setAttribute('position',new Float32BufferAttribute(displaced,3));
      g.computeVertexNormals();
      g.setAttribute('a'+attribute+'Normal',new BufferAttribute(packSigned(g.getAttribute('normal').array),3,true));
      g.setAttribute('a'+attribute,new BufferAttribute(packed,3,true));
    }
    g.setAttribute('position',rest);g.setAttribute('normal',normal);
    g.computeBoundingSphere();
    if(g.boundingSphere)g.boundingSphere.radius+=maxOffset;
    const node = new Mesh(g, surface);
    root.add(node);
    parts.push(node);
    return node;
  }
  const band = (form:ArtRibbon, variant=0, surface=metal) => mesh(artRibbon(form,variant),surface,form,variant);
  const gem = (radius: number, top: number, bottom: number, sides = 5, surface = crystal) => mesh(cutCrystal(radius, top, bottom, sides,kind==='space'?'classic':kind as CrystalCut), surface);
  // 几何组装与运动编舞解耦；顺序是纯模型的部件身份契约。
  switch(kind){
    case 'orbit':
      band('orbit');band('orbit',1,dark);gem(.3,.37,.37,8,crystal);
      break;
    case 'light':
      gem(.67,1.02,.78,3);band('light');
      for(let i=0;i<4;i++)gem(.14+i*.025,.37,.22,3,i%2?metal:crystal);
      break;
    case 'time':
      for(let i=0;i<3;i++)band('time',i,i===0?metal:i===1?crystal:dark);
      gem(.14,.21,.21,4,crystal);
      break;
    case 'space':
      band('space');band('space',1,crystal);
      break;
    case 'mind':
      band('mind');
      for(let i=0;i<3;i++)gem(.23,.61,.27,6,i===0?crystal:metal);
      gem(.17,.24,.24,5,crystal);
      break;
    case 'connection':
      band('connection');band('connection',1,crystal);band('bridge',0,dark);gem(.12,.18,.18,5,crystal);
      break;
  }
  if(parts.length!==kineticPartCounts[kind])throw new Error('雕塑部件与编舞模型不一致');
  // 每个部件保留粒子槽位，部件内部按真实三角面面积采样。
  const count = 192;
  const buffer = new Float32Array(count * 3);
  const dustGeometry = resources.own(new BufferGeometry());
  const position = new Float32BufferAttribute(buffer,3).setUsage(DynamicDrawUsage);
  dustGeometry.setAttribute('position',position);
  dustGeometry.setAttribute('aLight',new Float32BufferAttribute(
    Array.from({length:count},(_,i)=>.42+.58*((i*17)%31)/30),1));
  const dustMaterial = resources.own(new ShaderMaterial({
    vertexShader:dustVertex, fragmentShader:dustFragment,
    transparent:true, depthWrite:false, blending:AdditiveBlending,
    uniforms:{uTint:{value:tint.clone()},uDust:{value:1},uRatio:{value:1}},
  }));
  const dust = new Points(dustGeometry,dustMaterial);
  dust.frustumCulled=false;
  root.add(dust);
  // 单个固定缓冲的光迹层，真实深度遮挡；不依赖上一帧，也不增加常驻循环。
  const trailGeometry=resources.own(new BufferGeometry());
  const trailPosition=new Float32BufferAttribute(new Float32Array(trailVertices*3),3).setUsage(DynamicDrawUsage);
  trailGeometry.setAttribute('position',trailPosition);
  trailGeometry.setAttribute('aWeight',new Float32BufferAttribute(trailWeights(),1));
  const trailMaterial=resources.own(new ShaderMaterial({vertexShader:trailVertex,fragmentShader:trailFragment,transparent:true,depthTest:true,depthWrite:false,blending:AdditiveBlending,
    uniforms:{uTint:{value:tint.clone()},uAccent:{value:new Color(profile.accent)},uTrailOpacity:{value:0}}}));
  const trails=new LineSegments(trailGeometry,trailMaterial);trails.frustumCulled=false;trails.visible=false;root.add(trails);
  const samples = Array.from({length:count},(_,i)=>{
    const k=i%parts.length,part=parts[k];
    const index=Math.floor(i/parts.length),total=Math.ceil((count-k)/parts.length);
    const [target,shift,generated]=samplers[k].many(index,total,[parts[k].geometry.getAttribute('position').array,warps[k],generatedWarps[k]]);
    return {part,target:new Vector3(...target),shift:new Vector3(...shift),generated:new Vector3(...generated),origin:brandOrigin(kind,i,count)};
  });
  // 面积分布表只用于构造固定目标，运行期不保留其累积数组。
  samplers.length=0;warps.length=0;generatedWarps.length=0;
  const target = new Vector3();
  const transformed=new Float64Array(count*3);
  let lastProgress = -1;
  let shot = brandShot(kind,0);
  return {
    root,
    pose(progress, x, y, ratio, inspection) {
      // 仅指针转动时不重复计算粒子与几何；直接改变全局观察姿态。
      if (progress !== lastProgress) {
        shot = brandShot(kind,progress);
        const [deformation,generation]=shapeWeights(kind,progress),life=lifeState(kind,progress);
        // 编舞与生长变换一次性写入；后续粒子和光迹共用实际矩阵。
        parts.forEach((part,i)=>{
          const motion=livingPose(kind,i,progress,life);
          const growth=partFormation(kind,i,shot.solid);
          part.position.set(...motion.position);
          part.rotation.set(...motion.rotation);
          part.visible=growth>.001;
          part.scale.set(...motion.scale).multiplyScalar(.04+.96*growth);
          part.updateMatrix();
        });
        dust.visible = shot.dust > .001;
        const opacity=trailOpacity(shot.gather,shot.dust);
        trails.visible=opacity>.001;
        trailMaterial.uniforms.uTrailOpacity.value=opacity;
        if (dust.visible) {
          for (let i=0;i<count;i++) {
            const sample = samples[i];
            target.copy(sample.target).addScaledVector(sample.shift,deformation).addScaledVector(sample.generated,generation).applyMatrix4(sample.part.matrix);
            if(trails.visible)target.toArray(transformed,i*3);
            writeMorphParticle(position.array as Float32Array,i*3,kind,sample.origin,target.x,target.y,target.z,shot.gather,i);
          }
          position.needsUpdate=true;
          if(trails.visible){
            for(let i=0;i<trailCount;i++){
              // 每四个粒子取一个，并轮换余数，避免只采样偶数分支或固定部件。
              const index=i*4+Math.floor(i/6)%4;
              const sample=samples[index];
              const offset=index*3;
              writeMorphTrail(trailPosition.array as Float32Array,i,kind,sample.origin,transformed[offset],transformed[offset+1],transformed[offset+2],shot.gather,index);
            }
            trailPosition.needsUpdate=true;
          }
        }
        const light=cinemaLight(kind,progress),micro=surfaceLight(kind,progress);
        for (const surface of [metal,dark,crystal]) {surface.uniforms.uFormation.value=shot.solid;surface.uniforms.uCinema.value.set(...light);surface.uniforms.uDeformation.value=deformation;surface.uniforms.uGeneration.value=generation;surface.uniforms.uSurface.value.set(...micro);surface.uniforms.uLife.value.set(...life);}
        dustMaterial.uniforms.uDust.value=shot.dust;
        lastProgress=progress;
      }
      dustMaterial.uniforms.uRatio.value=ratio;
      root.scale.setScalar(formationScale(progress,Boolean(inspection)));
      root.rotation.set(shot.pitch-y*.34+(inspection?.pitch??0), shot.yaw+x*.54+(inspection?.yaw??0), shot.roll);
      return shot;
    },
    reveal(value){for(const surface of [metal,dark,crystal])surface.uniforms.uFormation.value=value;},
    triangles(out){
      root.updateMatrixWorld(true);
      for(let i=0;i<fusionCount;i++){
        const part=parts[i%parts.length],index=part.geometry.getIndex()!,positions=part.geometry.getAttribute('position');
        const face=fusionFace(i,parts.length,index.count/3);
        for(let j=0;j<3;j++){
          const vertex=index.getX(face*3+j);
          target.set(positions.getX(vertex),positions.getY(vertex),positions.getZ(vertex)).applyMatrix4(part.matrixWorld);
          target.toArray(out,i*9+j*3);
        }
      }
    },
    light(rig,radiance,lod){optical.value.set(...radiance);detail.value=lod;for(const surface of [metal,dark,crystal]){surface.uniforms.uKey.value.set(rig[0],rig[1],rig[2]);surface.uniforms.uFill.value=rig[3];}},
    focus(distance,aperture=.5){for(const surface of [metal,dark,crystal]){surface.uniforms.uFocus.value=distance;surface.uniforms.uAperture.value=aperture;}},
    dispose(){resources.close();},
  };
  }catch(error){resources.close();throw error;}
}
