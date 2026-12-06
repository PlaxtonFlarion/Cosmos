import {knowledgeChronologies,chronologyChange,type ChronologyKind} from './knowledge-continuum.ts';

/** 电影时间只用于阅读节奏，不表示真实服务耗时。每个历史事件先停留，再向下一事件过渡。 */
import type {DirectorCue} from './knowledge-director-clock.ts';
export {directorDuration,directorPosition,directorElapsed,type DirectorCue} from './knowledge-director-clock.ts';
/** 各影片采用独立的阅读节奏；单位毫秒，仅在构建期编排，不代表运行延迟。 */
const rhythm={
  'durable-turn':{hold:1400,travel:950,final:1800,emphasis:{disconnect:2200,attach:1600}},
  outbox:{hold:1300,travel:850,final:2000,emphasis:{delivery:1500,ack:2000}},
  'effect-ledger':{hold:1500,travel:1050,final:2200,emphasis:{commit:1600,prepare:1600,effect:2400,proof:2000,record:1800,ignore:2000}},
} satisfies Record<ChronologyKind,{hold:number;travel:number;final:number;emphasis:Record<string,number>}>;

export function directorTrack(kind:ChronologyKind):readonly DirectorCue[]{
  const frames=knowledgeChronologies[kind];
  const style=rhythm[kind];
  const emphasis:Record<string,number>=style.emphasis;
  let start=0;
  return frames.map((frame,i)=>{
    const {signals}=chronologyChange(frames[i-1],frame);
    // 首帧统一建立阅读基准；关键事实和终幕只延长停留，不改变事件身份。
    const final=i===frames.length-1;
    const hold=i===0?1000:Math.max(final?style.final:style.hold,...signals.map(signal=>emphasis[signal]??0));
    const travel=final?0:style.travel+(signals.length?200:0);
    const cue={frameId:frame.id,start,hold,travel};
    start+=hold+travel;
    return cue;
  });
}
