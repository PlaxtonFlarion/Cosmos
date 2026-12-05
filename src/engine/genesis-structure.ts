import type {BrandKind} from './brand-timeline.ts';
import {worldLandmark} from './genesis-world.ts';

/** 每个世界 7 组空间结构，8 段固定身份。闭环与开放结构共用一个索引拓扑。 */
export const structureSegments=56,structureVertices=structureSegments*4,structureIndices=structureSegments*6;
type Point=[number,number,number];
const tau=Math.PI*2;
const clamp=(v:number)=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
const ease=(v:number)=>{const p=clamp(v);return p*p*(3-2*p);};

/** 全部造型来自天体轨道、晶体、几何结构与能量场，不引入人物、动物或生物轮廓。 */
function section(kind:BrandKind,group:number,point:number,p:number):[Point,Point]{
  const c=worldLandmark(kind,group*8+point,p),s=ease(p),t=point/7;
  const azimuth=point*tau/8;
  let width=.10,x=0,y=1,z=0;
  switch(kind){
    case 'orbit':{
      const angle=azimuth+group*.86+s*.62;
      width=(.10+group*.012)*(.65+.35*s);x=Math.cos(angle);y=.64*Math.sin(angle);z=.18*Math.sin(angle);
      break;
    }
    case 'light':
      width=(.07+.065*t)*(.55+.45*s);x=.08*(group-3);y=.78;z=.52;
      break;
    case 'time':
      width=.085+.055*s;x=.18*Math.cos(azimuth);y=.18*Math.sin(azimuth);z=1;
      break;
    case 'space':
      width=.13+.065*s;x=0;y=1;z=.48*Math.cos(t*tau+group*.5+s);
      break;
    case 'mind':{
      const angle=group*tau/7+s*.22;
      width=(.045+.14*t)*(.5+.5*s);x=-Math.sin(angle);y=.76*Math.cos(angle);z=.30*Math.sin(t*Math.PI);
      break;
    }
    case 'connection':{
      if(group===6){width=.07+.09*s;y=1;z=.35;}
      else{
        const sign=group<3?-1:1,angle=azimuth+group*.75+s*sign*.5;
        width=.075+.03*(group%3);x=Math.cos(angle);y=.82*Math.sin(angle);z=.24*Math.sin(angle);
      }
      break;
    }
  }
  const k=width/Math.hypot(x,y,z),offset=[x*k,y*k,z*k];
  return [c.map((v,i)=>v-offset[i]) as Point,c.map((v,i)=>v+offset[i]) as Point];
}
function opacity(kind:BrandKind,group:number,segment:number,p:number){
  const closed=kind==='orbit'||kind==='time'||(kind==='connection'&&group<6);
  if(segment===7&&!closed)return 0;
  // 双星桥的中央缺口必须随连接建立才出现，不以提前绘制的半透明长线伪造连通。
  if(kind==='connection'&&group===6&&segment===3)return ease((p-.30)/.55);
  return .52+.48*ease(p);
}
export function structureTopology(){
  const index=new Uint16Array(structureIndices),across=new Float32Array(structureVertices);
  for(let i=0;i<structureSegments;i++){
    const v=i*4;index.set([v,v+1,v+2,v+1,v+3,v+2],i*6);
    across.set([0,1,0,1],v);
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
      const next=(i+1)%8,id=group*8+i,base=id*4;
      const a=opacity(kind,group,i,p),b=target?opacity(target,group,i,1):a;
      strength.fill(mix===1?b:a+(b-a)*mix,base,base+4);
      for(let side=0;side<4;side++){
        const point=side<2?i:next,k=side%2,v=from[point][k],w=to?.[point][k];
        for(let j=0;j<3;j++)positions[(base+side)*3+j]=w?mix===1?w[j]:v[j]+(w[j]-v[j])*mix:v[j];
      }
    }
  }
}
