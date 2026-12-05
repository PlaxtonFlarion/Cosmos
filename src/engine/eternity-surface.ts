import type {BrandKind} from './brand-timeline.ts';
import {structureSegments,structureVertices,structureStride,structureSectionSize} from './genesis-structure.ts';

/** 三倍曲面细分只增加采样，不改变七组八节点的身份、能量或显隐。 */
export const surfaceSteps=3,surfaceVertices=structureVertices*surfaceSteps;
const roundness={orbit:1,light:0,time:1,space:.8,mind:.25,connection:1} satisfies Record<BrandKind,number>;
const clamp=(v:number)=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
function curve(a:number,b:number,prev:number,next:number,t:number,left:number,right:number){
  if(t===0)return a;if(t===1)return b;
  const delta=b-a,u=1-t;
  return a+delta*t+.5*t*u*(u*left*(a-prev-delta)-t*right*(next-b-delta));
}
/** 曲线在源节点精确接合；未建立的段不参与相邻切线，桥面保持直线。
 * 输入为已完成纵深/能量计算的固定网格，输出为独立复用的 GPU 缓冲。
 */
export function refineSurface(source:Float32Array,strength:Float32Array,energy:Float32Array,out:Float32Array,alpha:Float32Array,charge:Float32Array,kind:BrandKind,target?:BrandKind,rawMix=0){
  const mix=target?clamp(rawMix):0;
  for(let id=0;id<structureSegments;id++){
    const group=Math.floor(id/8)*8,segment=id%8,base=id*structureStride;
    const prev=(group+(segment+7)%8)*structureStride,next=(group+(segment+1)%8)*structureStride;
    const a=kind==='connection'&&group===48?0:roundness[kind];
    const b=target?(target==='connection'&&group===48?0:roundness[target]):a;
    const smooth=mix===1?b:a+(b-a)*mix;
    const left=smooth*Math.min(strength[base],strength[prev]),right=smooth*Math.min(strength[base],strength[next]);
    for(let step=0;step<surfaceSteps;step++)for(let v=0;v<structureStride;v++){
      const t=(step+(v>=structureSectionSize?1:0))/surfaceSteps,k=v%structureSectionSize;
      const from=base+k,to=from+structureSectionSize,dest=(id*surfaceSteps+step)*structureStride+v;
      alpha[dest]=strength[base];
      charge[dest]=t===0?energy[from]:t===1?energy[to]:energy[from]+(energy[to]-energy[from])*t;
      for(let axis=0;axis<3;axis++)out[dest*3+axis]=curve(source[from*3+axis],source[to*3+axis],source[(prev+k)*3+axis],source[(next+k+structureSectionSize)*3+axis],t,left,right);
    }
  }
}
/** 成形中段主体略向前景扩展，首尾、融合端点与自由观察保持原尺度。 */
export function formationScale(raw:number,inspection=false){
  const p=clamp(raw);return inspection||p===0||p===1?1:1+.24*Math.sin(Math.PI*p)**2;
}
