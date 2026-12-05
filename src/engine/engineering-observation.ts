import { engineeringSteps,normalizeSandbox,type Scenario,type SandboxParameters,type EngineeringFrame } from './engineering-model.ts';
import { createEngineeringReplay,replayModes } from './engineering-topology.ts';
import type { LabId } from './micro-labs.ts';

export type Experiment = { mode:Scenario; step:number; parameters?:SandboxParameters };
/** 仅分享有界合成参数，不保存用户数据、执行日志或任意 URL。 */
export function encodeExperiment(id:LabId,experiment:Experiment) {
  return ['v1',id,experiment.mode,experiment.step,...(experiment.parameters?normalizeSandbox(id,experiment.parameters):[])].join(':');
}
export function decodeExperiment(id:LabId,raw:string|null):Experiment|undefined {
  if(!raw||raw.length>80)return;
  const parts=raw.split(':');
  if((parts.length!==4&&parts.length!==6)||parts[0]!=='v1'||parts[1]!==id)return;
  const mode=replayModes.find(value=>value===parts[2]);
  if(!mode||!/^\d{1,2}$/.test(parts[3]))return;
  const step=Number(parts[3]);
  if(step>engineeringSteps)return;
  if(parts.length===4)return {mode,step};
  if(!parts.slice(4).every(value=>/^\d{1,2}$/.test(value)))return;
  const values:SandboxParameters=[Number(parts[4]),Number(parts[5])];
  const parameters=normalizeSandbox(id,values);
  if(parameters.some((value,i)=>value!==values[i]))return;
  return {mode,step,parameters};
}
export function observationFrame(replay:ReturnType<typeof createEngineeringReplay>,experiment:Experiment) {
  return replay.at(experiment.step)[replayModes.indexOf(experiment.mode)];
}
/** 快照持有不可变的配置与数值副本；切换沙箱后不会引用新运行结果。 */
export function captureExperiment(experiment:Experiment,frame:EngineeringFrame) {
  return {experiment:{...experiment,parameters:experiment.parameters?[...experiment.parameters] as SandboxParameters:undefined},
    value:frame.trace.at(-1)!,trend:frame.trend,metrics:frame.metrics.map(metric=>({...metric}))};
}
export function compareExperiment(snapshot:ReturnType<typeof captureExperiment>,current:EngineeringFrame) {
  const delta=current.trace.at(-1)!-snapshot.value;
  return {delta:Math.round(delta*1000)/1000,metrics:current.metrics.map((metric,i)=>({label:metric.label,before:snapshot.metrics[i].value,after:metric.value,changed:metric.value!==snapshot.metrics[i].value}))};
}
/** 只暴露当前步及之前的事件；关注分支不是故障严重度。 */
export function observationEvents(replay:ReturnType<typeof createEngineeringReplay>,experiment:Experiment) {
  return Array.from({length:experiment.step+1},(_,step)=>{
    const {frame,flow}=observationFrame(replay,{...experiment,step});
    return {step,event:frame.event,value:frame.trace[step],attention:flow.attention};
  });
}
