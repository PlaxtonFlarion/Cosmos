import {emptyLedger,ledgerTransition,resolveUnknown,receiptLabels,type LedgerState,type LedgerEvent} from './effect-ledger.ts';
import {restartLedger,recover} from './reconstruction.ts';

/** 合成的内部计算检查点；输入身份固定，进度与内部快照共同提交。 */
export type Checkpoint=Readonly<{input:string;cursor:number;value:number}>;
export const originCheckpoint:Checkpoint={input:'IN-1',cursor:0,value:0};
export function checkpoint(previous:Checkpoint,input:string,cursor:number,commit:boolean):Checkpoint{
  if(!commit||input!==previous.input||cursor!==previous.cursor+1)return previous;
  return {input,cursor,value:previous.value+cursor};
}
/** Outbox 发布端观察事实：代理接受与本地确认分离。 */
type Publication=Readonly<{message:string;pending:boolean;accepted:number}>;
export const pendingMessage:Publication={message:'MSG-1',pending:true,accepted:0};
export function publish(s:Publication,ack:boolean):Publication{
  if(!s.pending)return s;
  return {...s,accepted:s.accepted+1,pending:!ack};
}
/** 授权绑定完整调用身份与载荷；消费是原子本地门，不执行真实工具。 */
export type Approval=Readonly<{call:string;payload:string;version:number;status:'approved'|'denied'|'consumed';expires:number}>;
export const initialApproval:Approval={call:'CALL-1',payload:'P1',version:1,status:'approved',expires:3};
export function authorize(a:Approval,call:string,payload:string,version:number,now:number){
  if(a.status!=='approved'||a.call!==call||a.payload!==payload||a.version!==version||now>=a.expires)return {approval:a,allowed:false};
  return {approval:{...a,status:'consumed' as const,version:a.version+1},allowed:true};
}
type Trial=Readonly<{id:string;choice:string;result:string;note:string;labels:readonly [string,string,string];values:readonly [string,string,string];flow:readonly [boolean,boolean]}>;
const advance=(s:LedgerState,event:LedgerEvent)=>ledgerTransition(s,event,'reconcile');
const committed=advance(emptyLedger,'commit');
const prepared=advance(committed,'dispatch');
const lost=advance(prepared,'lost');
const completed=advance(resolveUnknown(lost,'reconcile',true),'record');
const outboxLabels={absent:'无记录',pending:'待发布',published:'已发布'};
const ledgerLabels={absent:'无记录',prepared:'已准备',complete:'已完成'};
function txView(id:string,choice:string,s:LedgerState,note:string):Trial{
  return {id,choice,result:s.business?'事务已提交':'无提交记录',note,labels:['业务记录','Outbox','外部效果'],values:[s.business?'已提交':'无记录',outboxLabels[s.outbox],String(s.effects)],flow:[s.business,s.outbox!=='absent']};
}
function checkView(id:string,choice:string,s:Checkpoint,note:string):Trial{
  return {id,choice,result:'从持久位置 '+s.cursor+' 恢复',note,labels:['输入身份','持久游标','内部结果'],values:[s.input,String(s.cursor),String(s.value)],flow:[s.cursor>0,s.cursor>1]};
}
function publishView(id:string,choice:string,s:Publication,note:string):Trial{
  return {id,choice,result:s.pending?'仍需发布':'发布已确认',note,labels:['消息身份','代理接受次数','本地发布状态'],values:[s.message,String(s.accepted),s.pending?'待确认':'已确认'],flow:[s.accepted>0,!s.pending]};
}
function toolView(id:string,choice:string,s:LedgerState,note:string):Trial{
  return {id,choice,result:s.ledger==='complete'?'持久确认':s.receipt==='unknown'?'结果未知':s.ledger==='prepared'?'已准备':'尚未派发',note,labels:['账本','回执','外部实际效果'],values:[ledgerLabels[s.ledger],receiptLabels[s.receipt],String(s.effects)],flow:[s.ledger!=='absent',s.ledger==='complete']};
}
function approvalView(id:string,choice:string,r:ReturnType<typeof authorize>,note:string):Trial{
  return {id,choice,result:r.allowed?'允许派发':'拒绝派发',note,labels:['绑定调用','审批版本','审批状态'],values:[r.approval.call,'V'+r.approval.version,r.approval.status==='consumed'?'已消费':r.approval.status==='denied'?'已拒绝':'已批准'],flow:[true,r.allowed]};
}
function ledgerView(id:string,choice:string,s:LedgerState,note:string):Trial{
  return {id,choice,result:s.ledger==='complete'?'账本已完成':'保持未决',note,labels:['账本状态','外部实际效果','重试次数'],values:[ledgerLabels[s.ledger],String(s.effects),String(s.retries)],flow:[s.effects>0,s.ledger==='complete']};
}
const c1=checkpoint(originCheckpoint,'IN-1',1,true);
const p1=publish(pendingMessage,false);
const acked=publish(p1,true);
const consumed=authorize(initialApproval,'CALL-1','P1',1,2).approval;
export const persistenceTrials={
  transaction:[
    txView('draft','尚未提交',emptyLedger,'暂存意图不属于持久事实。'),
    txView('rollback','事务失败回滚',advance(emptyLedger,'rollback'),'业务与消息均无提交记录。'),
    txView('commit','原子提交',committed,'业务与待发布消息共同落盘；外部效果仍为零。'),
    txView('retry','重复提交同一操作',advance(committed,'commit'),'稳定操作身份已登记，重复提交不新增业务或消息。'),
  ],
  checkpoint:[
    checkView('before','第一步尚未落盘',checkpoint(originCheckpoint,'IN-1',1,false),'内存计算未提交，重启回到游标 0。'),
    checkView('saved','第一步原子落盘',c1,'内部结果与游标共同持久化。'),
    checkView('crash','第二步未落盘即崩溃',checkpoint(c1,'IN-1',2,false),'恢复第一步，而不是猜测内存进度。'),
    checkView('resume','恢复并提交第二步',checkpoint(c1,'IN-1',2,true),'从已确认游标继续内部计算；没有外部副作用。'),
    checkView('wrong','其他输入复用旧快照',checkpoint(c1,'IN-2',2,true),'输入身份不匹配，拒绝写入；本快照仍属于 IN-1。'),
  ],
  outbox:[
    publishView('pending','消息待发布',pendingMessage,'业务已提交，消息仍待发布。'),
    publishView('lost','代理接受但确认丢失',p1,'代理已经接受一次，发送者的本地记录仍待确认。'),
    publishView('resend','再次发布并确认',acked,'同一 MSG-1 被接受两次，消费者需要独立去重。'),
    publishView('after','已确认后重复唤醒',publish(acked,true),'已确认的本地发布记录阻止再次发布。'),
  ],
  'tool-lifecycle':[
    toolView('intent','工具意图已登记',committed,'意图不等于派发。'),
    toolView('prepared','已授权并准备派发',prepared,'合成工具已获允许，准备记录存在但尚无效果证据。'),
    toolView('unknown','效果发生，响应丢失',restartLedger(lost),'外部效果计数属于教学观察者，调用者仍不知道结果。'),
    toolView('confirmed','可信查询后确认',recover(restartLedger(lost),'committed').state,'只补齐可信结果与持久回执，不再次调用。'),
  ],
  'approval-lifecycle':[
    approvalView('match','匹配调用、载荷和版本',authorize(initialApproval,'CALL-1','P1',1,2),'匹配且在期限内，原子消费批准。'),
    approvalView('payload','替换工具载荷',authorize(initialApproval,'CALL-1','P2',1,2),'批准不覆盖修改后的载荷。'),
    approvalView('call','替换调用身份',authorize(initialApproval,'CALL-2','P1',1,2),'另一个调用不可借用批准。'),
    approvalView('expired','到达有效期边界',authorize(initialApproval,'CALL-1','P1',1,3),'到期即不可消费。'),
    approvalView('consumed','重复消费已使用批准',authorize(consumed,'CALL-1','P1',2,2),'已消费记录拒绝再次派发。'),
    approvalView('denied','审批已拒绝',authorize({...initialApproval,status:'denied'},'CALL-1','P1',1,2),'拒绝不是可用授权。'),
  ],
  'effect-ledger':[
    ledgerView('unknown','回执丢失',lost,'一个实际效果，回执仍未知。'),
    ledgerView('hold','查询证据不可得',advance(resolveUnknown(lost,'reconcile',false),'record'),'没有可信证据，禁止标记完成。'),
    ledgerView('proof','权威核对后确认',completed,'不再次执行，持久化已有结果。'),
    ledgerView('blind','盲目重试后确认',advance(resolveUnknown(lost,'blind',false),'record'),'无接收端去重的反事实分支产生第二次效果。'),
    ledgerView('repeat','完成后重复投递',advance(completed,'redelivery'),'完成账本阻止再次调用，但不是全局 exactly-once。'),
  ],
} as const satisfies Record<string,readonly Trial[]>;
export type PersistenceKind=keyof typeof persistenceTrials;
