/** 等距关键帧定位与平滑插值，场景自行决定几何和可见性。 */
export function narrativeProgress(progress: number, count: number) {
  if (!Number.isInteger(count) || count < 2) throw new RangeError('至少需要两个关键帧');
  const value = Number.isNaN(progress) ? 0 : Math.max(0, Math.min(1, progress));
  const position = value * (count - 1);
  const index = Math.min(Math.floor(position), count - 2);
  const fraction = position - index;
  const blend = fraction * fraction * (3 - 2 * fraction);
  return { index, stageIndex: Math.round(position), mix: (from: number, to: number) => from + (to - from) * blend };
}

/** 固定身份的相邻关键帧：共用原有插值曲线，不复制几何或预设。
 * 回调只读取两个相邻关键帧，静态构建与浏览器端共享同一映射。
 */
export function sampleNarrativeTrack<S extends string,T>(stages:readonly S[],read:(stage:S,index:number)=>T,progress:number){
  const {index,stageIndex,mix}=narrativeProgress(progress,stages.length);
  return {stage:stages[stageIndex],a:read(stages[index],index),b:read(stages[index+1],index+1),mix};
}

/** 固定数值字段共享同一插值契约；几何数组仍由各场域独立处理。 */
export function mixSceneFields<T,K extends keyof T>(a:T,b:T,mix:(from:number,to:number)=>number,keys:readonly K[]):{[P in K]:number}{
  const out={} as {[P in K]:number};
  for(const key of keys)out[key]=mix(a[key] as number,b[key] as number);
  return out;
}
