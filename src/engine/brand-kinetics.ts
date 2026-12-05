/** 六章实体编舞。坐标为父空间，角度为弧度；只由进度决定，不积分时间。 */
export type KineticKind='orbit'|'light'|'time'|'space'|'mind'|'connection';
type Vec=readonly [number,number,number];
export type PartPose={position:Vec;rotation:Vec;scale:Vec};
export const kineticPartCounts={orbit:3,light:6,time:4,space:2,mind:5,connection:4} as const;
const clamp=(p:number)=>Math.max(0,Math.min(1,Number.isFinite(p)?p:0));
const ease=(p:number)=>{const t=clamp(p);return t*t*(3-2*t);};
const window=(p:number,a:number,b:number)=>ease((p-a)/(b-a));
const pulse=(p:number,a:number,b:number,c:number)=>window(p,a,b)*(1-window(p,b,c));
const pose=(position:Vec=[0,0,0],rotation:Vec=[0,0,0],scale:Vec=[1,1,1]):PartPose=>({position,rotation,scale});

/** 实际绕父空间 X 轴的铰链折叠，固定支点而不是绕自身中心空转。 */
export function hingeX(center:Vec,arm:number,delta:number):Vec {
  return [center[0],center[1]+arm*(1-Math.cos(delta)),center[2]-arm*Math.sin(delta)];
}
export function kineticPose(kind:KineticKind,index:number,raw:number):PartPose {
  const p=clamp(raw);
  switch(kind){
    case 'orbit':{
      // 两条轨道先分离、反向进动，再围绕稳定核心锁定。
      const lock=window(p,.35,.92),sweep=pulse(p,.25,.58,.94);
      if(index===2)return pose([0,0,0],[0,Math.PI*window(p,.16,.92),0]);
      const side=index===0?1:-1;
      const z=side*(.27*(1-lock)+.15*sweep);
      return index===0?pose([0,0,z],[1.08-.75*(1-lock)+.35*sweep,-.48+.42*sweep,.7-1.55*(1-lock)],[1+.12*sweep,1-.13*sweep,1]):pose([0,0,z],[-.72+.55*(1-lock)-.34*sweep,.17+.68*(1-lock),-.5+1.65*(1-lock)],[1-.09*sweep,1+.14*sweep,1]);
    }
    case 'light':{
      // 棱镜先转向光源，四个晶片依次打开成光谱扇面。
      const lock=window(p,.25,.93),flare=pulse(p,.33,.61,.95);
      if(index===0)return pose([0,0,0],[.16+.3*flare,.55-1.35*(1-lock),-.17-.2*flare]);
      if(index===1)return pose([0,0,-.28*(1-lock)],[.7+.45*flare,.27,.8-1.4*(1-lock)],[1+.12*flare,1-.1*flare,1]);
      const i=index-2,open=window(p,.32+i*.055,.90+i*.025),fan=pulse(p,.40+i*.035,.64+i*.025,.96);
      const angle=-.65+i*.43+(1-open)*(.55-i*.31)-fan*.18;
      const distance=.48+.68*open+.18*fan;
      return pose([Math.cos(angle)*distance,Math.sin(angle)*distance,-.08+i*.13-.38*(1-open)],[.3+.7*(1-open),.8+i*.27-1.2*(1-open),-angle+.4*fan]);
    }
    case 'time':{
      // 三个时窗以不同时间窗翻开；外侧支点固定，最后对齐为错层切片。
      if(index===3){const t=window(p,.25,.95),rise=pulse(p,.32,.58,.96);return pose([-.81+1.62*t,.38-.76*t,.46+.24*rise],[0,3*t,0]);}
      const side=index-1,unfold=window(p,.28+index*.06,.88+index*.035);
      const fold=(side===0?.66:-side*1.24)*(1-unfold);
      const center:Vec=[side*.57,side*(-.28),side*.33];
      return pose(hingeX(center,side===0?.42:side*.48,fold),[.28+fold,-.31,-.30+side*.10]);
    }
    case 'space':{
      // 三叶织结沿深度展开，内环从背面穿过中心区域；不重建曲面。
      const lock=window(p,.32,.94),thread=pulse(p,.30,.60,.94);
      if(index===0)return pose([0,0,-.12*thread],[1.13-.95*(1-lock),-.35+.65*thread,.50-1.1*(1-lock)],[1+.16*thread,1-.20*thread,1+.13*thread]);
      const crossing=window(p,.34,.77),settle=window(p,.77,.97);
      return pose([.26*thread,-.18*thread,-.12-.52*(1-crossing)+.48*crossing*(1-settle)],[-.33-1.15*(1-lock),.82+.72*thread,-.42+1.45*(1-lock)],[1-.22*thread,1-.22*thread,1]);
    }
    case 'mind':{
      // 三个信号晶柱依次翻转、沿径向收束；中心晶核与边界独立运动。
      const lock=window(p,.34,.95),gate=pulse(p,.32,.64,.96);
      if(index===0)return pose([0,0,0],[.24+.62*gate,-.2,.8-1.1*(1-lock)],[1+.16*gate,1+.16*gate,1]);
      if(index===4)return pose([0,0,0],[.8*lock,2*lock,0]);
      const i=index-1,choose=window(p,.28+i*.075,.88+i*.035),turn=pulse(p,.36+i*.04,.63+i*.025,.96);
      const angle=Math.PI/2+i*2*Math.PI/3+.55-.95*(1-choose);
      const radius=.76+.40*(1-choose)+.12*turn;
      return pose([Math.cos(angle)*radius,Math.sin(angle)*radius,-.13+i*.09+.28*turn],[.25+.88*(1-choose),1.2+i*.3-1.1*(1-choose),angle-Math.PI/2+.48*turn]);
    }
    case 'connection':{
      // 双星先向彼此转向，再伸展连接桥；信号沿弧形路线单独前行。
      const approach=window(p,.26,.78),lock=window(p,.48,.95),gap=.54+.48*(1-approach),arc=pulse(p,.31,.61,.94);
      if(index===0)return pose([-gap,.18+.14*(1-approach),-.06-.20*arc],[.32+.42*arc,-.3-.8*(1-lock),-.5+.72*(1-lock)]);
      if(index===1)return pose([gap,-.18-.14*(1-approach),.13+.20*arc],[-.37-.42*arc,.42+.8*(1-lock),.55-.72*(1-lock)]);
      if(index===2){const extend=window(p,.45,.91);return pose([0,0,-.15*(1-extend)],[.15+.4*arc,-.4,.4*lock],[.28+.64*extend,.85,1]);}
      const t=window(p,.48,.97),bow=pulse(p,.48,.73,.97);
      return pose([-gap+2*gap*t,.18-.36*t+.22*bow,.36+.24*bow],[0,4*t,0]);
    }
  }
}

/** 双星桥的轴线由两端当前中心确定，而不是独立插值。成形缩放仍由表面出生阶段负责。 */
export function assemblyPose(kind:KineticKind,index:number,raw:number):PartPose{
  const base=kineticPose(kind,index,raw);
  if(kind!=='connection'||index!==2)return base;
  const a=kineticPose(kind,0,raw).position,b=kineticPose(kind,1,raw).position;
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],length=Math.hypot(dx,dy,dz);
  return pose([(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5],
    [0,Math.atan2(-dz,dx),Math.asin(dy/length)],[length/1.5,base.scale[1],base.scale[2]]);
}
