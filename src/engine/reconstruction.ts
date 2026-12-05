import { emptyLedger, ledgerTransition, resolveUnknown, type LedgerState } from './effect-ledger.ts';

/** 恢复决策只依赖本地持久化记录和权威证据，不读取外部效果计数。 */
export type RecoveryEvidence='unavailable'|'committed'|'absent-and-quiescent';
export type RecoveryDecision='publish'|'hold'|'confirm'|'retry'|'complete';
type LocalRecord=Pick<LedgerState,'business'|'outbox'|'ledger'|'receipt'>;
export function decideRecovery(local:LocalRecord,evidence:RecoveryEvidence):RecoveryDecision{
  if(local.ledger==='complete')return 'complete';
  if(local.outbox==='pending')return 'publish';
  if(local.ledger!=='prepared')return 'hold';
  if(evidence==='committed')return 'confirm';
  if(evidence==='absent-and-quiescent')return 'retry';
  return 'hold';
}
const advance=(s:LedgerState,event:Parameters<typeof ledgerTransition>[1])=>ledgerTransition(s,event,'reconcile');
const committed=advance(emptyLedger,'commit');
const prepared=advance(committed,'dispatch');
const applied=advance(prepared,'lost');
const observed=resolveUnknown(applied,'reconcile',true);
const complete=advance(observed,'record');

/** 崩溃后丢弃内存回执；效果次数仅是教学观察者拥有的外部真实值。 */
export function restartLedger(state:LedgerState):LedgerState{
  return state.ledger==='prepared'?{...state,receipt:'unknown'}:state;
}
export const recoveryCases=[
  {id:'before-publish',title:'事务提交后中断',description:'业务与 Outbox 已持久化，尚未开始发布。',state:committed,proof:'unavailable'},
  {id:'before-effect',title:'准备记录后中断',description:'请求尚未产生外部效果；恢复者不能单凭准备记录断定未执行。',state:prepared,proof:'absent-and-quiescent'},
  {id:'after-effect',title:'效果提交后中断',description:'实际效果已发生，但回执没有到达；本地记录与上一场景相同。',state:applied,proof:'committed'},
  {id:'before-record',title:'回执落盘前中断',description:'回执曾到达内存，尚未持久化便崩溃；重启后仍需重新取得证据。',state:observed,proof:'committed'},
  {id:'after-record',title:'确认落盘后中断',description:'完成记录已经持久化；重启后无须再次执行。',state:complete,proof:'committed'},
] as const satisfies readonly {id:string;title:string;description:string;state:LedgerState;proof:RecoveryEvidence}[];

export function recover(state:LedgerState,evidence:RecoveryEvidence){
  const decision=decideRecovery(state,evidence);
  let next=state;
  if(decision==='hold'&&state.ledger==='prepared')next=resolveUnknown(state,'reconcile',false);
  if(decision==='confirm')next=advance(resolveUnknown(state,'reconcile',true),'record');
  // 只有可信的未执行证明与旧请求已静止，才允许这个教学重试；
  // 本镜头假设新请求成功且返回可持久化回执，不承诺现实中的重试一定成功。
  if(decision==='retry')next=advance({...state,queries:state.queries+1,retries:state.retries+1,effects:state.effects+1,receipt:'observed'},'record');
  // publish 是恢复发布的决策，不把重新发布误作外部效果成功。
  return {decision,state:next};
}
export function recoveryFrames(){
  return recoveryCases.map(c=>{
    const restored=restartLedger(c.state);
    return {...c,restored,unknown:recover(restored,'unavailable'),verified:recover(restored,c.proof)};
  });
}
export const recoveryLabels:Record<RecoveryDecision,string>={
  publish:'恢复 Outbox 发布',hold:'保留未决 / 停止重放',confirm:'核对并持久化',retry:'证明安全后重试',complete:'已完成 / 不再执行',
};
