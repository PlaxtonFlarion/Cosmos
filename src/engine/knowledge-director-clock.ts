/** 无 DOM、无工程事实依赖的电影时钟；构建端与播放端共享同一相位契约。 */
export type DirectorCue=Readonly<{frameId:string;start:number;hold:number;travel:number}>;
export function directorDuration(track:readonly DirectorCue[]){
  const last=track.at(-1);
  return last?last.start+last.hold+last.travel:0;
}
const clamp=(raw:number,max:number)=>Math.max(0,Math.min(max,Number.isFinite(raw)?raw:0));

/** 热路径只返回连续相位；不分配证据对象，不提前越过离散事件边界。 */
export function directorPhase(track:readonly DirectorCue[],raw:number){
  if(!track.length)throw new RangeError('时间导演至少需要一个事件');
  const elapsed=clamp(raw,directorDuration(track));
  let index=track.length-1;
  while(index>0&&elapsed<track[index].start)index--;
  const {start,hold,travel}=track[index];
  return index+(travel?Math.min(1-1e-12,Math.max(0,(elapsed-start-hold)/travel)):0);
}

/** 完整观察信息供模型测试与证据工具使用，浏览器只需要 phase。 */
export function directorPosition(track:readonly DirectorCue[],raw:number){
  const duration=directorDuration(track),elapsed=clamp(raw,duration);
  const phase=directorPhase(track,elapsed),index=Math.floor(phase),cue=track[index];
  return {elapsed,phase,index,frameId:cue.frameId,holding:elapsed-cue.start<cue.hold,finished:elapsed===duration};
}

/** 手动定位反解为导演时钟：整数事件从完整停留开始，连续相位原位接管。 */
export function directorElapsed(track:readonly DirectorCue[],raw:number){
  if(!track.length)throw new RangeError('时间导演至少需要一个事件');
  const p=clamp(raw,track.length-1),i=Math.floor(p),cue=track[i],fraction=p-i;
  return cue.start+(fraction?cue.hold+fraction*cue.travel:0);
}
