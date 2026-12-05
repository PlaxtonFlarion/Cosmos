import type { InspectionView } from './brand-inspection';
import { Group, Mesh, BufferGeometry, Float32BufferAttribute, ShaderMaterial, DoubleSide, Color, Points, AdditiveBlending, DynamicDrawUsage, Vector3, Vector4 } from 'three';
import { sculptBand, sculptCrystal, type BandOptions, type MeshData } from './brand-geometry';
import type { BrandKind } from './brand-stage';
import { brandWorlds, cinemaLight } from './brand-world';
import { brandShot, brandOrigin, writeBrandParticle } from './brand-choreography.ts';
import { brandVertex, brandFragment, dustVertex, dustFragment } from './shaders/brand';

export type Sculpture = { root: Group; pose: (progress: number, x: number, y: number, ratio: number, inspection?: InspectionView) => ReturnType<typeof brandShot>; focus: (distance:number)=>void; dispose: () => void };

/** 六种独立雕塑；每种在进入当前视口时生成，离开则释放旧几何。 */
export function createSculpture(kind: BrandKind, color: string): Sculpture {
  const root = new Group();
  const geometry: BufferGeometry[] = [];
  const parts: Mesh<BufferGeometry, ShaderMaterial>[] = [];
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
    g.computeVertexNormals();
    geometry.push(g);
    const node = new Mesh(g, surface);
    root.add(node);
    parts.push(node);
    return node;
  }
  const band = (options: BandOptions, surface = metal) => mesh(sculptBand(options), surface);
  const gem = (radius: number, top: number, bottom: number, sides = 5, surface = crystal) => mesh(sculptCrystal(radius, top, bottom, sides), surface);
  let articulate: (phase: number) => void;
  switch (kind) {
    case 'orbit': {
      const a = band({ radius: .91, width: .27, depth: .13, arc: Math.PI * 1.83, wave: .13, twist: .5 });
      const b = band({ radius: .92, width: .23, depth: .17, arc: Math.PI * 1.82, start: Math.PI, wave: .09 }, dark);
      const nucleus = gem(.3, .37, .37, 8, crystal);
      articulate = phase => {
        a.rotation.set(.65 + phase * .43, -.48, phase * 1.4 - .7);
        b.rotation.set(-.72, .57 - phase * .4, .7 - phase * 1.2);
        nucleus.rotation.y = phase * Math.PI;
      };
      break;
    }
    case 'light': {
      const core = gem(.76, 1.14, .86, 3);
      const lens = band({radius: .89, width: .085, depth: .055, arc: Math.PI*1.24, start: -1.45}, metal);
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
      const frames = Array.from({length:3}, (_,i) => band({radius:.67, width:.24,depth:.115,squareness:.36,arc:Math.PI*1.82,start:.13}, i===0 ? metal : i===1 ? crystal : dark));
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
      const weave = band({radius:.91,width:.32,depth:.10,wave:.23,twist:1});
      const counter = band({radius:.75,width:.28,depth:.10,wave:.18,twist:1,start:Math.PI/2},crystal);
      articulate = phase => {
        weave.rotation.set(.38+phase*.75, -.35, phase*.95-.45);
        counter.rotation.set(-.62+phase*.29,.82,-phase*.82+.4);
      };
      break;
    }
    case 'mind': {
      const gate = band({radius:.45,width:.15,depth:.17,squareness:.68},metal);
      const crystals = Array.from({length:3}, (_,i) => gem(.29,.62,.34,4,i===0?crystal:metal));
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
      const left = band({radius:.57,width:.23,depth:.15,arc:Math.PI*1.65,start:.45});
      const right = band({radius:.57,width:.23,depth:.15,arc:Math.PI*1.65,start:Math.PI+.45},crystal);
      const bridge = band({radius:.46,width:.12,depth:.095,arc:Math.PI*.94,start:.12,wave:.07},dark);
      const signal = gem(.12,.18,.18,5,crystal);
      articulate = phase => {
        const gap = .78-phase*.24;
        left.position.set(-gap,.18,-.06);
        right.position.set(gap,-.18,.13);
        left.rotation.set(.32, -.3, -.2-phase*.3);
        right.rotation.set(-.37,.42,.25+phase*.3);
        bridge.rotation.set(.15,-.4,phase*.4);
        bridge.scale.set(1.1+gap,.60,1);
        signal.position.set(-gap+2*gap*phase,.18-.36*phase,.36);
        signal.rotation.y = phase*4;
      };
      break;
    }
  }
  // 固定粒子槽位跨真实部件均匀取样；目标随每个部件当前变换改变。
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
  const samples = Array.from({length:count},(_,i)=>{
    const part = parts[i%parts.length];
    const vertices = part.geometry.getAttribute('position');
    const index = Math.floor(((i*0.61803398875)%1)*vertices.count);
    return {part, target:new Vector3().fromBufferAttribute(vertices,index), origin:brandOrigin(kind,i,count)};
  });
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
        for (const part of parts) part.updateMatrix();
        dust.visible = shot.dust > .001;
        if (dust.visible) {
          for (let i=0;i<count;i++) {
            const sample = samples[i];
            target.copy(sample.target).applyMatrix4(sample.part.matrix);
            writeBrandParticle(position.array as Float32Array,i*3,sample.origin,target.x,target.y,target.z,shot.gather,i);
          }
          position.needsUpdate=true;
        }
        const scale = .08 + .92 * shot.solid;
        for (const part of parts) {
          part.visible = shot.solid > .001;
          part.scale.multiplyScalar(scale);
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
      metal.dispose(); dark.dispose(); crystal.dispose();
    },
  };
}
