/** 合成运行时：本地命令、持久轮次和观察连接各自独立。无 I/O 或真实服务。 */
export type Phase='queued'|'running'|'interrupting'|'terminal';
type Turn=Readonly<{id:string;payload:string;phase:Phase}>;
export type Runtime=Readonly<{turns:readonly Turn[];queue:readonly string[];gate:string|null;connected:boolean}>;
export const initialRuntime:Runtime={turns:[],queue:[],gate:null,connected:true};
export function submit(s:Runtime,id:string,payload:string){
  const old=s.turns.find(t=>t.id===id);
  if(old)return {state:s,result:old.payload===payload?'existing':'conflict'};
  return {state:{...s,turns:[...s.turns,{id,payload,phase:'queued' as const}],queue:[...s.queue,id]},result:'accepted'};
}
export function transition(s:Runtime,id:string,event:'start'|'interrupt'|'finish'):{state:Runtime;result:'accepted'|'rejected'}{
  const turn=s.turns.find(t=>t.id===id);
  const phase:Phase|null=event==='start'&&turn?.phase==='queued'&&s.gate===null&&s.queue[0]===id?'running':
    event==='interrupt'&&turn?.phase==='running'&&s.gate===id?'interrupting':
    event==='finish'&&(turn?.phase==='running'||turn?.phase==='interrupting')&&s.gate===id?'terminal':null;
  if(phase===null)return {state:s,result:'rejected'};
  return {state:{...s,turns:s.turns.map(t=>t.id===id?{...t,phase}:t),queue:event==='start'?s.queue.slice(1):s.queue,gate:event==='finish'?null:id},result:'accepted'};
}
export function observe(s:Runtime,connected:boolean):Runtime{return {...s,connected};}
export function restart(s:Runtime):Runtime{return {...s,connected:false};}
export type Fact='intent'|'remote-terminal'|'compute-result';
export type Owner='client'|'runtime'|'compute';
const owners:Record<Fact,Owner>={intent:'client','remote-terminal':'runtime','compute-result':'compute'};
export function ownsFact(fact:Fact,actor:Owner){return owners[fact]===actor;}
const one=submit(initialRuntime,'T1','A').state;
const two=submit(one,'T2','B').state;
const active=transition(two,'T1','start').state;
const interrupted=transition(active,'T1','interrupt').state;
const finished=transition(interrupted,'T1','finish').state;
const resultLabels:Record<string,string>={accepted:'接受',existing:'返回原记录',conflict:'拒绝冲突',rejected:'拒绝迁移'};
type Case=Readonly<{title:string;state:Runtime;outcome:string;explanation:string}>;
function attempt(title:string,result:{state:Runtime;result:string},explanation:string):Case{
  return {title,state:result.state,outcome:resultLabels[result.result],explanation};
}
export const genesisScenes={
  'system-boundaries':[
    {title:'客户端记录意图',state:initialRuntime,outcome:ownsFact('intent','client')?'允许':'拒绝',explanation:'意图属于客户端。'},
    {title:'客户端宣布远端结束',state:active,outcome:ownsFact('remote-terminal','client')?'允许':'拒绝',explanation:'显示和网络连接没有远端终态权威。'},
    {title:'运行时确认远端结束',state:finished,outcome:ownsFact('remote-terminal','runtime')?'允许':'拒绝',explanation:'终态只能由远端生命周期所有者确认。'},
    {title:'计算平面记录计算结果',state:active,outcome:ownsFact('compute-result','compute')?'允许':'拒绝',explanation:'计算结果不等于代理轮次结束。'},
  ],
  'domain-model':[
    attempt('原子占用执行门',transition(two,'T1','start'),'队首离开队列与占用执行门在同一转换中发生。'),
    attempt('第二轮竞争执行门',transition(active,'T2','start'),'同一会话的单执行门不允许两轮同时运行。'),
    attempt('终态后接续下一轮',transition(finished,'T2','start'),'第一轮确认结束后才允许第二轮占用。'),
  ],
  'intent-identity':[
    attempt('首次提交 T1',submit(initialRuntime,'T1','A'),'稳定身份建立持久记录。'),
    attempt('同身份同载荷',submit(one,'T1','A'),'返回已有命令，不新增轮次或队列项。'),
    attempt('同身份不同载荷',submit(one,'T1','B'),'拒绝冲突，原始意图不可被覆盖。'),
  ],
  'durable-turn':[
    {title:'连接正常',state:active,outcome:'正在执行',explanation:'T1 已持久登记并占有执行门。'},
    {title:'观察连接断开',state:observe(active,false),outcome:'仍在执行',explanation:'断开仅改变观察状态，不改变持久轮次。'},
    {title:'恢复观察',state:observe(observe(active,false),true),outcome:'观察 T1',explanation:'重新附着同一身份，不创建新任务。'},
  ],
  'state-machine':[
    attempt('queued → running',transition(two,'T1','start'),'只有队首可在空闲门上进入运行。'),
    attempt('running → interrupting',transition(active,'T1','interrupt'),'中断请求不是完成事实。'),
    attempt('interrupting → terminal',transition(interrupted,'T1','finish'),'正式终态确认释放门。'),
    attempt('terminal → running',transition(finished,'T1','start'),'已结束身份不可通过启动命令复活。'),
  ],
  'terminal-gate':[
    attempt('运行中启动 T2',transition(active,'T2','start'),'执行门由 T1 占用。'),
    attempt('中断后立即启动 T2',transition(interrupted,'T2','start'),'等待 T1 权威终态。'),
    attempt('观察断开后启动 T2',transition(observe(interrupted,false),'T2','start'),'断开观察不释放门。'),
    attempt('终态确认后启动 T2',transition(finished,'T2','start'),'T1 终态已记录，T2 可以进入。'),
  ],
  'durable-queue':[
    {title:'两个命令已登记',state:two,outcome:'T1 → T2',explanation:'队列顺序是持久事实。'},
    {title:'进程重启',state:restart(two),outcome:'T1 → T2',explanation:'观察断开但队列没有丢失。'},
    attempt('越过队首启动 T2',transition(restart(two),'T2','start'),'FIFO 拒绝越序。'),
    attempt('启动队首 T1',transition(restart(two),'T1','start'),'只移出 T1，T2 保持排队。'),
    attempt('重复唤醒 T1',transition(active,'T1','start'),'同一轮次不会重复启动。'),
  ],
} as const satisfies Record<string,readonly Case[]>;
export const phaseLabels:Record<Phase,string>={queued:'排队',running:'运行',interrupting:'中断中',terminal:'终态'};
