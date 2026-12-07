type Metrics=readonly [string,string,string];
type Evidence=Readonly<{id:string;choice:string;result:string;note:string;labels:Metrics;values:Metrics}>;
export type LoadStage='pending'|'done'|'failed'|'reused';
type LoadCase=Evidence&Readonly<{kind:'load';stages:readonly [LoadStage,LoadStage,LoadStage]}>;
type BatchCase=Evidence&Readonly<{kind:'batch';batches:readonly number[];capacity:number}>;
type ResourceCase=Evidence&Readonly<{kind:'resource';config:ComputeConfig}>;
export type IntelligenceCase=LoadCase|BatchCase|ResourceCase;
/** 固定教学输入：同一实例生命周期，不模拟真实平台的调度与故障恢复。 */
export function loadModel(ready:boolean,loadSucceeds:boolean,inferenceSucceeds=true){
 const loaded=ready||loadSucceeds;
 return {loads:ready?0:1,ready:loaded,completed:loaded&&inferenceSucceeds?1:0,stages:['done',ready?'reused':loaded?'done':'failed',!loaded?'pending':inferenceSucceeds?'done':'failed'] as const};
}
function inference(id:string,choice:string,ready:boolean,success:boolean,inferenceSucceeds=true):LoadCase{
 const m=loadModel(ready,success,inferenceSucceeds);
 return {kind:'load',id,choice,stages:m.stages,result:!m.ready?'装载失败 · 不执行推理':!m.completed?'模型就绪 · 推理失败':ready?'复用已就绪模型':'装载完成 · 执行推理',note:'装载调用数只统计本例新增调用；装载完成后才允许教学推理步骤。模型就绪和推理成功是独立事实，本例使用合成结果。',labels:['新增装载','模型就绪','教学完成数'],values:[String(m.loads),m.ready?'是':'否',String(m.completed)]};
}
export const batchCapacity=16;
export function partitionBatches(count:number,capacity=batchCapacity){
 if(!Number.isSafeInteger(count)||count<0||!Number.isSafeInteger(capacity)||capacity<1)throw new RangeError('批次输入无效');
 return Array.from({length:Math.ceil(count/capacity)},(_,i)=>Math.min(capacity,count-i*capacity));
}
function batch(id:string,choice:string,count:number):BatchCase{
 const batches=partitionBatches(count),slots=batches.length*batchCapacity;
 return {kind:'batch',id,choice,batches,capacity:batchCapacity,result:batches.length+' 个批次 · '+count+' 个输入',note:'以容量 16 的槽位划分输入：'+batches.join(' + ')+'。未使用槽位不等于真实计算空闲时间；未测量吞吐。',labels:['输入数量','批次数量','槽位占用率'],values:[String(count),String(batches.length),(count/slots*100).toFixed(1)+'%']};
}
type ComputeConfig=Readonly<{id:string;name:string;memory:number;maxContainers:number;gpu:string|null}>;
/** Fabric 87c8d67: units/unit_cognitive, unit_vision, unit_sequential 的 @app.cls 声明。 */
export const computeConfigs=[
 {id:'embedding',name:'Embedding',memory:8192,maxContainers:1,gpu:'A10G'},
 {id:'crossenc',name:'CrossEncoder',memory:2048,maxContainers:1,gpu:null},
 {id:'yolo',name:'YOLO',memory:4096,maxContainers:1,gpu:null},
 {id:'sequential',name:'Sequential',memory:8192,maxContainers:1,gpu:null},
] as const satisfies readonly ComputeConfig[];
function resource(config:ComputeConfig):ResourceCase{
 return {kind:'resource',id:config.id,choice:config.name,config,result:config.name+' · 静态资源声明',note:'内存与最大容器数取自该计算单元源码。GPU '+(config.gpu?'显式声明为 '+config.gpu:'未显式声明')+'；图面不是实时使用量。',labels:['内存配置','容器上限','GPU 声明'],values:[config.memory+' MiB',String(config.maxContainers),config.gpu??'未声明']};
}
export const fabricIntelligence={
 inference:[inference('cold','首次装载',false,true),inference('warm','模型已就绪',true,true),inference('failed','装载失败',false,false),inference('infer-failed','就绪后推理失败',true,true,false)],
 'batch-throughput':[batch('partial','8 个输入',8),batch('full','16 个输入',16),batch('multiple','35 个输入',35)],
 'compute-resources':computeConfigs.map(resource),
} as const;
