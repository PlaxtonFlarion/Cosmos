import type { InspectionView } from './brand-inspection';
import { Group, Mesh, BufferGeometry, Float32BufferAttribute, ShaderMaterial, DoubleSide, Color, Points, AdditiveBlending, DynamicDrawUsage, Vector3, Vector4, LineSegments } from 'three';
import type { MeshData } from './brand-geometry';
import { artRibbon,cutCrystal,partFormation,type ArtRibbon } from './brand-art';
import type { BrandKind } from './brand-stage';
import { brandWorlds, cinemaLight } from './brand-world';
import { brandShot, brandOrigin } from './brand-choreography.ts';
import { surfaceSampler, surfaceBirth, writeMorphParticle } from './brand-morph';
import { trailCount,trailVertices,trailWeights,trailOpacity,writeMorphTrail } from './brand-trails';
import { brandVertex, brandFragment, dustVertex, dustFragment, trailVertex, trailFragment } from './shaders/brand';

export type Sculpture = { root: Group; pose: (progress: number, x: number, y: number, ratio: number, inspection?: InspectionView) => ReturnType<typeof brandShot>; focus: (distance:number)=>void; dispose: () => void };

/** 六种独立雕塑；按共享渲染器的有限缓存生成与释放。 */
export function createSculpture(kind: BrandKind, color: string): Sculpture {
  const root = new Group();
  const geometry: BufferGeometry[] = [];
  const parts: Mesh<BufferGeometry, ShaderMaterial>[] = [];
  const samplers: ReturnType<typeof surfaceSampler>[]=[];
  const tint = new Color(color);
  const profile = brandWorlds[kind];
  const material = (glass: number, strength: number) => new ShaderMaterial({
    vertexShader: brandVertex, fragmentShader: brandFragment, side: DoubleSide,
    uniforms: {
      uTint:{value:tint.clone().multiplyScalar(strength)},uGlass:{value:glass},uFormation:{value:1},
      uAccent:{value:new Color(profile.accent)},uKey:{value:new Vector3(profile.key[0],profile.key[1],profile.key[2])},
      uCinema:{value:new Vector4(...cinemaLight(kind,0))},uFocus:{value:5.8},
      uRoughness:{value:Math.max(.04,profile.roughness*(1-glass*.5))},uBrush:{value:profile.brush*(1-glass*.8)},uFilm:{value:profile.film},
    },
  });
  const metal = material(0, 1);
  const dark = material(.15, .43);
  const crystal = material(1, .83);
  function mesh(data: MeshData, surface = metal) {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(data.positions, 3));
    g.setIndex(data.indices);
    const birth=new Float32Array(data.positions.length/3);
    for(let i=0;i<birth.length;i++)birth[i]=surfaceBirth(kind,data.positions[i*3],data.positions[i*3+1],data.positions[i*3+2],parts.length);
    g.setAttribute('aBirth',new Float32BufferAttribute(birth,1));
    samplers.push(surfaceSampler(data.positions,data.indices));
    g.computeVertexNormals();
    geometry.push(g);
    const node = new Mesh(g, surface);
    root.add(node);
    parts.push(node);
    return node;
  }
  const band = (form:ArtRibbon, variant=0, surface=metal) => mesh(artRibbon(form,variant),surface);
  const gem = (radius: number, top: number, bottom: number, sides = 5, surface = crystal) => mesh(cutCrystal(radius, top, bottom, sides), surface);
  let articulate: (phase: number) => void;
  switch (kind) {
    case 'orbit': {
      const a = band('orbit');
      const b = band('orbit',1,dark);
      const nucleus = gem(.3, .37, .37, 8, crystal);
      articulate = phase => {
        a.rotation.set(.65 + phase * .43, -.48, phase * 1.4 - .7);
        b.rotation.set(-.72, .57 - phase * .4, .7 - phase * 1.2);
        nucleus.rotation.y = phase * Math.PI;
      };
      break;
    }
    case 'light': {
      const core = gem(.67, 1.02, .78, 3);
      const lens = band('light');
      const shards = Array.from({length: 4}, (_, i) => gem(.14 + i*.025, .37, .22, 3, i%2 ? metal : crystal));
      articulate = phase => {
        core.rotation.set(.16, phase * 1.1 - .55, -.17);
        lens.rotation.set(.7, .27, phase * .8);
        shards.forEach((shard,i) => {
          const a = -.65 + i*.43;
          const distance = .97 + phase*.19;
          shard.position.set(Math.cos(a)*distance, Math.sin(a)*distance, -.08 + i*.13);
          shard.rotation.set(.3, phase*.8+i*.27, -a);
        });
      };
      break;
    }
    case 'time': {
      const frames = Array.from({length:3}, (_,i) => band('time',i,i===0 ? metal : i===1 ? crystal : dark));
      const trace = gem(.14,.21,.21,4,crystal);
      articulate = phase => {
        frames.forEach((frame,i) => {
          const offset = i-1;
          frame.position.set(offset*(.35+phase*.22), offset*(-.18-phase*.1), offset*.33);
          frame.rotation.set(.28, -.56+phase*.25, -.30 + offset*.10);
        });
        trace.position.set(-.81+phase*1.62,.38-phase*.76,.46);
        trace.rotation.y = phase*3;
      };
      break;
    }
    case 'space': {
      const weave = band('space');
      const counter = band('space',1,crystal);
      articulate = phase => {
        weave.rotation.set(.38+phase*.75, -.35, phase*.95-.45);
        counter.rotation.set(-.62+phase*.29,.82,-phase*.82+.4);
        counter.position.z=-.12;
      };
      break;
    }
    case 'mind': {
      const gate = band('mind');
      const crystals = Array.from({length:3}, (_,i) => gem(.23,.61,.27,6,i===0?crystal:metal));
      const core = gem(.17,.24,.24,5,crystal);
      articulate = phase => {
        gate.rotation.set(.24,-.2,phase*.8);
        crystals.forEach((node,i) => {
          const angle = Math.PI/2 + i*2*Math.PI/3 + phase*.55;
          const radius = .76 + (1-phase)*.22;
          node.position.set(Math.cos(angle)*radius, Math.sin(angle)*radius,-.13+i*.09);
          node.rotation.set(.25, phase*1.2+i*.3,angle-Math.PI/2);
        });
        core.rotation.set(phase*.8, phase*2,0);
      };
      break;
    }
    case 'connection': {
      const left = band('connection');
      const right = band('connection',1,crystal);
      const bridge = band('bridge',0,dark);
      const signal = gem(.12,.18,.18,5,crystal);
      articulate = phase => {
        const gap = .78-phase*.24;
        left.position.set(-gap,.18,-.06);
        right.position.set(gap,-.18,.13);
        left.rotation.set(.32, -.3, -.2-phase*.3);
        right.rotation.set(-.37,.42,.25+phase*.3);
        bridge.rotation.set(.15,-.4,phase*.4);
        bridge.scale.set(.65+gap*.5,.85,1);
        signal.position.set(-gap+2*gap*phase,.18-.36*phase,.36);
        signal.rotation.y = phase*4;
      };
      break;
    }
  }
  // 每个部件保留粒子槽位，部件内部按真实三角面面积采样。
  const count = 192;
  const buffer = new Float32Array(count * 3);
  const dustGeometry = new BufferGeometry();
  const position = new Float32BufferAttribute(buffer,3).setUsage(DynamicDrawUsage);
  dustGeometry.setAttribute('position',position);
  dustGeometry.setAttribute('aLight',new Float32BufferAttribute(
    Array.from({length:count},(_,i)=>.42+.58*((i*17)%31)/30),1));
  const dustMaterial = new ShaderMaterial({
    vertexShader:dustVertex, fragmentShader:dustFragment,
    transparent:true, depthWrite:false, blending:AdditiveBlending,
    uniforms:{uTint:{value:tint.clone()},uDust:{value:1},uRatio:{value:1}},
  });
  const dust = new Points(dustGeometry,dustMaterial);
  dust.frustumCulled=false;
  root.add(dust);
  // 单个固定缓冲的光迹层，真实深度遮挡；不依赖上一帧，也不增加常驻循环。
  const trailGeometry=new BufferGeometry();
  const trailPosition=new Float32BufferAttribute(new Float32Array(trailVertices*3),3).setUsage(DynamicDrawUsage);
  trailGeometry.setAttribute('position',trailPosition);
  trailGeometry.setAttribute('aWeight',new Float32BufferAttribute(trailWeights(),1));
  const trailMaterial=new ShaderMaterial({vertexShader:trailVertex,fragmentShader:trailFragment,transparent:true,depthTest:true,depthWrite:false,blending:AdditiveBlending,
    uniforms:{uTint:{value:tint.clone()},uAccent:{value:new Color(profile.accent)},uTrailOpacity:{value:0}}});
  const trails=new LineSegments(trailGeometry,trailMaterial);trails.frustumCulled=false;trails.visible=false;root.add(trails);
  const samples = Array.from({length:count},(_,i)=>{
    const k=i%parts.length,part=parts[k];
    const target=samplers[k](Math.floor(i/parts.length),Math.ceil((count-k)/parts.length));
    return {part,target:new Vector3(...target),origin:brandOrigin(kind,i,count)};
  });
  // 面积分布表只用于构造固定目标，运行期不保留其累积数组。
  samplers.length=0;
  const target = new Vector3();
  let lastProgress = -1;
  let shot = brandShot(kind,0);
  return {
    root,
    pose(progress, x, y, ratio, inspection) {
      // 仅指针转动时不重复计算粒子与几何；直接改变全局观察姿态。
      if (progress !== lastProgress) {
        shot = brandShot(kind,progress);
        for (const part of parts) part.scale.setScalar(1);
        articulate(progress);
        // 先完成各部件当前真实变换，再采样粒子目标，避免粒子落到未缩放的轮廓。
        parts.forEach((part,i)=>{
          const growth=partFormation(kind,i,shot.solid);
          part.visible=growth>.001;
          part.scale.multiplyScalar(.04+.96*growth);
          part.updateMatrix();
        });
        dust.visible = shot.dust > .001;
        const opacity=trailOpacity(shot.gather,shot.dust);
        trails.visible=opacity>.001;
        trailMaterial.uniforms.uTrailOpacity.value=opacity;
        if (dust.visible) {
          for (let i=0;i<count;i++) {
            const sample = samples[i];
            target.copy(sample.target).applyMatrix4(sample.part.matrix);
            writeMorphParticle(position.array as Float32Array,i*3,kind,sample.origin,target.x,target.y,target.z,shot.gather,i);
          }
          position.needsUpdate=true;
          if(trails.visible){
            for(let i=0;i<trailCount;i++){
              // 每四个粒子取一个，并轮换余数，避免只采样偶数分支或固定部件。
              const index=i*4+Math.floor(i/6)%4;
              const sample=samples[index];
              target.copy(sample.target).applyMatrix4(sample.part.matrix);
              writeMorphTrail(trailPosition.array as Float32Array,i,kind,sample.origin,target.x,target.y,target.z,shot.gather,index);
            }
            trailPosition.needsUpdate=true;
          }
        }
        const light=cinemaLight(kind,progress);
        for (const surface of [metal,dark,crystal]) {surface.uniforms.uFormation.value=shot.solid;surface.uniforms.uCinema.value.set(...light);}
        dustMaterial.uniforms.uDust.value=shot.dust;
        lastProgress=progress;
      }
      dustMaterial.uniforms.uRatio.value=ratio;
      root.rotation.set(shot.pitch-y*.34+(inspection?.pitch??0), shot.yaw+x*.54+(inspection?.yaw??0), shot.roll);
      return shot;
    },
    focus(distance){for(const surface of [metal,dark,crystal])surface.uniforms.uFocus.value=distance;},
    dispose() {
      geometry.forEach(g => g.dispose());
      dustGeometry.dispose(); dustMaterial.dispose();
      trailGeometry.dispose();trailMaterial.dispose();
      metal.dispose(); dark.dispose(); crystal.dispose();
    },
  };
}
