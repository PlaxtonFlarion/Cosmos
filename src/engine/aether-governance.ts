import type {AetherEvidence} from './aether-constellation.ts';
/** Aether d2f29f7 的主体、升级和部署日志代表性门禁；不实施实际管理操作。 */
type Role='viewer'|'operator'|'admin';
export function principalRole(account:Role,disabled:boolean,key:boolean,keyValid:boolean,original:Role,keyRole:Role):Role|'denied'{
 if(disabled)return 'denied';
 if(!key)return account;
 if(!keyValid)return 'denied';
 return account==='viewer'||original==='viewer'||keyRole==='viewer'?'viewer':'operator';
}
export function leaseAuthorized(enabled:boolean,identified:boolean,owner:boolean,admin:boolean,key:boolean,keyMatches:boolean){
 return enabled&&identified&&(owner||admin)&&(!key||keyMatches);
}
export function upgradeSwitch(compatible:boolean,signature:boolean,archive:boolean,leases:number,jobs:number,capture:boolean,localReady:boolean){
 if(![leases,jobs].every(n=>Number.isSafeInteger(n)&&n>=0))throw new RangeError('无效教学占用数');
 const verified=compatible&&signature&&archive;
 return {verified,canSwitch:verified&&leases===0&&jobs===0&&!capture&&localReady};
}
export function upgradeConfirmation(localReady:boolean,online:boolean,fresh:boolean,buildMatches:boolean,persisted:boolean){
 const confirmed=localReady&&online&&fresh&&buildMatches;
 return {confirmed,succeeded:confirmed&&persisted};
}
export function deploymentGate(phase:string,validJournal:boolean){
 return validJournal&&['absent','deployed','rollback_verified','install_failed'].includes(phase);
}
export function deploymentRecovery(phase:string,validJournal:boolean,matchingReceipts:boolean,backupValid:boolean,liveVerified:boolean){
 if(deploymentGate(phase,validJournal))return 'clear';
 if(!validJournal)return 'blocked';
 if(phase!=='committing_release')return 'manual';
 if(!matchingReceipts||!backupValid)return 'blocked';
 return liveVerified?'confirm-candidate':'inspect-candidate';
}
function e(id:string,choice:string,result:string,note:string,labels:AetherEvidence['labels'],values:AetherEvidence['values'],states:AetherEvidence['states']):AetherEvidence{return {id,choice,result,note,labels,values,nodes:labels,states};}
function principal(id:string,choice:string,account:Role,disabled:boolean,key:boolean,keyValid:boolean,original:Role,keyRole:Role){
 const role=principalRole(account,disabled,key,keyValid,original,keyRole);
 return e(id,choice,role==='denied'?'主体刷新拒绝':role==='viewer'?'仅查看角色':'具备控制角色 · 尚需资源授权','假定账号读取成功；API Key 须未撤销、未过期且属于当前账号，任一角色为 viewer 时降为 viewer，否则最多 operator。角色不是设备权限或租约。',['账号角色','凭证类型','有效角色'],[account,key?'API Key':'网页登录',role],[!disabled,!key||keyValid,role!=='denied']);
}
function ownership(id:string,choice:string,owner:boolean,admin:boolean,key:boolean,matches:boolean){
 const ok=leaseAuthorized(true,true,owner,admin,key,matches);
 return e(id,choice,ok?'通过租约归属门禁':'租约归属拒绝','假定主体有效，网页登录所有者或管理员可管理租约；API Key 仅能管理自身凭证对应租约。归属检查并不代替角色、状态和期限检查。',['账号归属','凭证匹配','归属校验'],[owner?'本人':admin?'管理员':'他人',key?matches?'匹配':'不匹配':'不适用',ok?'通过':'拒绝'],[owner||admin,!key||matches,ok]);
}
function upgrade(id:string,choice:string,compatible:boolean,signature:boolean,archive:boolean,leases:number,jobs:number,capture:boolean,localReady:boolean){
 const d=upgradeSwitch(compatible,signature,archive,leases,jobs,capture,localReady);
 return e(id,choice,!d.verified?'候选发布未通过校验':d.canSwitch?'具备切换条件':'等待旧工作排空','合成候选已下载且处于适用升级阶段；签名、平台/版本/依赖兼容、包完整性与中心租约/任务/采集占用、节点本地就绪分别核对。允许切换不等于新版成功。',['发布校验','中心占用','切换准入'],[d.verified?'通过':'拒绝',String(leases+jobs+Number(capture)),d.canSwitch?'允许':d.verified?'等待':'拒绝'],[d.verified,leases+jobs+Number(capture)===0,d.canSwitch]);
}
function confirm(id:string,choice:string,local:boolean,online:boolean,fresh:boolean,build:boolean,persisted:boolean){
 const d=upgradeConfirmation(local,online,fresh,build,persisted);
 return e(id,choice,d.succeeded?'具备成功终态条件':d.confirmed?'中心确认 · 等待持久完成':'新版尚未确认','合成切换后验证分支：本地就绪、在线、新鲜且晚于切换的上报、精确构建匹配才允许中心确认；节点持久完成后可进入成功终态。网络中断不自动解释为程序故障。',['本地就绪','中心确认','持久完成'],[local?'是':'否',d.confirmed?'是':'否',d.succeeded?'是':'否'],[local,d.confirmed,d.succeeded]);
}
function recovery(id:string,choice:string,phase:string,valid:boolean,receipts:boolean,backup:boolean,live:boolean){
 const d=deploymentRecovery(phase,valid,receipts,backup,live);
 const phaseLabel:Readonly<Record<string,string>>={absent:'无日志',deployed:'已部署',rollback_verified:'回滚已验证',install_failed:'安装失败',rollback_failed:'回滚失败',committing_release:'提交发布',switching:'切换中'};
 return e(id,choice,{'clear':'日志门禁已解除','blocked':'证据不一致 · 阻断','manual':'保留现场 · 人工恢复','inspect-candidate':'可检查提交候选','confirm-candidate':'具备有限确认条件'}[d],'原始阶段：'+phase+'。仅表达 SQLite 部署日志及有限提交对账门禁；日志终态不代替签名授权。备份、原版本与运行证据须独立校验，确认不执行部署或重放未知效果。',['部署阶段','备份证据','日志结论'],[phaseLabel[phase]??'未知',backup?'有效':'未确认',d==='clear'?'解除':d==='confirm-candidate'?'可确认':'阻断'],[valid,backup,d==='clear'||d==='confirm-candidate']);
}
export const aetherGovernance={
 'account-permissions':[principal('admin','管理员网页登录','admin',false,false,true,'admin','admin'),principal('key','管理员 API Key','admin',false,true,true,'admin','operator'),principal('viewer','查看权限限制','operator',false,true,true,'viewer','operator'),principal('expired','凭证已失效','operator',false,true,false,'operator','operator'),principal('disabled','账号已禁用','admin',true,false,true,'admin','admin'),ownership('owner','网页登录所有者',true,false,false,false),ownership('other-key','同账号不同 Key',true,false,true,false),ownership('own-key','同一 API Key',true,false,true,true)],
 'node-upgrades':[upgrade('ready','候选验证且已排空',true,true,true,0,0,false,true),upgrade('signature','签名未通过',true,false,true,0,0,false,true),upgrade('runtime','依赖指纹不兼容',false,true,true,0,0,false,true),upgrade('archive','包完整性未通过',true,true,false,0,0,false,true),upgrade('busy','仍有租约与任务',true,true,true,1,1,false,true),upgrade('local','节点清理尚未完成',true,true,true,0,0,false,false),confirm('network','中心暂不可达',true,false,false,true,false),confirm('stale','旧构建上报',true,true,false,true,false),confirm('confirmed','中心已确认新版',true,true,true,true,false),confirm('success','持久完成已确认',true,true,true,true,true)],
 'migration-rollback':[recovery('deployed','已部署终态','deployed',true,true,true,true),recovery('rollback','回滚已验证','rollback_verified',true,true,true,true),recovery('failed','安装失败终态','install_failed',true,false,false,false),recovery('pending','回滚未完成','rollback_failed',true,false,true,false),recovery('corrupt','日志损坏','committing_release',false,true,true,true),recovery('backup','恢复证据不完整','committing_release',true,true,false,true),recovery('inspect','指针提交待核验','committing_release',true,true,true,false),recovery('confirm','同版本证据均匹配','committing_release',true,true,true,true)],
} as const satisfies Record<string,readonly AetherEvidence[]>;
