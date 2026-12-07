import type {AetherEvidence} from './aether-constellation.ts';
/** Aether d2f29f7 代表性控制门禁，不连接真实设备或 Appium。 */
export function actionAdmission(before:boolean,gate:boolean,after:boolean,context:boolean,supported:boolean){
 return !before?'denied':!context?'cancelled':!gate?'waiting':!after?'stale':!supported?'unsupported':'dispatch';
}
export function sessionDecision(closed:boolean,failed:boolean,established:boolean,readOnly:boolean,callError:boolean){
 if(closed||failed||!established)return {called:false,failed,result:'blocked'} as const;
 return {called:true,failed:callError&&!readOnly,result:callError?readOnly?'read-error':'unknown':'response'} as const;
}
export function leaseGrant(ready:boolean,newer:boolean,valid:boolean,cleanup:boolean,isolated:boolean,grantReceipt:boolean,activated:boolean){
 const admitted=ready&&newer&&valid;
 const nodeGranted=admitted&&cleanup&&!isolated&&grantReceipt;
 return {admitted,nodeGranted,active:nodeGranted&&activated};
}
export function renewLease(sameId:boolean,sameEpoch:boolean,now:number,expires:number,next:number,live:boolean){
 if(![now,expires,next].every(Number.isSafeInteger)||now<0||expires<0||next<0)throw new RangeError('无效教学时钟');
 const accepted=sameId&&sameEpoch&&expires>now&&next>now&&live;
 return {accepted,expires:accepted?Math.max(expires,next):expires};
}
function e(id:string,choice:string,result:string,note:string,labels:AetherEvidence['labels'],values:AetherEvidence['values'],states:AetherEvidence['states']):AetherEvidence{return {id,choice,result,note,labels,values,nodes:labels,states};}
function action(id:string,choice:string,before:boolean,gate:boolean,after:boolean,context:boolean,supported:boolean){
 const d=actionAdmission(before,gate,after,context,supported);
 return e(id,choice,{denied:'初次权威校验未通过',cancelled:'上下文已取消',waiting:'等待设备执行门',stale:'等待期间控制权失效',unsupported:'设备不支持动作',dispatch:'允许派发 · 未确认结果'}[d],'合成动作经过中心与节点的代表性门禁；等待串行门后重新检查权威，派发不是完成。本例不模拟整个调用链或外部效果。',['初次校验','设备执行门','动作派发'],[before?'通过':'拒绝',!before||!context?'未检查':gate?'已取得':'等待',d==='dispatch'?'允许':d==='waiting'?'待定':'拒绝'],[before,before&&context&&gate,d==='dispatch']);
}
function session(id:string,choice:string,closed:boolean,failed:boolean,established:boolean,readOnly:boolean,callError:boolean){
 const d=sessionDecision(closed,failed,established,readOnly,callError);
 return e(id,choice,{blocked:'会话不可执行',response:'取得协议响应', 'read-error':'只读请求失败 · 不污染会话',unknown:'写操作结果未知 · 会话锁定'}[d.result],'对应已建立会话的 WebDriver 请求分支；输入已通过协议校验。只读查找的传输错误不设置失败锁，写操作调用错误会设置失败锁；协议响应仍需独立解释。',['会话入口','请求类型','失败锁'],[d.called?'已调用':'未调用',readOnly?'只读':'写操作',d.failed?'已设置':'未设置'],[d.called,readOnly,d.failed]);
}
function grant(id:string,choice:string,ready:boolean,newer:boolean,valid:boolean,cleanup:boolean,isolated:boolean,receipt:boolean,activated:boolean){
 const d=leaseGrant(ready,newer,valid,cleanup,isolated,receipt,activated);
 return e(id,choice,d.active?'中心租约已激活':d.nodeGranted?'节点授权成功 · 中心未激活':d.admitted?'授权尚未确认':'初次授权门禁拒绝','假定中心已预留身份；节点拒绝旧代次或过期授权，并等待旧会话清理。节点成功后中心仍需激活记录。未确认不表示节点没有发生效果。',['初次授权','节点授权','中心激活'],[d.admitted?'通过':'拒绝',d.nodeGranted?'确认':'未确认',d.active?'active':'未激活'],[d.admitted,d.nodeGranted,d.active]);
}
function renew(id:string,choice:string,sameId:boolean,sameEpoch:boolean,now:number,expires:number,next:number,live:boolean){
 const d=renewLease(sameId,sameEpoch,now,expires,next,live);
 return e(id,choice,d.accepted?'有效续租 · 期限单调':'续租拒绝','本例使用逻辑秒；身份及代次匹配、现有和请求期限均严格晚于当前时间、上下文有效，才允许续约。有效的迟到续约不会缩短期限。',['原期限','请求期限','保留期限'],[expires+' s',next+' s',d.expires+' s'],[expires>now,next>now,d.accepted]);
}
export const aetherControl={
 'remote-control':[action('ready','控制权有效且门空闲',true,true,true,true,true),action('denied','初次权威校验失败',false,true,true,true,true),action('wait','同设备执行门占用',true,false,true,true,true),action('stale','等待期间租约失效',true,true,false,true,true),action('cancel','等待期间请求取消',true,true,true,false,true),action('unsupported','设备不支持动作',true,true,true,true,false)],
 'ui-automation':[session('response','已建立会话取得响应',false,false,true,false,false),session('read-error','只读查询传输失败',false,false,true,true,true),session('write-error','写操作传输失败',false,false,true,false,true),session('locked','已有未知写操作',false,true,true,false,false),session('missing','会话尚未建立',false,false,false,true,false),session('closed','会话已经关闭',true,false,true,true,false)],
 'device-lease':[grant('grant','新代次授权并激活',true,true,true,true,false,true,true),grant('old','旧代次授权',true,false,true,true,false,true,true),grant('cleanup','旧会话清理未完成',true,true,true,false,false,true,true),grant('isolated','设备仍处于隔离',true,true,true,true,true,true,true),grant('activate','中心激活未确认',true,true,true,true,false,true,false),renew('extend','有效期限延长',true,true,10,20,30,true),renew('late','迟到的较短续约',true,true,10,30,20,true),renew('expired','原期限恰好到期',true,true,20,20,30,true),renew('epoch','续约代次不匹配',true,false,10,20,30,true)],
} as const satisfies Record<string,readonly AetherEvidence[]>;
