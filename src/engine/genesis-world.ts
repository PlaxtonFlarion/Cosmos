import type {BrandKind} from './brand-timeline.ts';

/** 创世场域：尺度、展开、深度及实体光幕强度；与雕塑同相位，无墙钟状态。 */
const profiles={
  orbit:[1.18,.48,.85,.62],light:[1.08,.76,.72,.76],time:[.92,.54,.98,.56],
  space:[1.30,.62,.92,.66],mind:[1.04,.84,.68,.72],connection:[1.24,.68,.80,.70],
} as const satisfies Record<BrandKind,readonly [number,number,number,number]>;
const clamp=(p:number)=>Math.max(0,Math.min(1,Number.isFinite(p)?p:0));
export function worldForm(kind:BrandKind,raw:number):[number,number,number,number]{
  const p=clamp(raw),s=p*p*(3-2*p),[scale,spread,depth,light]=profiles[kind];
  return [scale*(1.08-.08*s),spread*(.42+.58*s),depth,light*(.62+.38*4*p*(1-p))];
}
export const worldLandmarkCount=56;
const tau=2*Math.PI;
/** 七组八点具有稳定身份：轨道、光束、切片、织带、分支、双星节点。
 * 真实三维坐标参与原有深度测试，而非屏幕空间装饰点。
 */
export function worldLandmark(kind:BrandKind,index:number,raw:number):[number,number,number]{
  const p=clamp(raw),s=p*p*(3-2*p),g=Math.floor(index/8),t=(index%8)/7;
  const u=t*2-1,azimuth=(index%8)*tau/8;
  switch(kind){
    case 'orbit':{
      const angle=azimuth+g*.86+s*.62,r=1.18+g*.23+.18*(1-s);
      return [r*Math.cos(angle),r*.64*Math.sin(angle),.9*Math.sin(angle)+g*.22-.66];
    }
    case 'light':{
      const fan=(g-3)*(.12+.16*s);
      return [u*1.8+.38,fan*(1.2+t*2.1),-.95+g*.28+t*.58];
    }
    case 'time':{
      const angle=azimuth,r=1.05+g*.05;
      return [r*Math.cos(angle)+(g-3)*(.19+.12*s),r*.75*Math.sin(angle), (g-3)*.48];
    }
    case 'space':{
      const v=(g-3)/3;
      return [u*2.15,v*1.18+.25*Math.sin(u*3+v*2+s*tau),.95*Math.sin(u*2.2+v*2.8)*(.4+.6*s)];
    }
    case 'mind':{
      const angle=g*tau/7+s*.22,r=.78+t*1.85;
      return [r*Math.cos(angle),r*.76*Math.sin(angle),.75*Math.sin(t*Math.PI+g*.74)];
    }
    case 'connection':{
      if(g===6)return [(t<.5?-1:1)*(1.45-.22*s)*(1-s)+u*1.4*s,.26*Math.sin(t*Math.PI)*s,-.6+.8*t];
      const sign=g<3?-1:1,angle=azimuth+g*.75+s*sign*.5,r=.48+(g%3)*.25;
      return [sign*(1.45-.22*s)+r*Math.cos(angle),r*.82*Math.sin(angle),.8*Math.sin(angle)+sign*.42];
    }
  }
}
/** 融合沿相同点身份插值，端点直接写入，复用固定长度缓冲区。 */
export function writeWorldLandmarks(out:Float32Array,kind:BrandKind,progress:number,target?:BrandKind,rawMix=0){
  const mix=target?clamp(rawMix):0;
  for(let i=0;i<worldLandmarkCount;i++){
    const a=worldLandmark(kind,i,progress);
    if(target&&mix>0){
      const b=worldLandmark(target,i,1);
      for(let k=0;k<3;k++)out[i*3+k]=mix===1?b[k]:a[k]+(b[k]-a[k])*mix;
    }else out.set(a,i*3);
  }
}
