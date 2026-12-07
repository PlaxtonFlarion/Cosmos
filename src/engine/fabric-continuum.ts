import {evidenceHold} from './knowledge-director.ts';
import type {DirectorCue} from './knowledge-director-clock.ts';
import {loadModel} from './fabric-intelligence.ts';
import {materialization} from './fabric-isolation.ts';
import {observeRun} from './fabric-compute.ts';

type State='idle'|'active'|'done';
type Node=Readonly<{id:string;label:string;evidence:string;state:State;historicalFocus:boolean}>;
export type FabricFrame=Readonly<{id:string;title:string;facts:string;note:string;event:string;nodes:readonly Node[]}>;
const node=(id:string,label:string,evidence:string,state:State,historicalFocus:boolean):Node=>({id,label,evidence,state,historicalFocus});
function frame(id:string,title:string,event:string,note:string,nodes:readonly Node[]):FabricFrame{
 return {id,title,event,note,nodes,facts:nodes.map(n=>n.label+' '+n.evidence).join(' · ')};
}
/** 独立合成正向历史，不把互斥实验串接。仅以历史边界更新事实。 */
const inference=Array.from({length:4},(_,i)=>{
 const ready=i>=1,started=i>=2,completed=i===3?loadModel(false,true,true).completed:0;
 return frame('load-'+i,['实例启动','模型就绪','请求进入','推理完成'][i],['启动','装载','进入','完成'][i],
 ['同一教学实例已启动，模型尚未就绪。','模型已装载，尚未执行请求。','已就绪模型接收本例请求，不预判成功。','本例选择成功路径，不代表真实模型必然成功。'][i],
 [node('instance','实例','已启动','done',i===0),node('model','模型',ready?'已就绪':'待装载',ready?'done':'idle',i===1),node('request','推理',completed?'成功':started?'执行中':'未执行',completed?'done':started?'active':'idle',i>=2)]);
});
const sources=['archive','repository','files'] as const;
const preparation=Array.from({length:5},(_,i)=>{
 const root=i>=1,completed=sources.slice(0,Math.max(0,i-1)),m=materialization(completed,null,root);
 return frame('space-'+i,['声明来源','根目录就绪','归档完成','仓库完成','文件完成'][i],['声明','根目录','归档','仓库','文件'][i],
 ['固定声明三类来源，尚未准备根目录。','根目录成功，来源仍待处理。','按顺序完成归档，后续来源尚未完成。','仓库来源准备完成，仍待文件来源。','三类来源均已准备；不证明真实执行成功。'][i],
 [node('root','根目录',root?'已准备':'待准备',root?'done':'idle',i<=1),...sources.map((s,j)=>node(s,['归档','仓库','文件'][j],m.stages[j].state==='done'?'已完成':'待准备',m.stages[j].state==='done'?'done':'idle',i===j+2))]);
});
const execution=Array.from({length:5},(_,i)=>{
 const status=i<2?'pending':i===2?'running':'succeeded',seen=i===4?observeRun(true,true,'succeeded',true):null;
 return frame('run-'+i,['提交前','受理请求','运行中','成功终态','查询记录'][i],['基线','受理','执行','终态','查询'][i],
 ['本例尚未创建 Run。','异步请求返回 R1 的 pending 记录。','同一身份进入 running，尚无终态。','本例成功终态已记录，不代表会话已销毁。','读取同一成功记录，不重复执行任务。'][i],
 [node('identity','身份',i===0?'未创建':'R1',i?'done':'idle',i===1),node('execution','执行',i===0?'未受理':status,status==='succeeded'?'done':i===2?'active':'idle',i===2||i===3),node('result','记录',seen?'已读取':i>=3?'已保存':'无终态',i>=3?'done':'idle',i===4)]);
});
export const fabricChronologies={inference,'workspace-materialization':preparation,'sync-async-run':execution} as const;
export type FabricChronologyKind=keyof typeof fabricChronologies;
export function isFabricChronology(kind:string):kind is FabricChronologyKind{return Object.hasOwn(fabricChronologies,kind);}
export function fabricFilm(kind:FabricChronologyKind){
 const frames=fabricChronologies[kind];
 const anchors:Record<string,readonly [number,number]>={};
 frames[0].nodes.forEach((n,i)=>{anchors[n.id]=[frames[0].nodes.length===4?52+85*i:66+114*i,104];});
 let start=0;
 const cues:DirectorCue[]=frames.map((f,i)=>{
  const hold=i===0?1000:evidenceHold(f.facts,f.note),travel=i===frames.length-1?0:1050;
  const cue={frameId:f.id,start,hold,travel};start+=hold+travel;return cue;
 });
 const shots=frames.map(f=>{
  const focus=f.nodes.filter(n=>n.historicalFocus),x=focus.length?focus.reduce((sum,n)=>sum+anchors[n.id][0],0)/focus.length:180;
  return [x/3.6,104/2.2,1+.035*(focus.length===1?1:0),focus.length?.85:.55];
 });
 const related=frames[0].nodes.map((n,j)=>frames.flatMap((f,i)=>i===0||f.nodes[j].historicalFocus||f.nodes[j].evidence!==frames[i-1].nodes[j].evidence?[i]:[]));
 return {frames,anchors,cues,shots,related,changes:frames.map(f=>({label:f.event,detail:f.note,signals:[] as string[]})),nodes:frames.map(f=>f.nodes),bend:kind==='inference'?-84:kind==='workspace-materialization'?84:-104};
}
