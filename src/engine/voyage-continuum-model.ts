/** 运行时只解析构建端已有的四条三次曲线端点，不重复携带六章造型数据。 */
export function readContinuumShape(path:string|null|undefined){
  const values=path?.match(/-?\d+(?:\.\d+)?/g)?.map(Number);
  if(values?.length!==32||!values.every(Number.isFinite))return;
  return [0,8,16,24].map(i=>values.slice(i,i+8));
}
const clamp=(p:number)=>Math.max(0,Math.min(1,Number.isFinite(p)?p:0));
/** 对齐整段可见区的进入与离开；无历史帧或方向依赖。 */
export function continuumProgress(top:number,height:number,viewport:number){
  if(![top,height,viewport].every(Number.isFinite)||height<=0||viewport<=0)return 0;
  return clamp((viewport-top)/(viewport+height));
}
export function continuumBetween(from:readonly (readonly number[])[],to:readonly (readonly number[])[],raw:number){
  const p=clamp(raw),e=p*p*(3-2*p),pulse=4*p*(1-p);
  const paths=from.map((a,i)=>{
    const b=to[i];
    const n=a.map((value,j)=>Math.round((value+(b[j]-value)*e)*100)/100);
    return 'M'+n[0]+' '+n[1]+' C'+n.slice(2).join(' ');
  });
  // 光迹跨越整条曲线；以 pathLength=1 表示归一化弧长。
  return {paths,mix:e,pulse,travel:p*1.4-.2};
}
