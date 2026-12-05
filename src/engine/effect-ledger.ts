/** 通用事务与外部效果教学；本地事务、消息投递、接收端效果及回执分别建模。 */
export type LedgerPolicy='reconcile'|'blind';
export type Receipt='none'|'unknown'|'observed'|'recorded';
export type LedgerState=Readonly<{
  business:boolean;outbox:'absent'|'pending'|'published';
  ledger:'absent'|'prepared'|'complete';receipt:Receipt;
  deliveries:number;effects:number;queries:number;retries:number;ignored:number;
}>;
export const emptyLedger:LedgerState={business:false,outbox:'absent',ledger:'absent',receipt:'none',deliveries:0,effects:0,queries:0,retries:0,ignored:0};
export const ledgerEvents=[
  {id:'draft',title:'意图尚未提交',description:'操作 OP-001 只存在于待提交的意图中。'},
  {id:'rollback',title:'事务回滚',description:'模拟本地事务失败；业务记录和 Outbox 均不留下已提交数据。'},
  {id:'commit',title:'原子提交',description:'在同一数据库事务中持久化业务记录与 Outbox 消息。此时外部效果仍为零。'},
  {id:'dispatch',title:'投递与准备',description:'消息被代理接收，Outbox 标记已发布；消费者按稳定操作身份登记准备记录，再请求外部效果。'},
  {id:'lost',title:'效果已提交，回执丢失',description:'外部接收端产生一次效果，但本地没有权威回执；结果必须保持未知。'},
  {id:'resolve',title:'核对与盲目重试分叉',description:'左侧按操作身份查询到已发生效果，不再次执行；右侧不核对直接重试，假设接收端不去重，产生第二次效果。'},
  {id:'record',title:'持久化确认',description:'两条分支各自保存已取得的回执，并标记账本完成。完成回执不能证明历史上只有一次效果。'},
  {id:'redelivery',title:'重复消息到达',description:'同一消息再次投递，已完成的账本使消费者跳过再次调用；此前产生的额外效果不会消失。'},
] as const;
export type LedgerEvent=typeof ledgerEvents[number]['id'];

/** 查询失败、无法核对时保持未知，不以重试替代权威证据。 */
export function resolveUnknown(s:LedgerState,policy:LedgerPolicy,proofAvailable:boolean):LedgerState{
  if(s.ledger!=='prepared'||s.receipt!=='unknown')return s;
  if(policy==='reconcile')return {...s,queries:s.queries+1,receipt:proofAvailable?'observed':'unknown'};
  return {...s,retries:s.retries+1,effects:s.effects+1,receipt:'observed'};
}
export function ledgerTransition(s:LedgerState,event:LedgerEvent,policy:LedgerPolicy):LedgerState{
  switch(event){
    case 'draft':case 'rollback':return s;
    case 'commit':return s.business?s:{...s,business:true,outbox:'pending'};
    case 'dispatch':return s.outbox!=='pending'?s:{...s,outbox:'published',ledger:'prepared',deliveries:s.deliveries+1};
    case 'lost':return s.ledger==='prepared'&&s.receipt==='none'?{...s,effects:s.effects+1,receipt:'unknown'}:s;
    case 'resolve':return resolveUnknown(s,policy,true);
    case 'record':return s.ledger==='prepared'&&s.receipt==='observed'?{...s,ledger:'complete',receipt:'recorded'}:s;
    case 'redelivery':return s.outbox==='published'&&s.ledger==='complete'?{...s,deliveries:s.deliveries+1,ignored:s.ignored+1}:s;
  }
}
export function ledgerFrames(){
  let safe=emptyLedger,blind=emptyLedger;
  return ledgerEvents.map(event=>{
    safe=ledgerTransition(safe,event.id,'reconcile');
    blind=ledgerTransition(blind,event.id,'blind');
    return {...event,safe,blind};
  });
}
export const receiptLabels:Record<Receipt,string>={none:'未取得',unknown:'未知',observed:'已取得',recorded:'已持久化'};
