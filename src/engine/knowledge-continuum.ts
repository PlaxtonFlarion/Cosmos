import {genesisScenes,phaseLabels} from './genesis-order.ts';
import {persistenceTrials} from './persistence-causality.ts';
import {ledgerFrames,receiptLabels,type LedgerState} from './effect-ledger.ts';

type Projection=
  | Readonly<{kind:'turn';gate:string;phase:string;connected:boolean}>
  | Readonly<{kind:'outbox';message:string;accepted:number;confirmed:boolean}>
  | Readonly<{kind:'ledger';state:LedgerState}>;
type Keyframe=Readonly<{id:string;title:string;facts:string;note:string;projection:Projection}>;
/** 只选取合法的单一路径；反事实条件继续独立呈现。连续相位不写入模型。 */
export const knowledgeChronologies={
  'durable-turn':genesisScenes['durable-turn'].map((c,i)=>({
    id:String(i),title:c.title,
    facts:'执行门 '+(c.state.gate??'空闲')+' · '+phaseLabels[c.state.turns.find(t=>t.id===c.state.gate)!.phase]+' · 观察 '+(c.state.connected?'连接':'断开'),
    note:c.explanation,
    projection:{kind:'turn' as const,gate:c.state.gate??'空闲',phase:phaseLabels[c.state.turns.find(t=>t.id===c.state.gate)!.phase],connected:c.state.connected},
  })),
  outbox:persistenceTrials.outbox.map(t=>({id:t.id,title:t.choice,facts:'消息 '+t.values[0]+' · 代理接受 '+t.values[1]+' 次 · '+t.values[2],note:t.note,
    projection:{kind:'outbox' as const,message:t.values[0],accepted:Number(t.values[1]),confirmed:t.flow[1]},
  })),
  'effect-ledger':ledgerFrames().filter(f=>f.id!=='rollback').map(f=>({
    id:f.id,
    projection:{kind:'ledger' as const,state:f.safe},
    title:f.id==='resolve'?'可信核对':f.id==='record'?'持久确认':f.title,
    facts:'实际效果 '+f.safe.effects+' · 回执 '+receiptLabels[f.safe.receipt]+' · 重试 '+f.safe.retries,
    note:f.id==='resolve'?'仅演示取得可信证据的核对路径，不执行盲目重试。':f.id==='record'?'已取得回执落盘，完成记录不代表跨系统 exactly-once。':f.id==='redelivery'?'完成账本阻止重复投递再次产生效果。':f.description,
  })),
} as const satisfies Record<string,readonly Keyframe[]>;
export type ChronologyKind=keyof typeof knowledgeChronologies;

export type ChronologyFrame=typeof knowledgeChronologies[ChronologyKind][number];

/** 只描述历史相邻关键帧的变化，不依赖用户进入该帧的方向。 */
export function chronologyChange(previous:ChronologyFrame|undefined,current:ChronologyFrame){
  const p=current.projection,q=previous?.projection;
  const signals:string[]=[];
  let label='基线',detail='起始证据快照，不代表新执行。';
  if(p.kind==='turn'&&q?.kind==='turn'){
    if(p.connected!==q.connected){
      label=p.connected?'附着':'断线';
      detail=p.connected?'观察连接恢复，仍是原持久轮次。':'观察连接中断，远端执行身份和执行门保持不变。';
      signals.push(p.connected?'attach':'disconnect');
    }
  }else if(p.kind==='outbox'&&q?.kind==='outbox'){
    if(p.accepted>q.accepted)signals.push('delivery');
    if(p.confirmed&&!q.confirmed)signals.push('ack');
    label=signals.includes('ack')?'确认':signals.includes('delivery')?'接受':'无变化';
    detail=signals.includes('ack')?'代理再次接受同一消息，本地确认落盘。':signals.includes('delivery')?'代理已接受消息，但本地没有确认。':'重复唤醒未产生新的代理接受。';
  }else if(p.kind==='ledger'&&q?.kind==='ledger'){
    const a=p.state,b=q.state;
    if(a.business&&!b.business){label='提交';detail='本地业务和 Outbox 原子提交。';signals.push('commit');}
    else if(a.ignored>b.ignored){label='去重';detail='重复投递已被完成账本拦截，不再调用外部工具。';signals.push('ignore');}
    else if(a.deliveries>b.deliveries){label='准备';detail='代理接收消息，消费者登记准备记录。';signals.push('prepare');}
    else if(a.effects>b.effects){label='未知';detail='外部效果已发生，但权威回执仍未知。';signals.push('effect');}
    else if(a.receipt==='observed'&&b.receipt!=='observed'){label='核对';detail='取得可信回执，不重复执行外部效果。';signals.push('proof');}
    else if(a.receipt==='recorded'&&b.receipt!=='recorded'){label='落盘';detail='已有回执与完成账本持久化。';signals.push('record');}
  }
  return {label,detail,signals};
}

/** 焦域只突出本帧涉及的事实边界；背景材质与光照不参与工程状态。 */
export type ChronologyFocus='observer'|'turn'|'channel'|'receipt'|'ledger'|'effect'|'boundary';
export function chronologyFocus(frame:ChronologyFrame,change:ReturnType<typeof chronologyChange>):readonly ChronologyFocus[]{
  const p=frame.projection,s=change.signals;
  if(p.kind==='turn')return s.length?['observer','turn']:['turn'];
  if(p.kind==='outbox')return s.includes('ack')?['channel','receipt']:s.includes('delivery')?['channel']:['receipt'];
  if(s.includes('ignore'))return ['boundary'];
  if(s.includes('effect'))return ['effect','receipt'];
  if(s.includes('proof'))return ['receipt'];
  if(s.includes('prepare'))return ['channel','ledger'];
  return ['ledger'];
}
