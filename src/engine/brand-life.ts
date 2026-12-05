import {assemblyPose,type KineticKind,type PartPose} from './brand-kinetics.ts';

/** 六章独立的能量传导与形态律动；由叙事相位求值，不积分墙钟时间。 */
export type LifeState=[phase:number,strength:number,bands:number,direction:number];
const profiles={
  orbit:[2,.72,3,-1],light:[3,.92,2,1],time:[1.5,.62,4,-1],
  space:[2.5,.80,5,1],mind:[3.5,.85,3,1],connection:[2,.88,2,-1],
} as const satisfies Record<KineticKind,readonly [number,number,number,number]>;
const clamp=(p:number)=>Math.max(0,Math.min(1,Number.isFinite(p)?p:0));
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
const tau=Math.PI*2;

export function lifeState(kind:KineticKind,raw:number):LifeState{
  const p=clamp(raw),[cycles,amplitude,bands,direction]=profiles[kind];
  const envelope=smooth((p-.24)/.28)*(1-smooth((p-.78)/.22));
  return [p*cycles,amplitude*envelope,bands,direction];
}

/** 同一相位同时驱动真实部件矩阵与表面能量流。只改变局部姿态，不迁移父空间锚点。 */
export function livingPose(kind:KineticKind,index:number,progress:number,life=lifeState(kind,progress)):PartPose{
  const base=assemblyPose(kind,index,progress);
  const [phase,strength,,direction]=life;
  if(strength===0)return base;
  const wave=(offset:number)=>strength*Math.sin(tau*(phase*direction+offset));
  const w=wave(index*.23),q=wave(index*.23+.25);
  let rx=0,ry=0,rz=0,scale=1,axis=0;
  switch(kind){
    case 'orbit':
      // 反相轨道进动，晶核独立旋转。
      rx=index===2?0:(index===0?1:-1)*wave(0)*.16;
      ry=index===2?q*.24:0;scale=1+w*.06;break;
    case 'light':
      // 光谱晶片沿序列依次张合。
      ry=w*.16;rz=index<2?q*.07:w*.21;scale=1+q*.07;break;
    case 'time':
      // 错层时窗的节拍差，时间切片沿深度轴压缩。
      ry=index===3?w*.24:q*.09;scale=1+w*.055;axis=1;break;
    case 'space':
      // 外织结与内环反相扭转，截面等体积涨缩。
      rz=(index===0?1:-1)*wave(0)*.18;scale=1+w*.095;break;
    case 'mind':
      // 三个晶柱依次偏转，边界与中心回响。
      rx=q*.12;rz=index===0?-w*.11:w*.16;scale=1+w*.07;break;
    case 'connection':
      // 双星各自进动；桥轴旋转、长度与位置必须保持解析约束。
      if(index!==2){ry=w*.14;rz=q*.12;}
      scale=1+w*.065;axis=2;break;
  }
  const [x,y,z]=base.scale,[a,b,c]=base.rotation;
  return {position:base.position,rotation:[a+rx,b+ry,c+rz],
    scale:axis===2?[x,y*scale,z/scale]:axis===1?[x*scale,y,z/scale]:[x*scale,y/scale,z]};
}
