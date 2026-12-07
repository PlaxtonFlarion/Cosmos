import type {AetherEvidence} from './aether-constellation.ts';
/** Aether d2f29f7 的安装核验、步骤投影和工具准入代表性模型。 */
type Verification='matched'|'mismatch'|'not_installed'|'unavailable';
export function installVerified(platform:'android'|'ios',succeeded:boolean,state:Verification,packageMatches:boolean,buildMatches:boolean,expectedVersion:string,actualVersion:string,fields:readonly string[]){
 if(!succeeded||state!=='matched'||!packageMatches||!buildMatches||!fields.includes('package')||!fields.includes('build'))return false;
 if(expectedVersion&&actualVersion&&expectedVersion!==actualVersion)return false;
 return platform!=='ios'||!expectedVersion||(actualVersion===expectedVersion&&fields.includes('version'));
}
type Report=Readonly<{index:number;type:string;state:'passed'|'failed'}>;
export function projectProgress(types:readonly string[],reports:readonly Report[],state:string){
 const total=types.length,reported=reports.length;
 if(total<1||total>20||reported>total)return null;
 let passed=0,failed=0;
 for(const [i,r] of reports.entries()){
  if(r.index!==i||r.type!==types[i]||failed!==0)return null;
  if(r.state==='passed')passed++;else if(r.state==='failed')failed++;else return null;
 }
 if(state==='queued'&&reported!==0||state==='succeeded'&&passed!==total)return null;
 return {total,reported,passed,failed};
}
export function toolAdmission(registered:boolean,allowed:boolean,valid:boolean,actor:boolean){
 return !registered||!allowed?'forbidden':!valid?'invalid':!actor?'no-actor':'handler';
}
function e(id:string,choice:string,result:string,note:string,labels:AetherEvidence['labels'],values:AetherEvidence['values'],states:AetherEvidence['states']):AetherEvidence{return {id,choice,result,note,labels,values,nodes:labels,states};}
function install(id:string,choice:string,platform:'android'|'ios',succeeded:boolean,state:Verification,pkg:boolean,build:boolean,expected:string,actual:string,fields:readonly string[]){
 const ok=installVerified(platform,succeeded,state,pkg,build,expected,actual,fields);
 return e(id,choice,ok?'目标安装版本已核验':'安装结果尚未达到核验条件','假定安装回执结构有效；核验要求任务成功、匹配的包名和构建号及相应字段证据。iOS 计划指定版本时必须同时核验版本；Android 缺少显示版本名时仅确认包名及构建号。',['任务成功','版本证据','安装核验'],[succeeded?'是':'否',state,ok?'verified':'未确认'],[succeeded,state==='matched',ok]);
}
const types=['screenshot','app_state','ui_tree'];
const passed=(index:number):Report=>({index,type:types[index],state:'passed'});
function progress(id:string,choice:string,state:string,reports:readonly Report[]){
 const d=projectProgress(types,reports,state);
 return e(id,choice,d?'有效步骤投影':'拒绝不一致的步骤投影','固定三个合成步骤。报告须从零连续编号且类型对应，失败后不得继续报告；queued 不允许已有报告，succeeded 必须全部通过。未报告不证明动作未执行。',['报告数量','通过数量','失败数量'],d?[String(d.reported),String(d.passed),String(d.failed)]:['无效','无效','无效'],[!!d,!!d&&d.passed>0,!!d&&d.failed>0]);
}
function tool(id:string,choice:string,entry:'Chat'|'MCP',registered:boolean,allowed:boolean,valid:boolean,actor:boolean){
 const d=toolAdmission(registered,allowed,valid,actor);
 return e(id,choice,{forbidden:'注册或准入拒绝',invalid:'参数校验拒绝','no-actor':'缺少调用主体',handler:'进入业务处理器 · 效果未确认'}[d],'Chat 重新确认调用主体后选择目录；MCP 经协议适配后进入相同注册机制。此处仅模拟注册、可见性、参数与主体门禁；业务设备权限和租约仍须独立核验。',['工具入口','参数校验','业务处理器'],[entry,!registered||!allowed?'未检查':valid?'通过':'拒绝',d==='handler'?'进入':'未进入'],[registered&&allowed,registered&&allowed&&valid,d==='handler']);
}
export const aetherExecution={
 'app-installation':[install('matched','Android 包名构建号匹配','android',true,'matched',true,true,'1.0','1.0',['package','build','version']),install('queued','任务仅受理','android',false,'unavailable',false,false,'1.0','',[]),install('mismatch','目标构建号不符','android',false,'mismatch',true,false,'1.0','1.0',[]),install('missing','应用未找到','android',false,'not_installed',false,false,'1.0','',[]),install('unavailable','应用列表无法确认','android',false,'unavailable',false,false,'1.0','',[]),install('android-build','Android 仅有构建号','android',true,'matched',true,true,'1.0','',['package','build']),install('ios-version','iOS 缺少指定版本','ios',false,'unavailable',true,true,'1.0','',['package','build']),install('ios-match','iOS 三字段均匹配','ios',true,'matched',true,true,'1.0','1.0',['package','build','version'])],
 'automation-jobs':[progress('queued','尚在排队','queued',[]),progress('partial','首个步骤已报告','running',[passed(0)]),progress('failed','第二个步骤失败','failed',[passed(0),{...passed(1),state:'failed'}]),progress('gap','报告索引不连续','running',[passed(1)]),progress('after-fail','失败后仍有报告','failed',[{...passed(0),state:'failed'},passed(1)]),progress('early-success','未全部通过却称成功','succeeded',[passed(0)]),progress('complete','全部步骤已通过','succeeded',types.map((_,i)=>passed(i)))],
 'ai-mcp':[tool('chat','Chat 合法工具请求','Chat',true,true,true,true),tool('mcp','MCP 合法工具请求','MCP',true,true,true,true),tool('missing','未注册的工具','MCP',false,true,true,true),tool('denied','调用者不可使用工具','Chat',true,false,true,true),tool('invalid','参数不符合定义','MCP',true,true,false,true),tool('actor','没有有效调用主体','MCP',true,true,true,false)],
} as const satisfies Record<string,readonly AetherEvidence[]>;
