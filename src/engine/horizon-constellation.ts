/** 瞬息星座仅使用 Horizon 活动渲染时间；相位边界保持零亮度，不引入独立时钟。 */
export function horizonConstellationAt(time:number,reducedMotion=false):[number,number,number] {
  if(reducedMotion||!Number.isFinite(time)||time<6)return [0,0,0];
  const cycle=(time-6)%36;
  const group=cycle<18?0:1;
  const local=cycle-group*18;
  const smooth=(v:number)=>{const x=Math.max(0,Math.min(1,v));return x*x*(3-2*x);};
  // 三秒生长、三秒驻留、三秒消隐，其余时间只保留基础星野。
  return [group,smooth(local/3),smooth(local/1.5)*(1-smooth((local-6)/3))];
}

/** 低频天象只占用星座静默期，沿活动时间推进，减少动效完全关闭。 */
export function horizonEventAt(time:number,reducedMotion=false):[number,number,number]{
  if(reducedMotion||!Number.isFinite(time)||time<16)return [0,0,0];
  const cycle=time%108;
  const start=cycle<36?16:cycle<89?36:89;
  const local=cycle-start;
  if(local<=0||local>=3)return [0,0,0];
  const smooth=(v:number)=>{const x=Math.max(0,Math.min(1,v));return x*x*(3-2*x);};
  const side=(Math.floor(time/108)+Number(start===36))%2;
  return [local/3,smooth(local/.7)*smooth((3-local)/.9),side];
}
