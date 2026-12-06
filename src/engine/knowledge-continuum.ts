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
