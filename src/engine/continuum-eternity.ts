import {acquire,emptyAuthority} from './authority-field.ts';
import {recoveryCases,restartLedger,recover,recoveryLabels,type RecoveryEvidence} from './reconstruction.ts';

/** 观察游标只接受同一轮次的连续事件；归约不调用执行模型。 */
export type Event=Readonly<{turn:string;seq:number;value:string}>;
export type Projection=Readonly<{turn:string;cursor:number;values:readonly string[]}>;
export const initialProjection:Projection={turn:'T1',cursor:0,values:[]};
export function replay(s:Projection,e:Event){
  if(e.turn!==s.turn)return {state:s,result:'身份不匹配'};
  if(e.seq<=s.cursor)return {state:s,result:s.values[e.seq-1]===e.value?'重复忽略':'历史冲突'};
  if(e.seq!==s.cursor+1)return {state:s,result:'等待补齐缺口'};
  return {state:{...s,cursor:e.seq,values:[...s.values,e.value]},result:'归约成功'};
}
/** 预算采用整数教学单位。摘要仍需保留原事实引用，不宣称真实语义无损。 */
export function contextBudget(limit:number,required:number,history:number,summary:number,reserve:number){
  const available=limit-reserve;
  if(required>available)return {result:'停止请求',input:0,reserve,mode:'blocked'};
  if(required+history<=available)return {result:'完整历史',input:required+history,reserve,mode:'full'};
  if(required+summary<=available)return {result:'压缩历史',input:required+summary,reserve,mode:'summary'};
  return {result:'摘要仍超限',input:0,reserve,mode:'blocked'};
}
/** 保守重试门：不将已公开的前缀或可能产生的工具效果视为可丢弃。 */
export function streamRetry(published:number,effectUnknown:boolean,attempt:number,max:number){
  if(effectUnknown)return '等待效果核对';
  if(published>0)return '显式标记中断';
  if(attempt>=max)return '重试预算耗尽';
  return '新尝试 / 独立输出';
}
/** 接管只改变权威记录，不从租约推断外部效果。 */
const a=acquire(emptyAuthority,'A',0,0);
export function takeover(now:number,version:number,evidence:RecoveryEvidence){
  const acquired=acquire(a.authority,'B',version,now);
  const state=restartLedger(recoveryCases[evidence==='absent-and-quiescent'?1:2].state);
  const decision=acquired.grant?recover(state,evidence):null;
  return {acquired,decision,state:decision?.state??state};
}
/** 遥测是观察证据；只认与目标身份匹配的权威持久确认。 */
export type Observation=Readonly<{id:string;operation:string;kind:'log'|'metric'|'receipt';confirmed:boolean}>;
export function observeEvidence(operation:string,events:readonly Observation[]){
  const matched=events.filter(e=>e.operation===operation);
  const unique=[...new Map(matched.map(e=>[e.id,e])).values()];
  const confirmed=unique.some(e=>e.kind==='receipt'&&e.confirmed);
  return {samples:unique.length,duplicates:matched.length-unique.length,confirmed};
}
type Trial=Readonly<{id:string;choice:string;result:string;note:string;labels:readonly [string,string,string];values:readonly [string,string,string];flow:readonly [boolean,boolean];required?:number;observations?:readonly string[]}>;
const event=(seq:number,value:string,turn='T1'):Event=>({seq,value,turn});
const first=replay(initialProjection,event(1,'已登记')).state;
const second=replay(first,event(2,'运行中')).state;
function replayView(id:string,choice:string,r:ReturnType<typeof replay>,note:string):Trial{
  return {id,choice,result:r.result,note,labels:['轮次身份','观察游标','归约事件'],values:[r.state.turn,String(r.state.cursor),String(r.state.values.length)],flow:[true,r.result==='归约成功']};
}
function budgetView(id:string,choice:string,limit:number,required:number,note:string):Trial{
  const r=contextBudget(limit,required,40,12,20);
  return {id,choice,result:r.result,note,labels:['总预算','输入占用','输出预留'],values:[String(limit),String(r.input),String(r.reserve)],required,flow:[r.mode!=='blocked',r.mode==='summary']};
}
function streamView(id:string,choice:string,published:number,unknown:boolean,attempt:number,note:string):Trial{
  const result=streamRetry(published,unknown,attempt,3);
  return {id,choice,result,note,labels:['已公开片段','未决效果','当前尝试'],values:[String(published),unknown?'未知':'无',String(attempt)],flow:[true,result==='新尝试 / 独立输出']};
}
function failoverView(id:string,choice:string,now:number,version:number,evidence:RecoveryEvidence,note:string):Trial{
  const r=takeover(now,version,evidence);
  return {id,choice,result:r.decision?recoveryLabels[r.decision.decision]:r.acquired.reason==='version'?'版本冲突':'租约仍有效',note,labels:['记录所有者','当前令牌','外部实际效果'],values:[r.acquired.authority.owner??'无','T'+r.acquired.authority.token,String(r.state.effects)],flow:[!!r.acquired.grant,r.decision?.state.ledger==='complete']};
}
function recoveryView(id:string,choice:string,index:number,evidence:RecoveryEvidence,note:string):Trial{
  const r=recover(restartLedger(recoveryCases[index].state),evidence);
  return {id,choice,result:recoveryLabels[r.decision],note,labels:['持久账本','外部实际效果','新增执行'],values:[r.state.ledger==='complete'?'已完成':r.state.ledger==='prepared'?'已准备':'无记录',String(r.state.effects),String(r.state.retries)],flow:[evidence!=='unavailable',r.state.ledger==='complete']};
}
const log:Observation={id:'L1',operation:'OP-1',kind:'log',confirmed:false};
const metric:Observation={id:'M1',operation:'OP-1',kind:'metric',confirmed:false};
const receipt:Observation={id:'R1',operation:'OP-1',kind:'receipt',confirmed:true};
function observationView(id:string,choice:string,events:readonly Observation[],note:string):Trial{
  const r=observeEvidence('OP-1',events);
  return {id,choice,result:r.confirmed?'权威确认可见':'完成事实未证实',note,labels:['有效观察','重复观察','持久确认'],values:[String(r.samples),String(r.duplicates),r.confirmed?'可见':'未知'],observations:[...new Map(events.filter(e=>e.operation==='OP-1').map(e=>[e.id,e])).values()].map(e=>e.kind),flow:[r.samples>0,r.confirmed]};
}
export const eternityTrials={
  'event-replay':[
    replayView('first','读取首个事件',replay(initialProjection,event(1,'已登记')),'只更新观察投影，不重新执行。'),
    replayView('repeat','重复收到序号 1',replay(first,event(1,'已登记')),'保持游标和归约结果。'),
    replayView('gap','缺少序号 2',replay(first,event(3,'完成')),'拒绝越过缺口，等待补齐。'),
    replayView('filled','补齐后继续回放',replay(second,event(3,'完成')),'顺序恢复到游标 3。'),
    replayView('foreign','其他轮次的事件',replay(first,event(2,'运行中','T2')),'不同轮次不能污染本地投影。'),
    replayView('conflict','旧序号载荷冲突',replay(first,event(1,'完成')),'同一事件身份不可改写，保留原投影。'),
  ],
  'context-compaction':[
    budgetView('full','容量 100',100,30,'必需内容 30、历史 40、输出预留 20，全部容纳。'),
    budgetView('summary','容量 70',70,30,'完整历史超限，采用 12 单位摘要，保留必需内容。'),
    budgetView('tight','容量 60',60,30,'连摘要都无法容纳，停止而不是删除必需事实。'),
    budgetView('blocked','必需内容超限',70,55,'必需内容 55 大于输入可用 50，禁止发送。'),
  ],
  'provider-stream':[
    streamView('empty','首个片段前断流',0,false,1,'允许在预算内创建独立的新生成尝试。'),
    streamView('partial','部分输出已经公开',3,false,1,'不可把新尝试直接拼接为原输出。'),
    streamView('effect','工具结果尚未核对',0,true,1,'即使尚无文本，仍可能存在外部效果。'),
    streamView('limit','达到尝试次数上限',0,false,3,'保守停止，避免无限重试。'),
  ],
  failover:[
    failoverView('early','租约到期前竞争',2,1,'unavailable','旧租约仍有效，拒绝接管。'),
    failoverView('stale','到期但版本过旧',3,0,'unavailable','到期不能绕过 CAS。'),
    failoverView('hold','接管但证据不可得',3,1,'unavailable','新令牌不能证明旧请求未执行，保持未决。'),
    failoverView('confirm','接管且取得已提交证明',3,1,'committed','只补齐持久确认，不再次执行。'),
    failoverView('retry','接管且证明旧请求已静止',3,1,'absent-and-quiescent','证明未执行且旧请求不会再生效，本镜头模拟一次安全重试。'),
  ],
  reconciliation:[
    recoveryView('before','准备后中断 / 无证据',1,'unavailable','未发生效果的真值只有观察者知道。'),
    recoveryView('after','效果后中断 / 无证据',2,'unavailable','与上一条件的本地决策相同。'),
    recoveryView('proof','取得已提交的证据',2,'committed','确认已有结果，不重复执行。'),
    recoveryView('retry','未执行且旧请求已静止',1,'absent-and-quiescent','条件满足后才模拟成功重试。'),
    recoveryView('done','完成记录再次恢复',4,'unavailable','完成记录已持久化，不再执行。'),
  ],
  observability:[
    observationView('missing','没有观测样本',[],'缺少日志不能证明任务没有执行。'),
    observationView('telemetry','只有日志与指标',[log,metric],'遥测表明观察到信号，不证明持久完成。'),
    observationView('duplicate','重复观察同一日志',[log,log,metric],'相同观察身份去重，不计为新执行。'),
    observationView('foreign','其他操作的确认',[log,{...receipt,operation:'OP-2'}],'错误关联身份不能补齐目标操作的证据。'),
    observationView('verified','匹配的权威确认',[log,metric,receipt],'同一操作的持久确认可作为完成证据。'),
  ],
} as const satisfies Record<string,readonly Trial[]>;
export type EternityKind=keyof typeof eternityTrials;
