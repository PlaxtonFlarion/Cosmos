import {initialRuntime,submit,transition} from './genesis-order.ts';
import {acquire,renew,writeResource,emptyAuthority,emptyReceiver} from './authority-field.ts';
import {interrupt,assign,release,initialSchedule} from './authority-dynamics.ts';

/** 各实验组合在构建期穷举。每个结果由同一教学转换计算，不复制判断规则。 */
type Pair=readonly [string,string];
export type Trial=Readonly<{
  id:string;choice:string;result:string;note:string;accepted:boolean;
  labels:readonly [string,string,string];values:readonly [string,string,string];
  detail:Pair;flow:readonly [boolean,boolean];
}>;
const waiting=submit(submit(initialRuntime,'T1','A').state,'T2','B').state;
const running=transition(waiting,'T1','start').state;
const interrupted=interrupt({runtime:running,commands:[]},{id:'I1',target:'T1'}).state;
const next=transition(transition(interrupted.runtime,'T1','finish').state,'T2','start').state;
const first=assign(initialSchedule,'A','S1').state;
const a=acquire(emptyAuthority,'A',0,0);
const old=a.grant!;
const b=acquire(a.authority,'B',1,3);
const fresh=b.grant!;
const published=writeResource(emptyReceiver,fresh,true);
const reason={granted:'获取成功',version:'版本冲突',leased:'租约有效'} as const;

function controls():Trial[]{
  return [false,true].flatMap(late=>[false,true].map(retarget=>{
    const target=retarget?'T2':'T1';
    const runtime=late?next:running;
    const r=interrupt({runtime,commands:interrupted.commands},{id:'I1',target});
    return {id:`${+late}-${+retarget}`,choice:`${late?'T2 已启动':'T1 运行中'} · 目标 ${target}`,
      result:r.result,note:retarget?'同一控制身份不得改变已冻结的目标。':'已处理命令返回原记录，不重新执行中断。',
      accepted:false,labels:['命令身份','冻结目标','当前执行门'],values:['I1','T1',r.state.runtime.gate??'空闲'],
      detail:['原处理结果',r.original],flow:[true,false]};
  }));
}
function workers():Trial[]{
  return (['A','B'] as const).flatMap(worker=>(['S1','S2'] as const).map(session=>{
    const r=assign(first,worker,session);
    const ok=r.result==='分配成功';
    return {id:worker+'-'+session,choice:worker+' 领取 '+session,result:r.result,accepted:ok,
      note:ok?'跨会话并行，两个执行门各自独立。':'Worker 或目标会话已经占用，状态保持不变。',
      labels:['Worker A','Worker B','活动会话'],values:[r.state.workers.A??'空闲',r.state.workers.B??'空闲',String(Object.values(r.state.sessions).filter(s=>s.gate).length)],
      detail:['S1 队列',r.state.sessions.S1.queue.join(' → ')||'空'],flow:[true,ok]};
  }));
}
function cas():Trial[]{
  return [1,3].flatMap(now=>[0,1].map(expected=>{
    const r=acquire(a.authority,'B',expected,now);
    const ok=r.grant!==null;
    return {id:now+'-'+expected,choice:`t=${now} · 预期 V${expected}`,result:reason[r.reason],accepted:ok,
      note:r.reason==='version'?'版本检查先失败；即使租约到期，也不能用旧版本覆盖。':ok?'当前版本匹配且原租约到期，原子获取新权威。':'版本匹配但租约仍有效，不允许接管。',
      labels:['预期版本','更新后版本','当前令牌'],values:['V'+expected,'V'+r.authority.version,'T'+r.authority.token],
      detail:['记录所有者',r.authority.owner??'无'],flow:[expected===a.authority.version,ok]};
  }));
}
function lease():Trial[]{
  return [2,3].flatMap(now=>[false,true].map(stale=>{
    const expected=stale?0:1;
    const r=renew(a.authority,old,expected,now);
    return {id:now+'-'+expected,choice:`t=${now} · 预期 V${expected}`,result:r.renewed?'续约成功':'续约拒绝',accepted:r.renewed,
      note:r.renewed?'有效期内版本匹配，截止延长但令牌不变。':now>=a.authority.expires?'原租约已经到期，不能原地续约。':'版本不匹配，必须重新读取。',
      labels:['逻辑时间','原截止','新截止'],values:[String(now),String(a.authority.expires),String(r.authority.expires)],
      detail:['令牌','T'+r.authority.token],flow:[now<a.authority.expires,r.renewed]};
  }));
}
function fencing():Trial[]{
  return [false,true].flatMap(observed=>[true,false].map(fenced=>{
    const before=observed?published:emptyReceiver;
    const r=writeResource(before,old,fenced);
    const ok=r.accepted>before.accepted;
    return {id:`${+observed}-${+fenced}`,choice:`${observed?'已见 T2':'未见 T2'} · ${fenced?'启用':'关闭'}校验`,result:ok?'接受 T1':'拒绝 T1',accepted:ok,
      note:!fenced?'反事实：接收端没有令牌校验。':observed?'已观察更新令牌，旧请求被原子拒绝。':'即使 B 已接管，接收端尚未看到 T2，T1 仍可能被接受。',
      labels:['写入前最高','写入后最高','资源结果'],values:['T'+before.highest,'T'+r.highest,r.value??'空'],
      detail:['本次拒绝',String(r.rejected-before.rejected)],flow:[observed,ok]};
  }));
}
export const authorityTrials={
  'input-interrupt':controls(),
  'worker-scheduling':workers(),
  cas:cas(),lease:lease(),fencing:fencing(),
} as const;
export type TrialKind=keyof typeof authorityTrials;
