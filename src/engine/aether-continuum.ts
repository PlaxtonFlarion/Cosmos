import {evidenceHold} from './knowledge-director.ts';
import type {DirectorCue} from './knowledge-director-clock.ts';
import {topology} from './aether-constellation.ts';
import {leaseGrant,actionAdmission} from './aether-control.ts';
import {upgradeSwitch,upgradeConfirmation} from './aether-governance.ts';
type State='idle'|'active'|'done';
type Node=Readonly<{id:string;label:string;evidence:string;state:State;historicalFocus:boolean}>;
export type AetherFilmName='Awakening'|'Sovereignty'|'Rebirth';
export type AetherFrame=Readonly<{film:AetherFilmName;id:string;title:string;facts:string;note:string;event:string;nodes:readonly Node[]}>;
export function isAetherFrame(frame:unknown):frame is AetherFrame{
 return typeof frame==='object'&&frame!==null&&'film' in frame&&(frame.film==='Awakening'||frame.film==='Sovereignty'||frame.film==='Rebirth')&&'nodes' in frame;
}
const node=(id:string,label:string,evidence:string,state:State,historicalFocus:boolean):Node=>({id,label,evidence,state,historicalFocus});
function frame(film:AetherFilmName,id:string,title:string,event:string,note:string,nodes:readonly Node[]):AetherFrame{
 return {film,id,title,event,note,nodes,facts:nodes.map(n=>n.label+' '+n.evidence).join(' · ')};
}
/** 固定合成正向历史；不是独立反例的串接，不执行真实设备或发布操作。 */
const awakening=Array.from({length:4},(_,i)=>{
 const t=topology(i>=1,i>=2,i===3?3:0);
 return frame('Awakening','awake-'+i,['节点启动','连接建立','清单提交','控制候选'][i],['启动','连接','清单','就绪'][i],
 ['两个教学节点已启动，尚未连接中心。','同一节点身份建立连接，清单尚未持久接受。','中心已接受两个节点清单，控制仍未就绪。','三台合成设备满足控制候选条件；仍须独立授权及租约。'][i],
 [node('nodes','节点',t.online?'已连接':'已启动',t.online?'done':'active',i<=1),node('inventory','清单',t.inventory?'已提交':'待提交',t.inventory?'done':'idle',i===2),node('control','候选',String(t.candidates),t.candidates?'done':'idle',i===3)]);
});
// 授权及派发只定义一次合法历史；释放后的帧保留旧响应，不重新派发。
const historicalGrant=leaseGrant(true,true,true,true,false,true,true);
const historicalResponse=actionAdmission(historicalGrant.active,true,historicalGrant.active,true,true)==='dispatch';
const sovereignty=Array.from({length:5},(_,i)=>{
 const active=i>=2&&i<4&&historicalGrant.active;
 const response=i>=3&&historicalResponse;
 return frame('Sovereignty','lease-'+i,['资源可用','申请与预留','独占授权','动作响应','释放与清理'][i],['可用','预留','授权','响应','释放'][i],
 ['设备具备控制候选条件，尚无租约。','中心持久预留同一租约 L1，尚不能派发动作。','节点确认新代次授权，中心激活 L1，尚未执行本例动作。','在有效租约及再次校验后派发一个动作，本例取得协议响应；不推断其他外部效果。','本例收到释放确认，旧会话清理完毕，中心完成释放；设备可重新参与候选选择。'][i],
 [node('device','设备',i===0||i===4?'可用':i===1?'预留':'独占',i===0||i===4?'done':'active',i===0||i===4),node('lease','租约',i===0?'无':i===1?'待激活':i===4?'已释放':active?'L1 有效':'未激活',i===0?'idle':i===1?'active':'done',i===1||i===2||i===4),node('action','动作',response?'有响应':'未派发',response?'done':'idle',i===3)]);
});
const rebirth=Array.from({length:5},(_,i)=>{
 const admission=upgradeSwitch(i>=2,i>=2,i>=2,i<2?1:0,0,false,i>=2);
 const confirmation=upgradeConfirmation(i===4,i===4,i===4,i===4,i===4);
 return frame('Rebirth','rebirth-'+i,['正常运行','排空旧工作','候选验证','程序切换','重新就绪'][i],['运行','排空','验证','切换','确认'][i],
 ['旧程序 V1 正常运行，本例仍有一个工作占用。','中心暂停新设备会话，旧工作继续至完成，不强行中断。','候选 V2 通过签名、兼容性及包完整性验证；中心和节点均已排空。','切换条件满足，监督器停止旧工作进程并启动新版；尚无新版成功证明。','本例新版通过本地健康检查、中心新鲜构建确认及持久完成，恢复设备分配；不证明真实设备均已就绪。'][i],
 [node('worker','程序',i<3?'V1':i===3?'V2 启动':'V2 已确认',i===3?'active':'done',i===0||i===3),node('drain','分配',i===0?'正常':i===1?'排空中':i===4?'已恢复':'已暂停',i===1?'active':'done',i===1||i===4),node('release','候选',i<2?'待验证':i===4&&confirmation.succeeded?'已完成':admission.canSwitch?'已验证':'未通过',i<2?'idle':i===4?'done':'active',i===2||i===4)]);
});
export const aetherChronologies={'hybrid-topology':awakening,'device-lease':sovereignty,'node-upgrades':rebirth} as const;
export type AetherChronologyKind=keyof typeof aetherChronologies;
export function isAetherChronology(kind:string):kind is AetherChronologyKind{return Object.hasOwn(aetherChronologies,kind);}
export const aetherFilmTitles={'hybrid-topology':'Awakening · 连接觉醒','device-lease':'Sovereignty · 控制权','node-upgrades':'Rebirth · 节点重生'} as const;
export function aetherFilm(kind:AetherChronologyKind){
 const frames=aetherChronologies[kind],anchors:Record<string,readonly [number,number]>={};
 frames[0].nodes.forEach((n,i)=>{anchors[n.id]=[66+114*i,104];});
 let start=0;
 const cues:DirectorCue[]=frames.map((f,i)=>{
  const hold=i===0?1000:evidenceHold(f.facts,f.note),travel=i===frames.length-1?0:kind==='hybrid-topology'?950:kind==='device-lease'?1150:1250;
  const cue={frameId:f.id,start,hold,travel};start+=hold+travel;return cue;
 });
 const shots=frames.map(f=>{
  const focus=f.nodes.filter(n=>n.historicalFocus),x=focus.reduce((sum,n)=>sum+anchors[n.id][0],0)/focus.length;
  return [x/3.6,104/2.2,1+.035*(focus.length===1?1:0),focus.length===1?.85:.65];
 });
 const related=frames[0].nodes.map((_,j)=>frames.flatMap((f,i)=>i===0||f.nodes[j].historicalFocus||f.nodes[j].evidence!==frames[i-1].nodes[j].evidence?[i]:[]));
 return {frames,anchors,cues,shots,related,changes:frames.map(f=>({label:f.event,detail:f.note,signals:[] as string[]})),nodes:frames.map(f=>f.nodes),bend:kind==='hybrid-topology'?-96:kind==='device-lease'?100:-124};
}
