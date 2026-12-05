/** 六章独立局部形变：缓存时生成目标曲面，进度只控制有界混合权重。 */
import type { KineticKind } from './brand-kinetics.ts';
const clamp=(v:number)=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
const smooth=(v:number)=>{const p=clamp(v);return p*p*(3-2*p);};
const windows={orbit:[.22,.57,.94],light:[.27,.65,.98],time:[.24,.52,.92],space:[.24,.68,.98],mind:[.31,.61,.96],connection:[.36,.70,.98]} as const;
export function deformationPhase(kind:KineticKind,raw:number){
  const p=clamp(raw),[start,peak,end]=windows[kind];
  return smooth((p-start)/(peak-start))*(1-smooth((p-peak)/(end-peak)));
}
/** 连续坐标场不依赖顶点序号，重复端盖顶点与独立晶面不会出现裂缝。 */
export function deformationOffsets(kind:KineticKind,part:number,positions:ArrayLike<number>){
  const offsets=new Float32Array(positions.length);
  for(let i=0;i<positions.length;i+=3){
    const x=positions[i],y=positions[i+1],z=positions[i+2];
    let dx=0,dy=0,dz=0;
    switch(kind){
      case 'orbit':{
        const sign=part===1?-1:1;
        dx=part===2?.12*y:sign*.16*Math.sin(y*2.8);
        dz=part===2?.12*x:sign*.24*Math.sin(x*2.6+y*.7);break;
      }
      case 'light':{
        dx=.17*y*Math.abs(y);dz=.18*y+.08*x*y;
        if(part===1){dx=.20*y;dz=.21*Math.sin(x*2.8);}break;
      }
      case 'time':{
        dy=(part===1?-1:1)*.13*x*x;dz=.28*Math.tanh(x*2.7)+.10*y;break;
      }
      case 'space':{
        dx=.18*Math.sin(y*3.1+z);dy=-.13*Math.sin(x*2.6);dz=(part===0?.29:.16)*Math.sin(x*3.2-y*2.8);break;
      }
      case 'mind':{
        dx=.18*y*Math.abs(y);dy=part===0?.13*Math.sin(x*3):.12*y;dz=.16*Math.sin(y*2.7+x);break;
      }
      case 'connection':{
        const sign=part===1?-1:1;
        dy=part===2?.26*Math.sin(x*3.8):sign*.16*x*x;dz=part===2?.22*Math.cos(x*3.6):sign*.18*Math.sin(y*3+x);break;
      }
    }
    offsets[i]=dx;offsets[i+1]=dy;offsets[i+2]=dz;
  }
  return offsets;
}
