/** 无 DOM、无工程事实依赖的电影时钟；构建端与播放端共享同一相位契约。 */
export type DirectorCue=Readonly<{frameId:string;start:number;hold:number;travel:number}>;

export function directorDuration(track:readonly DirectorCue[]){
  const last=track.at(-1);
  return last?last.start+last.hold+last.travel:0;
}

/** 停留时相位固定；过渡期间相位严格低于下一事件边界。
 * 最终停留之后才结束播放；历史事实始终由相位整数部分决定。
 */
export function directorPosition(track:readonly DirectorCue[],raw:number){
  if(!track.length)throw new RangeError('时间导演至少需要一个事件');
  const duration=directorDuration(track);
  const elapsed=Math.max(0,Math.min(duration,Number.isFinite(raw)?raw:0));
  let index=track.length-1;
  while(index>0&&elapsed<track[index].start)index--;
  const cue=track[index],local=elapsed-cue.start;
  const phase=index+(cue.travel?Math.min(1,Math.max(0,(local-cue.hold)/cue.travel)):0);
  return {elapsed,phase,index,frameId:cue.frameId,holding:local<cue.hold,finished:elapsed===duration};
}

/** 手动定位反解为导演时钟：整数事件从完整停留开始，连续相位原位接管。 */
export function directorElapsed(track:readonly DirectorCue[],raw:number){
  if(!track.length)throw new RangeError('时间导演至少需要一个事件');
  const p=Math.max(0,Math.min(track.length-1,Number.isFinite(raw)?raw:0));
  const i=Math.floor(p),cue=track[i],fraction=p-i;
  return cue.start+(fraction?cue.hold+fraction*cue.travel:0);
}
