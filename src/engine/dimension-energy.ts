import type {BrandKind} from './brand-timeline.ts';
import {structureStride,structureSectionSize} from './genesis-structure.ts';

const tau=2*Math.PI;
const clamp=(v:number)=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
const ease=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
const wave=(v:number)=>(.5+.5*Math.cos(tau*v))**4;
const front=(x:number,c:number,w:number)=>Math.exp(-(((x-c)/w)**2));

/** 以稳定的组和节点身份计算能量，闭环使用周期坐标，开放路径使用端点坐标。 */
export function dimensionEnergy(kind:BrandKind,group:number,point:number,raw:number){
  const p=clamp(raw),s=ease(p),g=group/6,t=point/7,a=point/8;
  let value:number;
  switch(kind){
    case 'orbit':value=wave(a-1.4*s+g*.52);break;
    case 'light':value=front(t,s*(1.22)-.11-Math.abs(group-3)*.035,.19);break;
    case 'time':{
      const rewind=ease((p-.64)/.36),travel=ease(p/.64)-.82*rewind;
      value=wave(a-travel*.76)*(.20+.80*front(g,clamp(travel),.29));break;
    }
    case 'space':value=front(group%2?t:1-t,s*1.2-.1-g*.13,.21);break;
    case 'mind':value=front(t,s*1.14-.07,.22)*(1-.8*ease((p-.44)/.42)*Math.abs(group-3)/3);break;
    case 'connection':{
      if(group===6){
        const joined=ease((p-.30)/.55);
        value=joined*Math.max(front(t,joined*.5,.17),front(t,1-joined*.5,.17));
      }else value=wave(a+(group<3?-1:1)*s+group%3*.17);
      break;
    }
  }
  return .12+.88*value;
}

/** 组级纵深的艺术层次；同一组全部顶点及信标共用偏移，接缝保持不变。 */
export function dimensionLayerDepth(kind:BrandKind,group:number,raw:number){
  const p=clamp(raw),g=(group-3)/3;
  let layer:number;
  switch(kind){
    case 'orbit':layer=g;break;
    case 'light':layer=g*.75;break;
    case 'time':layer=g;break;
    case 'space':layer=Math.sin(group*tau/7);break;
    case 'mind':layer=Math.cos(group*tau/7);break;
    case 'connection':layer=group===6?0:(group%3-1)*.9;break;
  }
  return layer*(.10+.22*Math.sin(Math.PI*p)**2);
}

/** 在刚写入的原始场域上应用同一组纵深，能量写入固定属性缓冲区。
 * 跨世界先分别计算原场域，再混合其能量和纵深；不累积偏移。
 */
export function applyDimensionLayers(landmarks:Float32Array,positions:Float32Array,pointEnergy:Float32Array,meshEnergy:Float32Array,kind:BrandKind,raw:number,target?:BrandKind,rawMix=0){
  const p=clamp(raw),mix=target?clamp(rawMix):0;
  const blend=(a:number,b:number)=>mix===1?b:a+(b-a)*mix;
  for(let g=0;g<7;g++){
    const depth=dimensionLayerDepth(kind,g,p),offset=target?blend(depth,dimensionLayerDepth(target,g,1)):depth;
    for(let i=0;i<8;i++){
      const id=g*8+i,energy=dimensionEnergy(kind,g,i,p);
      landmarks[id*3+2]+=offset;
      pointEnergy[id]=target?blend(energy,dimensionEnergy(target,g,i,1)):energy;
    }
    for(let i=0;i<8;i++){
      const id=g*8+i,next=g*8+(i+1)%8;
      for(let side=0;side<structureStride;side++){
        const v=id*structureStride+side;
        positions[v*3+2]+=offset;
        meshEnergy[v]=pointEnergy[side<structureSectionSize?id:next];
      }
    }
  }
}
