import type { LabId } from './micro-labs.ts';

export type Metric = { label: string; value: string };
export type EngineeringFrame = { nodes: string[]; active: number; metrics: Metric[]; event: string; trace: number[]; trend: string };
export const engineeringSteps = 12;
const metric = (label: string, value: string | number): Metric => ({label,value:String(value)});
const frame = (nodes: string[], active: number, metrics: Metric[], event: string, trace: number[], trend: string): EngineeringFrame => ({nodes,active,metrics,event,trace:trace.slice(),trend});
const scenarios = ['normal','fault','compare'] as const;
export type Scenario = typeof scenarios[number];

// 参数规格同时驱动界面范围和模拟输入校验。每章只暴露两个有明确语义的旋钮。
type Knob = Readonly<{label:string;min:number;max:number;step:number;initial:number;unit:string;choices?:readonly string[]}>;
export type SandboxParameters = readonly [number,number];
// 范围以紧凑数值元组表示；展示规格仅在构建端展开。
const sandboxRanges={
  appserver:[[0,1,1,1],[0,1,1,0]],
  memrix:[[0,36,4,24],[0,24,4,0]],
  framix:[[15,60,5,25],[0,12,1,4]],
  fabric:[[0,24,1,6],[0,100,5,50]],
  mind:[[0,1,1,0],[0,12,1,5]],
  aether:[[1,6,1,3],[0,11,1,2]],
} as const;
const range=([min,max,step,initial]:readonly number[])=>({min,max,step,initial});
/** 页面标签与选项不参与纯参数归一化；数字边界维持单一来源。 */
export const sandboxControls: Record<LabId,readonly [Knob,Knob]> = {
  appserver:[{label:'首次响应',...range(sandboxRanges.appserver[0]),unit:'',choices:['正常确认','提交后丢失']},{label:'重试策略',...range(sandboxRanges.appserver[1]),unit:'',choices:['核对账本','朴素重复执行']}],
  memrix:[{label:'每周期释放量',...range(sandboxRanges.memrix[0]),unit:' MiB'},{label:'每周期额外缓存',...range(sandboxRanges.memrix[1]),unit:' MiB'}],
  framix:[{label:'实际恒定帧率',...range(sandboxRanges.framix[0]),unit:' fps'},{label:'每 N 帧缺失一帧（0 为不缺失）',...range(sandboxRanges.framix[1]),unit:' 帧'}],
  fabric:[{label:'资源预算',...range(sandboxRanges.fabric[0]),unit:' 单位'},{label:'余弦相似度阈值',...range(sandboxRanges.fabric[1]),unit:'%'}],
  mind:[{label:'前六步写入权限',...range(sandboxRanges.mind[0]),unit:'',choices:['仅只读','明确授权写入']},{label:'撤销授权前允许检查的步数（12 为不撤销）',...range(sandboxRanges.mind[1]),unit:' 步'}],
  aether:[{label:'并行设备数量',...range(sandboxRanges.aether[0]),unit:' 台'},{label:'设备失效时刻',...range(sandboxRanges.aether[1]),unit:'',choices:['无故障',...Array.from({length:11},(_,i)=>'第 '+(i+2)+' 步')]}],
};
export function normalizeSandbox(id:LabId,values:SandboxParameters):SandboxParameters {
  const [a,b]=sandboxRanges[id].map(([min,max,step,initial],i)=>{
    const v=Number.isFinite(values[i])?values[i]:initial;
    return Math.min(max,Math.max(min,min+Math.round((v-min)/step)*step));
  });
  return [a,b];
}


/** 相同任务身份、效果账本与响应分别建模；故障发生在效果提交后、响应前。 */
function* execution(scenario: Scenario, limit: number, custom?: SandboxParameters) {
  let effects=0,duplicates=0,acked=false,recorded=false;
  const trace=[0];let event='等待稳定任务身份 task-001';let active=0;
  for(let step=0;step<=limit;step++){
    if(step){
      const i=step;
      if(i===1){recorded=true;event='持久化任务身份 task-001';active=1;}
      else if(i===2){effects++;event='提交一次外部效果';active=2;}
      else if(i===3){acked=custom?custom[0]===0:scenario==='normal';event=acked?'响应已确认':'模拟响应丢失：效果已提交';active=3;}
      else if(i%3===1){event='收到相同身份的重试';active=0;}
      else if(i%3===2){active=2;if(custom?custom[1]===1:scenario==='compare'){effects++;event='未核对效果，重复执行';}else{duplicates++;event='核对账本，跳过重复效果';}}
      else{acked=true;event='返回已记录的结果';active=3;}
      trace.push(effects);
    }
    yield frame(['task-001',recorded?'已登记':'待登记',effects+' 次效果',acked?'已确认':'未确认'],active,[metric('已提交效果',effects),metric('去重次数',duplicates),metric('响应',acked?'确认':'待确认')],event,trace,'累计效果次数');
  }
}
/** 同一合成负载；对照仅改变释放行为，不以趋势直接诊断泄漏。 */
function* sampling(scenario: Scenario, limit: number, custom?: SandboxParameters) {
  let retained=100,peak=100;const trace=[100];let event='基线 100 MiB';let active=0;
  for(let step=0;step<=limit;step++){
    if(step){
      const i=step;
      const allocation=i%3===1?24:i%3===2?12:0;
      const release=i%3===0?(custom?custom[0]:scenario==='fault'?24:36):0;
      const cache=i%3===1?(custom?custom[1]:scenario==='compare'?8:0):0;
      retained+=allocation-release+cache;
      peak=Math.max(peak,retained);trace.push(retained);
      active=i%3===0?3:1;
      event=allocation?'分配 '+allocation+' MiB'+(cache?'，并模拟额外缓存 '+cache+' MiB':''):'释放 '+release+' MiB';
    }
    yield frame(['合成负载',step+' 次采样',retained+' MiB','基线 100 MiB'],active,[metric('当前',retained+' MiB'),metric('峰值',peak+' MiB'),metric('净增长',(retained-100)+' MiB')],event,trace,'内存采样 / MiB');
  }
}
/** 时间戳与帧号分开，缺帧不会被误认为零时间。 */
function* timing(scenario: Scenario, limit: number, custom?: SandboxParameters) {
  let elapsed=0,received=0,missing=0;const trace=[0];let event='起点 PTS = 0 ms';let active=0;
  for(let step=0;step<=limit;step++){
    if(step){
      const i=step;
      const interval=custom?1000/custom[0]:scenario==='normal'?1000/30:[20,40,25,55][(i-1)%4];
      elapsed+=interval;
      if(custom?custom[1]>0&&i%custom[1]===0:scenario==='fault'&&i%4===0){missing++;event='帧 '+i+' 缺失，时间戳仍前进';active=1;}
      else{received++;event='记录帧 '+i+' 的时间戳 '+elapsed.toFixed(1)+' ms';active=2;}
      trace.push(elapsed);
    }
    const estimate=received*1000/30;
    yield frame(['30 fps 假设',received+' 帧',elapsed.toFixed(1)+' ms',missing+' 帧缺失'],active,[metric('时间戳差',elapsed.toFixed(1)+' ms'),metric('帧数估计',estimate.toFixed(1)+' ms'),metric('估计误差',(estimate-elapsed).toFixed(1)+' ms')],event,trace,'时间戳 / ms');
  }
}
/** 按到达顺序计算单位向量余弦，再以独立预算判断执行候选。 */
function* vectors(scenario: Scenario, limit: number, custom?: SandboxParameters) {
  const angles=[72,18,110,45,9,135,32,90,61,15,120,27];
  const budget=custom?custom[0]:scenario==='fault'?3:scenario==='compare'?1:6;
  const threshold=custom?custom[1]/100:.5;
  let used=0,best=-1,accepted=0;const trace=[0];let event='查询向量 (1, 0)，等待候选';let active=0;
  for(let step=0;step<=limit;step++){
    if(step){
      const i=step-1;
      const score=Math.cos(angles[i]*Math.PI/180),cost=1+(i%3);
      active=2;
      if(score<threshold){event='候选 '+(i+1)+'：相似度 '+score.toFixed(3)+'，低于阈值';}
      else if(used+cost>budget){event='候选 '+(i+1)+'：相似度合格，但资源预算不足';}
      else{used+=cost;accepted++;best=Math.max(best,score);event='候选 '+(i+1)+'：通过筛选，消耗 '+cost+' 单位预算';active=3;}
      trace.push(used);
    }
    yield frame(['查询向量',step+' 个候选',used+' / '+budget+' 单位',accepted+' 个通过'],active,[metric('最高已接受相似度',best<0?'—':best.toFixed(3)),metric('已用预算',used+' / '+budget),metric('接受候选',accepted)],event,trace,'累计资源使用');
  }
}
/** 合成权限规则；任何未知或撤销授权都不进入效果集合。 */
function* authorization(scenario: Scenario, limit: number, custom?: SandboxParameters) {
  const actions=['read','write','execute','read','network','write','read','execute','network','read','write','read'];
  const effects:string[]=[];let blocked=0;const trace=[0];let event='等待虚构工具请求';let active=0;
  for(let step=0;step<=limit;step++){
    if(step){
      const i=step-1;
      const action=actions[i];
      const approved=action==='read'||((custom?custom[0]===1:scenario==='compare')&&action==='write'&&i<6);
      const revoked=custom?i>=custom[1]:scenario==='fault'&&i>=5;
      if(approved&&!revoked){effects.push(action);active=3;event='请求 '+(i+1)+' / '+action+'：授权有效，记录合成效果';}
      else{blocked++;active=2;event='请求 '+(i+1)+' / '+action+'：'+(revoked?'授权已撤销':'未获授权')+'，拒绝';}
      trace.push(effects.length);
    }
    yield frame([step+' 个请求',(custom?step>custom[1]:scenario==='fault'&&step>5)?'授权撤销':'最小权限',blocked+' 项拒绝',effects.length+' 项效果'],active,[metric('允许',effects.length),metric('拒绝',blocked),metric('未授权效果',0)],event,trace,'累计获准效果');
  }
}
/** 离散事件调度：失败任务回队，只有完成回执才进入完成集合。 */
function* dispatch(scenario: Scenario, limit: number, custom?: SandboxParameters) {
  const capacity=custom?custom[0]:scenario==='compare'?1:3;
  const failure=custom?(custom[1]===0?0:custom[1]+1):scenario==='fault'?3:0;
  const pending=Array.from({length:12},(_,i)=>i+1),running:number[]=[];
  const done=new Set<number>();let retries=0;const trace=[0];let event='12 个等时长任务进入队列';let active=0;
  for(let step=0;step<=limit;step++){
    if(step){
      const i=step;
      let failed=0;
      while(running.length){const job=running.shift()!;if(failure===i&&failed===0){pending.unshift(job);failed=job;retries++;}else done.add(job);}
      const available=failure>0&&i>=failure&&i<=failure+1?capacity-1:capacity;
      while(running.length<available&&pending.length)running.push(pending.shift()!);
      active=failed?0:done.size===12?3:running.length?2:1;
      event=failed?'任务 '+failed+' 失去设备，回到队列':'完成 '+done.size+' / 12；运行 '+running.length+'，等待 '+pending.length;
      trace.push(done.size);
    }
    yield frame([pending.length+' 等待',capacity+' 台配置设备',running.length+' 运行',done.size+' 完成'],active,[metric('完成任务',done.size+' / 12'),metric('回队重试',retries),metric('等待 / 运行',pending.length+' / '+running.length)],event,trace,'累计完成任务');
  }
}
/** 每条路径只推进一次，逐步输出独立证据快照；构建端和浏览器共用相同模型。 */
export function engineeringSeries(id:LabId, scenario:Scenario, raw=engineeringSteps, parameters?:SandboxParameters):Iterable<EngineeringFrame> {
  const step=Math.round(Math.max(0,Math.min(engineeringSteps,Number.isFinite(raw)?raw:0)));
  const mode=scenarios.includes(scenario)?scenario:'normal';
  const custom=parameters?normalizeSandbox(id,parameters):undefined;
  switch(id){case 'appserver':return execution(mode,step,custom);case 'memrix':return sampling(mode,step,custom);case 'framix':return timing(mode,step,custom);case 'fabric':return vectors(mode,step,custom);case 'mind':return authorization(mode,step,custom);case 'aether':return dispatch(mode,step,custom);}
}

/** 保留原有单帧入口，避免知识章节维护第二套状态模型。 */
export function engineeringFrame(id:LabId,scenario:Scenario,raw:number,parameters?:SandboxParameters):EngineeringFrame {
  return Array.from(engineeringSeries(id,scenario,raw,parameters)).at(-1)!;
}
