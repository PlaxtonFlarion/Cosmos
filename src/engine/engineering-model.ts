import type { LabId } from './micro-labs.ts';

export type Metric = { label: string; value: string };
export type EngineeringFrame = { nodes: string[]; active: number; metrics: Metric[]; event: string; trace: number[]; trend: string };
export const engineeringSteps = 12;
const metric = (label: string, value: string | number): Metric => ({label,value:String(value)});
const frame = (nodes: string[], active: number, metrics: Metric[], event: string, trace: number[], trend: string): EngineeringFrame => ({nodes,active,metrics,event,trace,trend});
const scenarios = ['normal','fault','compare'] as const;
export type Scenario = typeof scenarios[number];

/** 相同任务身份、效果账本与响应分别建模；故障发生在效果提交后、响应前。 */
function execution(scenario: Scenario, step: number) {
  let effects=0,duplicates=0,acked=false,recorded=false;
  const trace=[0];let event='等待稳定任务身份 task-001';let active=0;
  for(let i=1;i<=step;i++){
    if(i===1){recorded=true;event='持久化任务身份 task-001';active=1;}
    else if(i===2){effects++;event='提交一次外部效果';active=2;}
    else if(i===3){acked=scenario==='normal';event=acked?'响应已确认':'模拟响应丢失：效果已提交';active=3;}
    else if(i%3===1){event='收到相同身份的重试';active=0;}
    else if(i%3===2){active=2;if(scenario==='compare'){effects++;event='对照：未核对效果，重复执行';}else{duplicates++;event='核对账本，跳过重复效果';}}
    else{acked=true;event='返回已记录的结果';active=3;}
    trace.push(effects);
  }
  return frame(['task-001',recorded?'已登记':'待登记',effects+' 次效果',acked?'已确认':'未确认'],active,[metric('已提交效果',effects),metric('去重次数',duplicates),metric('响应',acked?'确认':'待确认')],event,trace,'累计效果次数');
}
/** 同一合成负载；对照仅改变释放行为，不以趋势直接诊断泄漏。 */
function sampling(scenario: Scenario, step: number) {
  let retained=100,peak=100;const trace=[100];let event='基线 100 MiB';let active=0;
  for(let i=1;i<=step;i++){
    const allocation=i%3===1?24:i%3===2?12:0;
    const release=i%3===0?(scenario==='fault'?24:36):0;
    retained+=allocation-release+(scenario==='compare'&&i%3===1?8:0);
    peak=Math.max(peak,retained);trace.push(retained);
    active=i%3===0?3:1;
    event=allocation?'分配 '+allocation+' MiB'+(scenario==='compare'&&i%3===1?'，并模拟额外缓存 8 MiB':''):'释放 '+release+' MiB';
  }
  return frame(['合成负载',step+' 次采样',retained+' MiB','基线 100 MiB'],active,[metric('当前',retained+' MiB'),metric('峰值',peak+' MiB'),metric('净增长',(retained-100)+' MiB')],event,trace,'内存采样 / MiB');
}
/** 时间戳与帧号分开，缺帧不会被误认为零时间。 */
function timing(scenario: Scenario, step: number) {
  let elapsed=0,received=0,missing=0;const trace=[0];let event='起点 PTS = 0 ms';let active=0;
  for(let i=1;i<=step;i++){
    const interval=scenario==='normal'?1000/30:[20,40,25,55][(i-1)%4];
    elapsed+=interval;
    if(scenario==='fault'&&i%4===0){missing++;event='帧 '+i+' 缺失，时间戳仍前进';active=1;}
    else{received++;event='记录帧 '+i+' 的时间戳 '+elapsed.toFixed(1)+' ms';active=2;}
    trace.push(elapsed);
  }
  const estimate=received*1000/30;
  return frame(['30 fps 假设',received+' 帧',elapsed.toFixed(1)+' ms',missing+' 帧缺失'],active,[metric('时间戳差',elapsed.toFixed(1)+' ms'),metric('帧数估计',estimate.toFixed(1)+' ms'),metric('估计误差',(estimate-elapsed).toFixed(1)+' ms')],event,trace,'时间戳 / ms');
}
/** 按到达顺序计算单位向量余弦，再以独立预算判断执行候选。 */
function vectors(scenario: Scenario, step: number) {
  const angles=[72,18,110,45,9,135,32,90,61,15,120,27];
  const budget=scenario==='fault'?3:scenario==='compare'?1:6;
  let used=0,best=-1,accepted=0;const trace=[0];let event='查询向量 (1, 0)，等待候选';let active=0;
  for(let i=0;i<step;i++){
    const score=Math.cos(angles[i]*Math.PI/180),cost=1+(i%3);
    active=2;
    if(score<.5){event='候选 '+(i+1)+'：相似度 '+score.toFixed(3)+'，低于阈值';}
    else if(used+cost>budget){event='候选 '+(i+1)+'：相似度合格，但资源预算不足';}
    else{used+=cost;accepted++;best=Math.max(best,score);event='候选 '+(i+1)+'：通过筛选，消耗 '+cost+' 单位预算';active=3;}
    trace.push(used);
  }
  return frame(['查询向量',step+' 个候选',used+' / '+budget+' 单位',accepted+' 个通过'],active,[metric('最高已接受相似度',best<0?'—':best.toFixed(3)),metric('已用预算',used+' / '+budget),metric('接受候选',accepted)],event,trace,'累计资源使用');
}
/** 合成权限规则；任何未知或撤销授权都不进入效果集合。 */
function authorization(scenario: Scenario, step: number) {
  const actions=['read','write','execute','read','network','write','read','execute','network','read','write','read'];
  const effects:string[]=[];let blocked=0;const trace=[0];let event='等待虚构工具请求';let active=0;
  for(let i=0;i<step;i++){
    const action=actions[i];
    const approved=action==='read'||(scenario==='compare'&&action==='write'&&i<6);
    const revoked=scenario==='fault'&&i>=5;
    if(approved&&!revoked){effects.push(action);active=3;event='请求 '+(i+1)+' / '+action+'：授权有效，记录合成效果';}
    else{blocked++;active=2;event='请求 '+(i+1)+' / '+action+'：'+(revoked?'授权已撤销':'未获授权')+'，拒绝';}
    trace.push(effects.length);
  }
  return frame([step+' 个请求',scenario==='fault'&&step>5?'授权撤销':'最小权限',blocked+' 项拒绝',effects.length+' 项效果'],active,[metric('允许',effects.length),metric('拒绝',blocked),metric('未授权效果',0)],event,trace,'累计获准效果');
}
/** 离散事件调度：失败任务回队，只有完成回执才进入完成集合。 */
function dispatch(scenario: Scenario, step: number) {
  const capacity=scenario==='compare'?1:3;
  const pending=Array.from({length:12},(_,i)=>i+1),running:number[]=[];
  const done=new Set<number>();let retries=0;const trace=[0];let event='12 个等时长任务进入队列';let active=0;
  for(let i=1;i<=step;i++){
    let failed=0;
    while(running.length){const job=running.shift()!;if(scenario==='fault'&&i===3&&failed===0){pending.unshift(job);failed=job;retries++;}else done.add(job);}
    const available=scenario==='fault'&&i>=3&&i<=4?capacity-1:capacity;
    while(running.length<available&&pending.length)running.push(pending.shift()!);
    active=failed?0:done.size===12?3:running.length?2:1;
    event=failed?'任务 '+failed+' 失去设备，回到队列':'完成 '+done.size+' / 12；运行 '+running.length+'，等待 '+pending.length;
    trace.push(done.size);
  }
  return frame([pending.length+' 等待',capacity+' 台配置设备',running.length+' 运行',done.size+' 完成'],active,[metric('完成任务',done.size+' / 12'),metric('回队重试',retries),metric('等待 / 运行',pending.length+' / '+running.length)],event,trace,'累计完成任务');
}
export function engineeringFrame(id:LabId, scenario:Scenario, raw:number):EngineeringFrame {
  const step=Math.round(Math.max(0,Math.min(engineeringSteps,Number.isFinite(raw)?raw:0)));
  const mode=scenarios.includes(scenario)?scenario:'normal';
  switch(id){case 'appserver':return execution(mode,step);case 'memrix':return sampling(mode,step);case 'framix':return timing(mode,step);case 'fabric':return vectors(mode,step);case 'mind':return authorization(mode,step);case 'aether':return dispatch(mode,step);}
}
