import type {BrandKind} from './brand-timeline.ts';
import {worldLandmark} from './genesis-world.ts';

/** 每个世界 7 组空间结构，8 段固定身份。闭环与开放结构共用一个索引拓扑。 */
export const structureSegments=56,structureSectionSize=4,structureStride=8,structureVertices=structureSegments*structureStride,structureIndices=structureSegments*24;
type Point=[number,number,number];
const tau=Math.PI*2;
const clamp=(v:number)=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
const ease=(v:number)=>{const p=clamp(v);return p*p*(3-2*p);};

/** 全部造型来自天体轨道、晶体、几何结构与能量场，不引入人物、动物或生物轮廓。 */
function section(kind:BrandKind,group:number,point:number,p:number):Point[]{
  const c=worldLandmark(kind,group*8+point,p),s=ease(p),t=point/7;
  const azimuth=point*tau/8;
  let width=.10,rise=.10,under=.35,bias=0,x=0,y=1,z=0;
  switch(kind){
    case 'orbit':{
      const angle=azimuth+group*.86+s*.62;
      width=(.12+group*.014)*(.65+.35*s);rise=(.05+.13*(1-group/7))*(.6+.4*s);under=.45;bias=.24*Math.cos(azimuth*2);x=Math.cos(angle);y=.64*Math.sin(angle);z=.18*Math.sin(angle);
      break;
    }
    case 'light':
      width=(.08+.07*t)*(.55+.45*s);rise=(.045+.16*t)*(.45+.55*s);under=.72;bias=.4*(group-3)/3;x=.08*(group-3);y=.78;z=.52;
      break;
    case 'time':
      width=.10+.07*s;rise=.07+.09*(group%2);under=.86;bias=.35*Math.sin(azimuth);x=.18*Math.cos(azimuth);y=.18*Math.sin(azimuth);z=1;
      break;
    case 'space':
      width=.15+.07*s;rise=.035+.095*(.5+.5*Math.cos(t*tau+group*.7+s));under=.40;bias=.48*Math.sin(t*tau+group*.7+s);x=0;y=1;z=.48*Math.cos(t*tau+group*.5+s);
      break;
    case 'mind':{
      const angle=group*tau/7+s*.22;
      width=(.06+.16*t)*(.5+.5*s);rise=(.06+.17*t*t)*(.45+.55*s);under=.48;bias=.22*Math.cos(group*tau/7);x=-Math.sin(angle);y=.76*Math.cos(angle);z=.30*Math.sin(t*Math.PI);
      break;
    }
    case 'connection':{
      if(group===6){width=.07+.11*s;rise=.045+.07*s;under=.72;y=1;z=.35;}
      else{
        const sign=group<3?-1:1,angle=azimuth+group*.75+s*sign*.5;
        width=.09+.035*(group%3);rise=.07+.075*(group%3);under=.60;bias=sign*.24;x=Math.cos(angle);y=.82*Math.sin(angle);z=.24*Math.sin(angle);
      }
      break;
    }
  }
  // 截面有真实厚度：左右边缘、非对称脊线与底面。天体环、色散晶体、
  // 时间窗框、折叠织带、几何塔脊和双星桥采用不同宽高比。
  const k=width/Math.hypot(x,y,z),offset=[x*k,y*k,z*k];
  const closed=kind==='orbit'||kind==='time'||(kind==='connection'&&group<6);
  const prev=worldLandmark(kind,group*8+(closed?(point+7)%8:Math.max(0,point-1)),p);
  const next=worldLandmark(kind,group*8+(closed?(point+1)%8:Math.min(7,point+1)),p);
  const dx=next[0]-prev[0],dy=next[1]-prev[1],dz=next[2]-prev[2];
  const n:Point=[dy*z-dz*y,dz*x-dx*z,dx*y-dy*x];
  const length=Math.hypot(...n);
  // 保留稳定的截面朝向；退化切线时用与宽轴垂直的确定性备用轴。
  if(length<1e-7){
    const axis=Math.abs(z)<.8?[0,0,1]:[1,0,0];
    n[0]=y*axis[2]-z*axis[1];n[1]=z*axis[0]-x*axis[2];n[2]=x*axis[1]-y*axis[0];
  }
  const h=rise/Math.hypot(...n);
  return [c.map((v,i)=>v-offset[i]) as Point,
    c.map((v,i)=>v+offset[i]*bias+n[i]*h) as Point,
    c.map((v,i)=>v+offset[i]) as Point,
    c.map((v,i)=>v-n[i]*h*under) as Point];
}
function opacity(kind:BrandKind,group:number,segment:number,p:number){
  const closed=kind==='orbit'||kind==='time'||(kind==='connection'&&group<6);
  if(segment===7&&!closed)return 0;
  // 双星桥的中央缺口必须随连接建立才出现，不以提前绘制的半透明长线伪造连通。
  if(kind==='connection'&&group===6&&segment===3)return ease((p-.30)/.55);
  return .52+.48*ease(p);
}
export function structureTopology(steps=1){
  const index=new Uint16Array(structureIndices*steps),across=new Float32Array(structureVertices*steps);
  for(let i=0;i<structureSegments*steps;i++){
    const v=i*structureStride;
    for(let face=0;face<structureSectionSize;face++){
      const next=(face+1)%structureSectionSize,a=v+face,b=v+next,c=a+structureSectionSize,d=b+structureSectionSize;
      index.set([a,b,c,b,d,c],i*24+face*6);
    }
    across.set([0,.5,1,.5,0,.5,1,.5],v);
  }
  return {index,across};
}
/** 稳定的顶点身份；跨世界混合边界而非重新求法向，端点精确。 */
export function writeWorldStructure(positions:Float32Array,strength:Float32Array,kind:BrandKind,raw:number,target?:BrandKind,rawMix=0){
  const p=clamp(raw),mix=target?clamp(rawMix):0;
  for(let group=0;group<7;group++){
    const from=Array.from({length:8},(_,i)=>section(kind,group,i,p));
    const to=target&&mix>0?Array.from({length:8},(_,i)=>section(target,group,i,1)):undefined;
    for(let i=0;i<8;i++){
      const next=(i+1)%8,id=group*8+i,base=id*structureStride;
      const a=opacity(kind,group,i,p),b=target?opacity(target,group,i,1):a;
      strength.fill(mix===1?b:a+(b-a)*mix,base,base+structureStride);
      for(let side=0;side<structureStride;side++){
        const point=side<structureSectionSize?i:next,k=side%structureSectionSize,v=from[point][k],w=to?.[point][k];
        for(let j=0;j<3;j++)positions[(base+side)*3+j]=w?mix===1?w[j]:v[j]+(w[j]-v[j])*mix:v[j];
      }
    }
  }
}
