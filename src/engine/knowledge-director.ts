import {knowledgeChronologies,chronologyChange,type ChronologyKind} from './knowledge-continuum.ts';

/** 电影时间只用于阅读节奏，不表示真实服务耗时。每个历史事件先停留，再向下一事件过渡。 */
import type {DirectorCue} from './knowledge-director-clock.ts';
export {directorDuration,directorPosition,directorElapsed,type DirectorCue} from './knowledge-director-clock.ts';
export function directorTrack(kind:ChronologyKind):readonly DirectorCue[]{
  const frames=knowledgeChronologies[kind];
  let start=0;
  return frames.map((frame,i)=>{
    const {signals}=chronologyChange(frames[i-1],frame);
    // 未知结果与断线需要较长阅读停留；多信号事件同样保留充分观察时间。
    const hold=i===0?1000:signals.includes('effect')||signals.includes('disconnect')?1800:signals.length>1?1600:1200;
    const travel=i===frames.length-1?0:signals.length?1100:850;
    const cue={frameId:frame.id,start,hold,travel};
    start+=hold+travel;
    return cue;
  });
}
