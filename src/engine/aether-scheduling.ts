import type {AetherEvidence} from './aether-constellation.ts';
/** Aether d2f29f7 调度选择与持久状态边界；合成模型，不执行任务。 */
export type Candidate=Readonly<{id:string;platform:string;ready:boolean;control:boolean;archived:boolean;upgrading:boolean;draining:boolean;demo:boolean;supports:boolean;permission:'operator'|'admin'|'viewer'|'unknown'}>;
export function selectDevice(devices:readonly Candidate[],platform:string,target:string,reserved:readonly string[],consoleOperation:boolean){
 const eligible=devices.filter(d=>!d.archived&&!d.upgrading&&!d.draining&&d.ready&&d.control&&!reserved.includes(d.id)&&d.platform===platform&&(!target||d.id===target)&&d.supports&&(!consoleOperation||!d.demo));
 let chosen='',unavailable=false;
 for(const d of eligible){if(d.permission==='unknown'){unavailable=true;break;}if(d.permission==='operator'||d.permission==='admin'){chosen=d.id;break;}}
 return {eligible:eligible.length,chosen,unavailable};
}
export function dispatchDecision(active:number,max:number,closing:boolean,already:boolean,candidate:boolean,acquired:boolean,claim:boolean){
 if(![active,max].every(Number.isSafeInteger)||active<0||max<1)throw new RangeError('无效教学容量');
 const reserved=!closing&&active<max&&!already&&candidate;
 const leased=reserved&&acquired;
 return {reserved,leased,running:leased&&claim,slots:active+Number(reserved)};
}
export function recoveryDecision(state:'queued'|'running'|'cancelled',principal:'valid'|'denied'|'unavailable',expired:boolean,acquired:boolean,restart:boolean){
 if(state==='cancelled')return 'cancelled';
 if(state==='running')return restart?'interrupted':'running';
 if(principal==='denied')return 'authorization';
 if(expired)return 'queue-timeout';
 if(principal==='unavailable'||!acquired)return 'queued';
 return 'claim-candidate';
}
function evidence(id:string,choice:string,result:string,note:string,labels:AetherEvidence['labels'],values:AetherEvidence['values'],states:AetherEvidence['states']):AetherEvidence{return {id,choice,result,note,labels,values,nodes:labels,states};}
const base:Candidate={id:'D1',platform:'android',ready:true,control:true,archived:false,upgrading:false,draining:false,demo:false,supports:true,permission:'operator'};
const second:Candidate={...base,id:'D2'};
function pool(id:string,choice:string,devices:readonly Candidate[],reserved:readonly string[]=[],target='',consoleOperation=false){
 const d=selectDevice(devices,'android',target,reserved,consoleOperation);
 return evidence(id,choice,d.unavailable?'权限读取失败 · 暂不选择':d.chosen?'选中 '+d.chosen+' · 尚未取得租约':'无符合条件的候选','固定合成可见清单；候选数为设备条件过滤后、权限读取前的数量。按输入顺序选择，权限读取错误停止本次选择；选中不代表租约成功。',['可见设备','候选设备','选中设备'],[String(devices.length),String(d.eligible),d.chosen||'无'],[devices.length>0,d.eligible>0,!!d.chosen]);
}
function dispatch(id:string,choice:string,active:number,max:number,closing:boolean,already:boolean,candidate:boolean,acquired:boolean,claim:boolean){
 const d=dispatchDecision(active,max,closing,already,candidate,acquired,claim);
 return evidence(id,choice,d.running?'持久任务已领取':d.leased?'租约已取得 · 领取未确认':d.reserved?'已预留 Worker · 尚无租约':'本轮不派发','合成单次调度尝试，Worker 预留先于节点 I/O；领取须仍为 queued，失败后释放预留并按实际情况清理租约。槽数为尝试中的峰值，不是最终占用。',['尝试中槽数','租约确认','任务领取'],[d.slots+'/'+max,d.leased?'是':'否',d.running?'running':'未领取'],[d.reserved,d.leased,d.running]);
}
function recovery(id:string,choice:string,state:Parameters<typeof recoveryDecision>[0],principal:Parameters<typeof recoveryDecision>[1],expired:boolean,acquired:boolean,restart:boolean){
 const d=recoveryDecision(state,principal,expired,acquired,restart);
 return evidence(id,choice,{cancelled:'保留取消终态',interrupted:'中断 · 结果未知 · 不自动重试',running:'保持运行观察',authorization:'授权失败终止', 'queue-timeout':'原排队期限已超',queued:'仍为 queued · 后续扫描', 'claim-candidate':'可尝试领取 · 尚未确认'}[d],'仅讨论排队检查、领取前失败及服务重启。已运行任务重启后中断，不自动回队；排队中的暂时失败不重置原始排队期限。',['原任务状态','主体校验','后续结论'],[state,principal==='valid'?'有效':principal==='denied'?'拒绝':'不可确认',d==='authorization'||d==='queue-timeout'?'failed':d==='claim-candidate'?'待领取':d],[state==='queued',principal==='valid',d==='claim-candidate']);
}
export const aetherScheduling={
 'device-pool':[pool('ready','两个可见候选',[base,second]),pool('reserved','首设备已预留',[base,second],['D1']),pool('permission','首设备仅可查看',[{...base,permission:'viewer'},second]),pool('unknown','权限读取不可用',[{...base,permission:'unknown'},second]),pool('maintenance','升级与排空',[{...base,upgrading:true},{...second,draining:true}]),pool('platform','平台和能力不匹配',[{...base,platform:'ios'},{...second,supports:false}]),pool('target','指定设备已归档',[base,{...second,archived:true}],[],'D2'),pool('demo','控制台真实设备约束',[{...base,demo:true},second],[],'D1',true)],
 'parallel-scheduling':[dispatch('success','有容量且领取成功',1,3,false,false,true,true,true),dispatch('full','Worker 容量已满',3,3,false,false,true,true,true),dispatch('duplicate','同任务已有运行者',1,3,false,true,true,true,true),dispatch('no-candidate','没有可控候选',1,3,false,false,false,true,true),dispatch('lease-conflict','设备租约竞争失败',1,3,false,false,true,false,false),dispatch('claim-conflict','领取前任务已取消',1,3,false,false,true,true,false),dispatch('closing','中心正在关闭',1,3,true,false,true,true,true)],
 requeue:[recovery('lease','领取前租约竞争失败','queued','valid',false,false,false),recovery('unavailable','主体读取暂时不可用','queued','unavailable',false,false,false),recovery('denied','主体明确失权','queued','denied',false,false,false),recovery('timeout','原排队期限已超','queued','valid',true,false,false),recovery('restart','运行中服务重启','running','valid',false,true,true),recovery('cancel','取消终态保留','cancelled','valid',false,true,true),recovery('claim','有效租约后尝试领取','queued','valid',false,true,false)],
} as const satisfies Record<string,readonly AetherEvidence[]>;
