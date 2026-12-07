/** Fabric 87c8d67 教学隔离模型；抽象状态，不执行命令或访问真实资源。 */
type Metrics=readonly [string,string,string];
export type GateState='done'|'blocked'|'idle'|'skipped';
type Node=Readonly<{label:string;state:GateState;readout:string}>;
export type IsolationCase=Readonly<{id:string;choice:string;result:string;note:string;labels:Metrics;values:Metrics;nodes:readonly Node[]}>;
const node=(label:string,state:GateState,readout:string):Node=>({label,state,readout});
export function sandboxLifecycle(running:boolean,autoTerminate:boolean){
 return {admitted:running,completed:running?1:0,session:running&&!autoTerminate?'running':'terminated'} as const;
}
function lifecycle(id:string,choice:string,running:boolean,auto:boolean):IsolationCase{
 const m=sandboxLifecycle(running,auto);
 return {id,choice,result:!m.admitted?'会话已终止 · 拒绝':m.session==='terminated'?'执行完成 · 终止会话':'执行完成 · 保留会话',note:'本例仅模拟正常执行与已终止会话门禁。自动终止策略不证明真实平台的销毁时延。',labels:['执行准入','完成次数','会话状态'],values:[m.admitted?'允许':'拒绝',String(m.completed),m.session==='running'?'运行中':'已终止'],nodes:[node('会话',running?'done':'blocked',running?'运行中':'已终止'),node('执行',running?'done':'idle',running?'完成':'未执行'),node('收尾',running?'done':'idle',running?(auto?'终止':'保留'):'未执行')]};
}
export type PathCategory='relative'|'absolute'|'parent'|'empty';
const pathLabels={relative:'相对',absolute:'绝对',parent:'父级',empty:'空白'} as const;
export function pathAdmission(category:PathCategory){return category==='relative';}
function workspace(id:string,choice:string,category:PathCategory):IsolationCase{
 const pass=pathAdmission(category);
 return {id,choice,result:pass?'相对路径 · 允许准备':'词法路径校验拒绝',note:'本例使用路径类别而非实际文件路径，只复现词法校验结论；不证明运行时文件系统安全。',labels:['输入类别','词法准入','实际写入'],values:[pathLabels[category],pass?'通过':'拒绝','未执行'],nodes:[node('路径输入','done',pathLabels[category]),node('词法门禁',pass?'done':'blocked',pass?'通过':'拒绝'),node('文件准备',pass?'skipped':'idle',pass?'允许准备':'未进入')]};
}
export type Source='archive'|'repository'|'files';
const sources=['archive','repository','files'] as const;
const sourceLabels={archive:'归档',repository:'仓库',files:'文件'} as const;
export function materialization(requested:readonly Source[],failAt:Source|null=null,rootReady=true){
 let blocked=!rootReady;
 const stages=sources.map(source=>{
  const included=requested.includes(source);
  const state:GateState=!included?'skipped':blocked?'idle':source===failAt?'blocked':'done';
  if(state==='blocked')blocked=true;
  return {source,state};
 });
 return {stages,completed:stages.filter(s=>s.state==='done').length,failed:blocked,requested:requested.length,rootReady};
}
function materialize(id:string,choice:string,requested:readonly Source[],failAt:Source|null=null,rootReady=true):IsolationCase{
 const m=materialization(requested,failAt,rootReady);
 return {id,choice,result:!m.rootReady?'根目录准备失败 · 停止':m.failed?'来源准备失败 · 停止':!m.requested?'仅准备根目录 · 无来源':'来源准备步骤完成',note:'根目录必须先准备成功；归档、仓库和文件按固定顺序处理。本例无来源时不宣称已物化内容。',labels:['声明来源','完成来源','准备状态'],values:[String(m.requested),String(m.completed),m.failed?'失败':m.requested?'完成':'无来源'],nodes:[node('根目录',m.rootReady?'done':'blocked',m.rootReady?'已准备':'失败'),...m.stages.map(s=>node(sourceLabels[s.source],s.state,{done:'完成',blocked:'失败',idle:'未执行',skipped:'无来源'}[s.state]))]};
}
export function dependencyAdmission(required:boolean,allowedSource:boolean,networkBlocked:boolean){
 return !required?'not-needed':!allowedSource?'source-denied':networkBlocked?'network-denied':'admitted';
}
function dependency(id:string,choice:string,required:boolean,source:boolean,network:boolean):IsolationCase{
 const decision=dependencyAdmission(required,source,network),pass=decision==='admitted';
 return {id,choice,result:({ 'not-needed':'无依赖安装步骤','source-denied':'来源限制拒绝','network-denied':'禁网 · 拒绝安装准备',admitted:'允许依赖准备' } as const)[decision],note:'允许准备不是成功安装，也不是供应链安全证明；本例从不安装软件包。',labels:['依赖需求','网络策略','安装准入'],values:[required?'需要':'无',network?'阻断':'允许',!required?'不适用':pass?'允许':'拒绝'],nodes:[node('依赖声明',required?'done':'skipped',required?'需要安装':'无依赖'),node('来源门禁',!required?'skipped':source?'done':'blocked',!required?'不适用':source?'通过':'拒绝'),node('网络门禁',!required||!source?'idle':network?'blocked':'done',!required||!source?'未进入':network?'阻断':'通过'),node('安装准备',pass?'skipped':'idle',pass?'允许准备':'未执行')]};
}
export function executionAdmission(code:boolean,files:boolean,withinLimit:boolean){
 return code===files?'input-denied':!withinLimit?'limit-denied':'admitted';
}
function execution(id:string,choice:string,code:boolean,files:boolean,limit:boolean):IsolationCase{
 const result=executionAdmission(code,files,limit);
 return {id,choice,result:result==='admitted'?'满足输入门禁':result==='input-denied'?'输入互斥校验拒绝':'输入规模校验拒绝',note:'普通执行输入要求代码或文件恰有一项，且符合规模限制。本例不检查全部入口规则，也不执行输入。',labels:['输入种类数','规模条件','输入准入'],values:[String(Number(code)+Number(files)),limit?'满足':'超限',result==='admitted'?'通过':'拒绝'],nodes:[node('输入集合','done',code&&files?'两类':code||files?'一类':'空'),node('互斥门禁',code===files?'blocked':'done',code===files?'拒绝':'通过'),node('规模门禁',code===files?'idle':limit?'done':'blocked',code===files?'未进入':limit?'通过':'超限'),node('执行边界',result==='admitted'?'skipped':'idle',result==='admitted'?'仅准入':'未执行')]};
}
export const fabricIsolation={
 sandbox:[lifecycle('retain','执行后保留',true,false),lifecycle('terminate','执行后终止',true,true),lifecycle('closed','会话已终止',false,false)],
 workspace:[workspace('relative','工作空间内','relative'),workspace('absolute','绝对路径类别','absolute'),workspace('parent','父级路径类别','parent'),workspace('empty','空白路径类别','empty')],
 'workspace-materialization':[materialize('files','仅文件来源',['files']),materialize('all','多来源准备',['archive','repository','files']),materialize('failed','归档准备失败',['archive','repository','files'],'archive'),materialize('missing','声明但无来源',[]),materialize('root-failed','根目录准备失败',['archive','repository','files'],null,false)],
 'dependency-boundary':[dependency('none','无依赖',false,true,true),dependency('allowed','允许准备',true,true,false),dependency('offline','网络阻断',true,true,true),dependency('source','来源不符合',true,false,false)],
 'execution-security':[execution('single','单一输入',true,false,true),execution('both','输入冲突',true,true,true),execution('missing','缺少输入',false,false,true),execution('limit','规模超限',false,true,false)],
} as const;
