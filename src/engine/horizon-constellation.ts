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
