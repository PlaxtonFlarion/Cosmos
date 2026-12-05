import {deformationPhase} from './brand-deform.ts';
import type {KineticKind} from './brand-kinetics.ts';
type Vec=readonly [number,number,number];
const seeds={orbit:11,light:23,time:37,space:53,mind:71,connection:89} as const;
const clamp=(v:number)=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};

/** 固定种子确定曲面场的相位；不使用随机数、顶点编号或帧时间。 */
export function generatedPoint(kind:KineticKind,part:number,x:number,y:number,z:number):Vec{
  const seed=(Math.imul(seeds[kind],2654435761)^Math.imul(part|0,2246822519))>>>0;
  const phase=seed/4294967296*Math.PI*2;
  switch(kind){
    case 'orbit': {
      // 随深度变化的差速旋转，再施加轴向引力潮汐。
      const angle=.22*Math.sin(3*z+phase),c=Math.cos(angle),s=Math.sin(angle);
      const u=x*c-y*s,v=x*s+y*c;
      return [u,v,z+.12*Math.sin(3*u-2*v+phase)];
    }
    case 'light': {
      // 两个串联剪切形成弯折的色散曲面。
      const u=x+.18*Math.sin(2.9*y+phase);
      return [u,y,z+.14*Math.tanh(2.2*u+1.4*y)];
    }
    case 'time': {
      // 等距时间层的交替折叠与深度位移。
      const w=z+.20*Math.sin(3*x+phase);
      return [x,y+.10*Math.sin(3*w+2*x),w];
    }
    case 'space': {
      // 三轴互相耦合的正弦剪切，形成有序织结。
      const u=x+.14*Math.sin(3*y+2*z+phase);
      const v=y+.13*Math.sin(3*z-2*u+phase);
      return [u,v,z+.16*Math.sin(3*u-2*v-phase)];
    }
    case 'mind': {
      // 同心边界的半径相关扭转与三维信号折叠。
      const radius=Math.hypot(x,y);
      const angle=.23*Math.sin(4*radius+phase)+.08*Math.sin(3*z),c=Math.cos(angle),s=Math.sin(angle);
      const u=x*c-y*s,v=x*s+y*c;
      return [u,v,z+.13*Math.sin(3*u+phase)*Math.cos(3*v-phase)];
    }
    case 'connection': {
      // 桥轴保持 x 坐标，局部桥轴端点的偏移为零；其余双星采用交替剪切。
      const envelope=part===2?Math.max(0,1-(x/.75)**2)**2:1;
      const v=y+.15*envelope*Math.sin(3*x+phase);
      return [x,v,z+.12*envelope*Math.sin(3*v-phase)];
    }
  }
}
export function generatedOffsets(kind:KineticKind,part:number,positions:ArrayLike<number>){
  const out=new Float32Array(positions.length);
  for(let i=0;i<positions.length;i+=3){
    const point=generatedPoint(kind,part,positions[i],positions[i+1],positions[i+2]);
    for(let j=0;j<3;j++)out[i+j]=point[j]-positions[i+j];
  }
  return out;
}
/** 两目标与静止形态形成凸权重；构造时预计算，任意相位可直接求值。 */
export function shapeWeights(kind:KineticKind,raw:number):readonly [number,number]{
  const p=clamp(raw);
  const generation=.78*smooth((p-.30)/.34)*(1-smooth((p-.72)/.28));
  return [deformationPhase(kind,p)*(1-generation),generation];
}
