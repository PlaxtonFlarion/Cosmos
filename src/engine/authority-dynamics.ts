import {initialRuntime,submit,transition,observe,type Runtime} from './genesis-order.ts';
import {acquire,renew,writeResource,emptyAuthority,emptyReceiver} from './authority-field.ts';

/** 控制命令以稳定身份及固定目标去重；同一命令不重定向至新轮次。 */
type Command=Readonly<{id:string;target:string}>;
type RecordedCommand=Command&Readonly<{outcome:'接受'|'拒绝'}>;
type Control=Readonly<{runtime:Runtime;commands:readonly RecordedCommand[]}>;
export function interrupt(s:Control,command:Command){
  const old=s.commands.find(c=>c.id===command.id);
  if(old)return {state:s,result:old.target===command.target?'重复':'冲突',original:old.outcome};
  const attempt=transition(s.runtime,command.target,'interrupt');
  const outcome=attempt.result==='accepted'?'接受' as const:'拒绝' as const;
  return {state:{runtime:attempt.state,commands:[...s.commands,{...command,outcome}]},result:outcome,original:outcome};
}
type Session='S1'|'S2';
type Worker='A'|'B';
type Schedule=Readonly<{sessions:Readonly<Record<Session,Runtime>>;workers:Readonly<Record<Worker,Session|null>>}>;
export function assign(s:Schedule,worker:Worker,session:Session){
  if(s.workers[worker]!==null)return {state:s,result:'Worker 忙碌'};
  const runtime=s.sessions[session];
  const id=runtime.queue[0];
  if(!id)return {state:s,result:'无待执行任务'};
  const attempt=transition(runtime,id,'start');
  if(attempt.result==='rejected')return {state:s,result:'会话执行门占用'};
  return {state:{sessions:{...s.sessions,[session]:attempt.state},workers:{...s.workers,[worker]:session}},result:'分配成功'};
}
/** 终态回执绑定领取时的会话和轮次，迟到回执不得释放新任务。 */
export function release(s:Schedule,worker:Worker,session:Session,turn:string){
  if(s.workers[worker]!==session)return s;
  const runtime=s.sessions[session];
  if(runtime.gate!==turn)return s;
  const finished=transition(runtime,turn,'finish');
  return finished.result==='accepted'?{sessions:{...s.sessions,[session]:finished.state},workers:{...s.workers,[worker]:null}}:s;
}
type View=Readonly<{title:string;result:string;explanation:string;labels:readonly [string,string,string];values:readonly [string,string,string]}>;
const runtime=transition(submit(initialRuntime,'T1','A').state,'T1','start').state;
const waiting=submit(runtime,'T2','B').state;
const accepted=interrupt({runtime:waiting,commands:[]},{id:'I1',target:'T1'});
const next=transition(transition(accepted.state.runtime,'T1','finish').state,'T2','start').state;
export const initialSchedule:Schedule={sessions:{S1:submit(submit(initialRuntime,'T1','A').state,'T2','B').state,S2:submit(initialRuntime,'T3','C').state},workers:{A:null,B:null}};
const first=assign(initialSchedule,'A','S1');
const parallel=assign(first.state,'B','S2');
const a=acquire(emptyAuthority,'A',0,0);
const old=a.grant!;
const b=acquire(a.authority,'B',1,3);
const newer=b.grant!;
const renewal=renew(a.authority,old,1,2);
const seen=writeResource(emptyReceiver,newer,true);
function controlView(title:string,r:{state:Control;result:string},explanation:string):View{
  return {title,result:r.result,explanation,labels:['执行门','排队任务','控制记录'],values:[r.state.runtime.gate??'空闲',r.state.runtime.queue.join(' → ')||'空',String(r.state.commands.length)]};
}
function scheduleView(title:string,r:{state:Schedule;result:string},explanation:string):View{
  return {title,result:r.result,explanation,labels:['Worker A','Worker B','运行会话'],values:[r.state.workers.A??'空闲',r.state.workers.B??'空闲',String(Object.values(r.state.sessions).filter(s=>s.gate).length)]};
}
function authorityView(title:string,r:{authority:typeof emptyAuthority},result:string,explanation:string):View{
  return {title,result,explanation,labels:['版本','令牌','租约截止'],values:[String(r.authority.version),String(r.authority.token),String(r.authority.expires)]};
}
function fencingView(title:string,r:typeof emptyReceiver,result:string,explanation:string):View{
  return {title,result,explanation,labels:['最高已见令牌','资源值','拒绝次数'],values:[String(r.highest),r.value??'空',String(r.rejected)]};
}
export const dynamicsScenes={
  'input-interrupt':[
    controlView('新输入进入队列',{state:{runtime:waiting,commands:[]},result:'等待执行'},'新输入不抢占当前轮次。'),
    controlView('中断 T1',accepted,'中断接受不释放执行门。'),
    controlView('重复 I1',interrupt(accepted.state,{id:'I1',target:'T1'}),'重复命令不增加控制记录。'),
    controlView('I1 改为 T2',interrupt(accepted.state,{id:'I1',target:'T2'}),'同一身份不得改变目标。'),
    controlView('T1 终态后收到旧命令',interrupt({runtime:observe(next,false),commands:accepted.state.commands},{id:'I2',target:'T1'}),'旧目标已结束，不能中断 T2。'),
  ],
  'worker-scheduling':[
    scheduleView('A 领取 S1',first,'S1 队首和 Worker 分配同步更新。'),
    scheduleView('B 竞争 S1',assign(first.state,'B','S1'),'S1 已有运行轮次，B 不能领取第二轮。'),
    scheduleView('B 领取 S2',parallel,'两个会话可在不同 Worker 上并行。'),
    scheduleView('A 忙时再次领取',assign(parallel.state,'A','S2'),'一个 Worker 不能同时领取两会话。'),
    scheduleView('A 确认终态后续领',assign(release(parallel.state,'A','S1','T1'),'A','S1'),'确认终态后释放执行门及 Worker，再领取 T2。'),
  ],
  cas:[
    authorityView('A 使用 V0 获取',a,'成功','版本从 0 递增到 1。'),
    authorityView('B 使用旧 V0',acquire(a.authority,'B',0,1),'版本冲突','权威记录保持不变。'),
    authorityView('B 重新读取 V1',acquire(a.authority,'B',1,1),'租约有效','重新读取并不等于租约已可接管。'),
  ],
  lease:[
    authorityView('A 在 t=2 续约',renewal,renewal.renewed?'续约成功':'拒绝','截止从 3 延长到 5，令牌不变。'),
    authorityView('B 在 t=3 竞争',acquire(renewal.authority,'B',2,3),'租约有效','续约后的有效期仍保护 A。'),
    authorityView('A 在 t=3 尝试续约',renew(a.authority,old,1,3),'已到期','在原始未续约分支，到期即不能续约。'),
    authorityView('B 在 t=3 接管',b,'接管成功','原始未续约分支产生新令牌 T2。'),
    authorityView('旧 A 尝试续约',renew(b.authority,old,2,4),'权威已转移','即使读取了新版本，旧令牌也不能续约。'),
  ],
  fencing:[
    fencingView('新令牌尚未抵达',writeResource(emptyReceiver,old,true),'旧写入仍可接受','资源尚未观察 T2，不能凭空拒绝 T1。'),
    fencingView('B 提交 T2',seen,'接受','资源端原子记录已见最高令牌 2。'),
    fencingView('旧 A 携 T1 写入',writeResource(seen,old,true),'拒绝旧令牌','保护分支保留 B 的结果。'),
    fencingView('关闭校验的反事实',writeResource(seen,old,false),'旧写入覆盖','无校验分支接受 A 的写入。'),
    fencingView('同令牌 T2 重复写入',writeResource(seen,newer,true),'令牌校验通过','Fencing 并不处理相同令牌的重复操作。'),
  ],
} as const satisfies Record<string,readonly View[]>;
