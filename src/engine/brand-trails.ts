import { writeMorphParticle } from './brand-morph.ts';
import type { BrandKind } from './brand-choreography.ts';

export const trailCount=48;
export const trailSegments=6;
export const trailVertices=trailCount*trailSegments*2;
const spans={orbit:.24,light:.17,time:.11,space:.28,mind:.19,connection:.22} as const;
const clamp=(v:number)=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));

/** 光迹属于当前构图中的解析路径片段，不累计历史帧；反向拖动也完全可重现。 */
export function trailOpacity(gather:number,dust:number){
  const t=clamp(gather);
  return t===0||t===1?0:Math.sin(Math.PI*t)**.8*clamp(dust);
}

/** 固定线段槽位，尾端淡出，头端连接实际粒子。 */
export function trailWeights(){
  const values=new Float32Array(trailVertices);
  for(let i=0;i<trailCount;i++)for(let j=0;j<trailSegments;j++){
    const offset=(i*trailSegments+j)*2;
    values[offset]=(j/trailSegments)**1.5;
    values[offset+1]=((j+1)/trailSegments)**1.5;
  }
  return values;
}
export function writeMorphTrail(out:Float32Array,slot:number,kind:BrandKind,origin:readonly [number,number,number],tx:number,ty:number,tz:number,gather:number,index:number){
  const end=clamp(gather);
  const span=spans[kind];
  const start=Math.max(0,end-span);
  const offset=slot*trailSegments*6;
  for(let j=0;j<trailSegments;j++){
    const a=start+(end-start)*j/trailSegments;
    const b=j===trailSegments-1?end:start+(end-start)*(j+1)/trailSegments;
    writeMorphParticle(out,offset+j*6,kind,origin,tx,ty,tz,a,index);
    writeMorphParticle(out,offset+j*6+3,kind,origin,tx,ty,tz,b,index);
  }
}
