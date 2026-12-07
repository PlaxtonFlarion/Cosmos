import type {AetherEvidence} from './aether-constellation.ts';
/** Aether d2f29f7 的证据投影代表性模型，不访问日志、文件或真实设备。 */
export function timelineEvent(recording:boolean,count:number,started:number,at:number){
 if(![count,started,at].every(Number.isSafeInteger)||count<0||count>10000||started<=0||at<=0)throw new RangeError('无效教学时间线');
 const accepted=recording&&count<10000;
 const total=count+Number(accepted);
 return {accepted,total,recent:Math.min(total,30),offset:accepted?at-started:null};
}
export function evidenceText(value:string){
 const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{ignoreBOM:true});
 const raw=encoder.encode(value);
 if(raw.length<=4096)return {text:decoder.decode(raw),bytes:raw.length,truncated:false};
 let end=4096;
 while((raw[end]&0xc0)===0x80)end--;
 return {text:decoder.decode(raw.slice(0,end)),bytes:end,truncated:true};
}
export function projectReference(id:string){
 const invalid=id!==''&&(id.length!==32||!/^[a-f0-9]{32}$/.test(id));
 return {id:invalid?'':id,invalid};
}
export function effectDecision(reserved:boolean,context:boolean,callOk:boolean,receipt:boolean,uncertainWritten:boolean,confirmedWritten:boolean){
 if(!reserved)return {dispatched:false,state:'reservation-unconfirmed'} as const;
 if(!context||!callOk||!receipt)return {dispatched:context,state:uncertainWritten?'uncertain':'record-unconfirmed'} as const;
 return {dispatched:true,state:confirmedWritten?'confirmed':'confirmation-unconfirmed'} as const;
}
export function retirementAllowed(operation:'acquire'|'renew'|'release',state:'pending'|'uncertain'|'confirmed',released:boolean,manual:boolean,noKey:boolean,owner:boolean,leaseEpoch:number,deviceEpoch:number,proofMatches:boolean){
 return operation!=='acquire'&&state==='uncertain'&&released&&manual&&noKey&&owner&&Number.isSafeInteger(leaseEpoch)&&leaseEpoch>=0&&Number.isSafeInteger(deviceEpoch)&&deviceEpoch>leaseEpoch&&proofMatches;
}
function e(id:string,choice:string,result:string,note:string,labels:AetherEvidence['labels'],values:AetherEvidence['values'],states:AetherEvidence['states']):AetherEvidence{return {id,choice,result,note,labels,values,nodes:labels,states};}
function timeline(id:string,choice:string,recording:boolean,count:number,started:number,at:number){
 const d=timelineEvent(recording,count,started,at);
 return e(id,choice,d.accepted?'追加事件 · 更新摘要':'不接受新增事件','固定已知事件计数，假定追加及清单持久化成功；摘要仅保留最近 30 条，最多记录 10000 条事件。偏移为事件时间减采集开始时间，负值不自动修正，也不证明因果关系。',['事件总数','摘要条数','事件偏移'],[String(d.total),String(d.recent),d.offset===null?'无':d.offset+' ms'],[d.accepted,d.recent>0,d.offset!==null]);
}
function projection(id:string,choice:string,value:string,reference:string){
 const t=evidenceText(value),r=projectReference(reference);
 return e(id,choice,r.invalid?'非法引用已移除':t.truncated?'文本在字符边界截断':r.id?'保留合法格式引用':'保留文本证据','假定已有有效的有序步骤报告。文本最多 4096 个 UTF-8 字节，截断保持字符边界；引用仅检查 32 位小写十六进制格式，不证明文件存在或访问权限。',['文本字节','文本截断','产物引用'],[String(t.bytes),t.truncated?'是':'否',r.invalid?'非法':r.id?'格式合法':'无'],[t.bytes>0,t.truncated,!!r.id]);
}
function effect(id:string,choice:string,reserved:boolean,context:boolean,callOk:boolean,receipt:boolean,uncertainWritten:boolean,confirmedWritten:boolean){
 const d=effectDecision(reserved,context,callOk,receipt,uncertainWritten,confirmedWritten);
 return e(id,choice,{'reservation-unconfirmed':'预留未确认 · 不派发',uncertain:'保留不确定记录','record-unconfirmed':'终态写入未确认','confirmation-unconfirmed':'确认写入未知 · 不覆盖',confirmed:'历史回执已确认'}[d.state],'只有明确预留成功才允许派发。外部效果或写入未知不自动重试；确认写入失败可能已提交，不能覆盖其状态。历史回执不是当前控制权。',['预留确认','调用派发','记录结论'],[reserved?'是':'否',d.dispatched?'是':'否',d.state==='confirmed'?'confirmed':d.state==='uncertain'?'uncertain':'未确认'],[reserved,d.dispatched,d.state==='confirmed']);
}
function retirement(id:string,choice:string,operation:'acquire'|'renew'|'release',state:'pending'|'uncertain'|'confirmed',released:boolean,old:number,current:number,match:boolean){
 const ok=retirementAllowed(operation,state,released,true,true,true,old,current,match);
 return e(id,choice,ok?'允许记录历史隔离凭证':'不满足历史隔离条件','假定同一主体、手动租约、无 API Key；只允许 uncertain 的 renew/release，旧租约已释放且设备代次严格更新，并在持久写入时比对完整观察凭证。历史隔离不证明原操作成功。',['旧租约代次','设备代次','隔离凭证'],[String(old),String(current),ok?'可记录':'拒绝'],[released,current>old,ok]);
}
const ref='a'.repeat(32);
export const aetherEvidence={
 timeline:[timeline('first','第一条事件',true,0,1000,1010),timeline('recent','摘要滚动边界',true,30,1000,1030),timeline('negative','事件时间早于起点',true,1,1000,990),timeline('limit','最后允许事件',true,9999,1000,1050),timeline('full','事件数量达上限',true,10000,1000,1060),timeline('sealed','采集已封存',false,5,1000,1070)],
 'execution-evidence':[projection('plain','短文本无产物','观察完成',''),projection('exact','恰好 4096 字节','a'.repeat(4096),''),projection('overflow','文本超限','a'.repeat(4097),''),projection('utf8','多字节字符边界','a'.repeat(4095)+'光',''),projection('valid','合法格式产物引用','观察完成',ref),projection('invalid','非法格式产物引用','观察完成','not-an-id')],
 'pending-recovery':[effect('reserve','预留未确认',false,true,true,true,true,true),effect('cancel','预留后上下文取消',true,false,false,false,true,false),effect('call','外部调用结果未知',true,true,false,false,true,false),effect('invalid','回执身份无效',true,true,true,false,true,false),effect('record','不确定记录写入失败',true,true,false,false,false,false),effect('confirm','确认写入未确认',true,true,true,true,false,false),effect('success','历史回执已确认',true,true,true,true,false,true),retirement('fenced','旧租约已释放且代次更新','renew','uncertain',true,2,3,true),retirement('stale','设备代次未更新','release','uncertain',true,2,2,true),retirement('pending','仍处于 pending','release','pending',true,2,3,true),retirement('acquire','未知申请不能走此路径','acquire','uncertain',true,2,3,true),retirement('changed','持久凭证已变化','release','uncertain',true,2,3,false)],
} as const satisfies Record<string,readonly AetherEvidence[]>;
